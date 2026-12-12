import "server-only";
import { prisma } from "../db";
import { env } from "@/lib/env";
import type { Prisma, Token } from "@/generated/prisma/client";
import { estimateSlippagePct, evaluateEntry, evaluateExit, positionSize, STRATEGIES, type Check, type MarketFacts, type StrategyDef, type StrategyParams } from "./strategies";

/**
 * Paper-trading engine. Simulates entries and exits for each strategy against MemeRadar's
 * stored market data, with fees and liquidity-based slippage. Virtual balances only:
 * there is no wallet, no key and no order routing anywhere in this code.
 */

export function marketFacts(t: Token, now = new Date()): MarketFacts {
  const launched = t.launchedAt ?? t.discoveredAt;
  return {
    priceUsd: t.priceUsd,
    liquidityUsd: t.liquidityUsd,
    volume1h: t.volume1h,
    volume24h: t.volume24h,
    priceChange1h: t.priceChange1h,
    priceChange24h: t.priceChange24h,
    buys1h: t.buys1h,
    sells1h: t.sells1h,
    trendScore: t.trendScore,
    riskLevel: t.riskLevel,
    honeypot: t.honeypot,
    riskFlags: t.riskFlags,
    ageHours: launched ? (now.getTime() - launched.getTime()) / 3600000 : null,
    dataAgeMinutes: t.lastMarketUpdateAt ? (now.getTime() - t.lastMarketUpdateAt.getTime()) / 60000 : null,
  };
}

const snapshotJson = (t: Token, f: MarketFacts) =>
  ({ symbol: t.symbol, chainId: t.chainId, address: t.address, ...f, lastMarketUpdateAt: t.lastMarketUpdateAt?.toISOString() ?? null, marketSource: t.marketSource }) as unknown as Prisma.InputJsonValue;

export async function ensureStrategies() {
  for (const s of STRATEGIES) {
    await prisma.paperStrategy.upsert({
      where: { id: s.id },
      create: { id: s.id, name: s.name, description: s.description, params: s.params as unknown as Prisma.InputJsonValue, startingBalance: s.startingBalance, cash: s.startingBalance },
      // Keep balances; refresh the published rules so the UI always shows what is running.
      update: { name: s.name, description: s.description, params: s.params as unknown as Prisma.InputJsonValue },
    });
  }
}

function passedSummary(checks: Check[]) {
  const failed = checks.filter((c) => !c.passed);
  return { failed, passedCount: checks.length - failed.length };
}

async function runStrategy(def: StrategyDef, now: Date) {
  const p: StrategyParams = def.params;
  const strat = await prisma.paperStrategy.findUniqueOrThrow({ where: { id: def.id } });
  let cash = strat.cash;
  let realized = strat.realizedPnl;
  let fees = strat.feesPaid;
  const stats = { exits: 0, entries: 0, held: 0, staleHeld: 0, evaluated: 0 };

  // ── 1. Manage open positions ──
  const open = await prisma.paperPosition.findMany({ where: { strategyId: def.id, status: "OPEN" }, include: { token: true } });
  for (const pos of open) {
    const f = marketFacts(pos.token, now);
    if (f.priceUsd === null || f.dataAgeMinutes === null || f.dataAgeMinutes > p.universe.maxDataAgeMinutes) {
      stats.staleHeld++;
      continue; // no fresh price: no simulated action
    }
    const peak = Math.max(pos.peakPrice, f.priceUsd);
    const d = evaluateExit(p, { entryPrice: pos.entryPrice, peakPrice: peak, openedAt: pos.openedAt, entryLiquidity: pos.entryLiquidity }, f, now);
    if (!d.exit) {
      await prisma.paperPosition.update({ where: { id: pos.id }, data: { peakPrice: peak, lastPrice: f.priceUsd, lastPriceAt: pos.token.lastMarketUpdateAt ?? now } });
      stats.held++;
      continue;
    }
    const grossValue = pos.quantity * f.priceUsd;
    const slip = d.unsellable ? 100 : estimateSlippagePct(grossValue, f.liquidityUsd);
    const fillPrice = d.unsellable ? 0 : f.priceUsd * (1 - slip / 100);
    const value = pos.quantity * fillPrice;
    const fee = (value * p.sizing.feePct) / 100;
    const proceeds = value - fee;
    const pnl = proceeds - pos.costUsd;
    cash += proceeds;
    realized += pnl;
    fees += fee;
    await prisma.$transaction([
      prisma.paperPosition.update({ where: { id: pos.id }, data: { status: "CLOSED", closedAt: now, exitPrice: fillPrice, proceedsUsd: proceeds, pnlUsd: pnl, pnlPct: (pnl / pos.costUsd) * 100, exitReason: d.reason, lastPrice: f.priceUsd, lastPriceAt: now, peakPrice: peak } }),
      prisma.paperTrade.create({ data: { strategyId: def.id, positionId: pos.id, tokenId: pos.tokenId, side: "SELL", ts: now, marketPrice: f.priceUsd, fillPrice, quantity: pos.quantity, valueUsd: value, feeUsd: fee, slippagePct: slip, pnlUsd: pnl, reason: d.reason } }),
      prisma.paperDecision.create({ data: { strategyId: def.id, tokenId: pos.tokenId, ts: now, action: "SELL", summary: `Sold $${pos.token.symbol}: ${d.reason} Simulated P&L ${pnl >= 0 ? "+" : "−"}$${Math.abs(pnl).toFixed(2)} (${((pnl / pos.costUsd) * 100).toFixed(1)}%).`, checks: d.checks as unknown as Prisma.InputJsonValue, snapshot: snapshotJson(pos.token, f) } }),
    ]);
    stats.exits++;
  }

  // ── 2. Look for entries ──
  const stillOpen = await prisma.paperPosition.findMany({ where: { strategyId: def.id, status: "OPEN" }, select: { tokenId: true, quantity: true, lastPrice: true } });
  const equity = cash + stillOpen.reduce((s, x) => s + x.quantity * x.lastPrice, 0);
  let slots = p.sizing.maxOpenPositions - stillOpen.length;
  const recent = await prisma.paperPosition.findMany({ where: { strategyId: def.id, openedAt: { gte: new Date(now.getTime() - p.cooldownHours * 3600000) } }, select: { tokenId: true } });
  const exclude = [...new Set([...stillOpen.map((x) => x.tokenId), ...recent.map((x) => x.tokenId)])];
  const u = p.universe;
  const candidates = await prisma.token.findMany({
    where: {
      chainId: { in: env().enabledChains },
      isMock: false,
      status: "ACTIVE",
      id: { notIn: exclude },
      priceUsd: { gt: 0 },
      liquidityUsd: { gte: u.minLiquidity },
      lastMarketUpdateAt: { gte: new Date(now.getTime() - u.maxDataAgeMinutes * 60000) },
      riskLevel: { in: u.allowedRisk },
      ...(u.maxAgeHours !== undefined ? { OR: [{ launchedAt: { gte: new Date(now.getTime() - u.maxAgeHours * 3600000) } }, { launchedAt: null, discoveredAt: { gte: new Date(now.getTime() - u.maxAgeHours * 3600000) } }] } : {}),
      ...(u.minAgeHours !== undefined ? { launchedAt: { lte: new Date(now.getTime() - u.minAgeHours * 3600000) } } : {}),
    },
    orderBy: [{ trendScore: { sort: "desc", nulls: "last" } }, { volume1h: { sort: "desc", nulls: "last" } }],
    take: 60,
  });

  const nearMisses: { t: Token; f: MarketFacts; checks: Check[]; failed: Check[] }[] = [];
  for (const t of candidates) {
    stats.evaluated++;
    const f = marketFacts(t, now);
    const checks = evaluateEntry(p, f);
    const { failed } = passedSummary(checks);
    if (failed.length) {
      if (failed.length <= 2) nearMisses.push({ t, f, checks, failed });
      continue;
    }
    if (slots <= 0) {
      nearMisses.push({ t, f, checks: [...checks, { label: "Open position slots", rule: `≤ ${p.sizing.maxOpenPositions} open`, value: "full", passed: false }], failed: [{ label: "Open position slots", rule: "", value: "full", passed: false }] });
      continue;
    }
    const size = positionSize(p, equity, cash, f.liquidityUsd);
    if (size <= 0) {
      nearMisses.push({ t, f, checks: [...checks, { label: "Position size", rule: `≥ $${p.sizing.minPositionUsd} within cash and ${p.sizing.maxSlippagePct}% max slippage`, value: "too small", passed: false }], failed: [{ label: "Position size", rule: "", value: "too small", passed: false }] });
      continue;
    }
    const slip = estimateSlippagePct(size, f.liquidityUsd);
    const fill = f.priceUsd! * (1 + slip / 100);
    const qty = size / fill;
    const fee = (size * p.sizing.feePct) / 100;
    cash -= size + fee;
    fees += fee;
    const sizingCheck: Check = { label: "Position size", rule: `${p.sizing.positionPct * 100}% of equity, ≤ ${p.sizing.maxSlippagePct}% est. slippage`, value: `$${size.toFixed(2)} (est. slippage ${slip.toFixed(2)}%)`, passed: true };
    const allChecks = [...checks, sizingCheck];
    const reasons = checks.filter((c) => !["Data freshness", "Price available"].includes(c.label)).map((c) => `${c.label.toLowerCase()} ${c.value}`);
    await prisma.$transaction(async (tx) => {
      const pos = await tx.paperPosition.create({ data: { strategyId: def.id, tokenId: t.id, openedAt: now, entryPrice: fill, quantity: qty, costUsd: size + fee, entryLiquidity: f.liquidityUsd, peakPrice: f.priceUsd!, lastPrice: f.priceUsd!, lastPriceAt: t.lastMarketUpdateAt ?? now } });
      await tx.paperTrade.create({ data: { strategyId: def.id, positionId: pos.id, tokenId: t.id, side: "BUY", ts: now, marketPrice: f.priceUsd!, fillPrice: fill, quantity: qty, valueUsd: size, feeUsd: fee, slippagePct: slip, reason: `All ${checks.length} entry rules passed.` } });
      await tx.paperDecision.create({ data: { strategyId: def.id, tokenId: t.id, ts: now, action: "BUY", summary: `Simulated buy of $${t.symbol} for $${size.toFixed(2)}: all ${checks.length} entry rules passed (${reasons.slice(0, 5).join(", ")}).`, checks: allChecks as unknown as Prisma.InputJsonValue, snapshot: snapshotJson(t, f) } });
    });
    slots--;
    stats.entries++;
  }

  // Record a few near misses so the agent's reasoning is visible even when it does not trade.
  const recentSkips = await prisma.paperDecision.findMany({ where: { strategyId: def.id, action: "SKIP", ts: { gte: new Date(now.getTime() - 6 * 3600000) } }, select: { tokenId: true } });
  const skipped = new Set(recentSkips.map((s) => s.tokenId));
  for (const m of nearMisses.filter((x) => !skipped.has(x.t.id)).slice(0, 2)) {
    await prisma.paperDecision.create({
      data: { strategyId: def.id, tokenId: m.t.id, ts: now, action: "SKIP", summary: `Skipped $${m.t.symbol}: ${m.failed.map((c) => `${c.label.toLowerCase()} ${c.value}${c.rule ? ` (needs ${c.rule})` : ""}`).join("; ")}.`, checks: m.checks as unknown as Prisma.InputJsonValue, snapshot: snapshotJson(m.t, m.f) },
    });
  }

  // ── 3. Mark to market ──
  const marks = await prisma.paperPosition.findMany({ where: { strategyId: def.id, status: "OPEN" }, select: { quantity: true, lastPrice: true } });
  const positionsValue = marks.reduce((s, x) => s + x.quantity * x.lastPrice, 0);
  await prisma.paperStrategy.update({ where: { id: def.id }, data: { cash, realizedPnl: realized, feesPaid: fees, lastRunAt: now } });
  await prisma.paperEquityPoint.create({ data: { strategyId: def.id, ts: now, equity: cash + positionsValue, cash, positionsValue, openPositions: marks.length } });
  return stats;
}

/** Job entry point: run every enabled strategy once. */
export async function runPaperTrading() {
  await ensureStrategies();
  const now = new Date();
  const enabled = await prisma.paperStrategy.findMany({ where: { enabled: true }, select: { id: true } });
  const out: Record<string, unknown> = {};
  for (const def of STRATEGIES.filter((s) => enabled.some((e) => e.id === s.id))) out[def.id] = await runStrategy(def, now);
  // Keep the equity table small: drop points older than 90 days.
  await prisma.paperEquityPoint.deleteMany({ where: { ts: { lt: new Date(now.getTime() - 90 * 86400000) } } });
  return out;
}

/** Reset one strategy to its starting balance (positions, trades and decisions are deleted). */
export async function resetStrategy(id: string) {
  const def = STRATEGIES.find((s) => s.id === id);
  if (!def) throw new Error("Unknown strategy");
  await prisma.$transaction([
    prisma.paperDecision.deleteMany({ where: { strategyId: id } }),
    prisma.paperTrade.deleteMany({ where: { strategyId: id } }),
    prisma.paperPosition.deleteMany({ where: { strategyId: id } }),
    prisma.paperEquityPoint.deleteMany({ where: { strategyId: id } }),
    prisma.paperStrategy.update({ where: { id }, data: { cash: def.startingBalance, startingBalance: def.startingBalance, realizedPnl: 0, feesPaid: 0, lastRunAt: null } }),
  ]);
}

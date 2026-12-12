import "server-only";
import { prisma } from "../db";
import { env } from "@/lib/env";
import { Prisma, type Token } from "@/generated/prisma/client";
import { volumeBaseline } from "../analysis/trend";
import { ownVolumeBaselines } from "../services/trend";
import {
  dailyLossBreached,
  evaluateEntry,
  evaluateExit,
  positionSize,
  simulateFill,
  STRATEGIES,
  type Check,
  type MarketFacts,
  type StrategyParams,
} from "./strategies";

/**
 * Autonomous paper-trading agent. Each run scans the market once, then every strategy manages
 * its open positions and looks for entries with its own virtual portfolio. Fees and
 * liquidity-based slippage are simulated. Virtual balances only: there is no wallet, no key,
 * no signing and no order routing anywhere in this code.
 *
 * Safety nets against double orders: the job runner holds an advisory lock (one agent run at a
 * time), the database allows one OPEN position per strategy and token (partial unique index),
 * and every simulated trade carries a unique order key.
 */

type Baseline = { hourly: number; samples: number; spanHours: number };

export function marketFacts(t: Token, now = new Date(), baseline?: Baseline | null, trendFlags: string[] = []): MarketFacts {
  const launched = t.launchedAt ?? t.discoveredAt;
  const ageHours = launched ? (now.getTime() - launched.getTime()) / 3600000 : null;
  const base = volumeBaseline({ ownBaseline: baseline ?? null, ageHours, volume1h: t.volume1h, volume6h: t.volume6h, volume24h: t.volume24h });
  return {
    chainId: t.chainId,
    priceUsd: t.priceUsd,
    liquidityUsd: t.liquidityUsd,
    volume1h: t.volume1h,
    volume24h: t.volume24h,
    priceChange5m: t.priceChange5m,
    priceChange1h: t.priceChange1h,
    priceChange24h: t.priceChange24h,
    buys1h: t.buys1h,
    sells1h: t.sells1h,
    traders1h: t.traders1h,
    organicScore: t.organicScore,
    top10HolderPct: t.top10HolderPct,
    mintRevoked: t.mintRevoked,
    freezeRevoked: t.freezeRevoked,
    onBondingCurve: t.bondingCurvePct !== null,
    trendScore: t.trendScore,
    marketScore: t.marketScore,
    socialScore: t.socialScore,
    trendConfidence: t.trendConfidence,
    trendFlags,
    volumeAccel: base && t.volume1h !== null ? t.volume1h / base.hourly : null,
    riskLevel: t.riskLevel,
    honeypot: t.honeypot,
    riskFlags: t.riskFlags,
    qualityScore: t.qualityScore,
    qualityFlags: t.qualityFlags,
    pairConfirmed: !!t.pairConfirmedAt && now.getTime() - t.pairConfirmedAt.getTime() < 24 * 3600000,
    ageHours,
    dataAgeMinutes: t.lastMarketUpdateAt ? (now.getTime() - t.lastMarketUpdateAt.getTime()) / 60000 : null,
  };
}

const snapshotJson = (t: Token, f: MarketFacts) =>
  ({ symbol: t.symbol, address: t.address, ...f, lastMarketUpdateAt: t.lastMarketUpdateAt?.toISOString() ?? null, marketSource: t.marketSource }) as unknown as Prisma.InputJsonValue;
const json = (v: unknown) => v as Prisma.InputJsonValue;
const isUniqueViolation = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

/** Strategies that existed before the five current ones: no new entries, open positions still managed. */
export const RETIRED_STRATEGIES = ["early-momentum", "attention-breakout", "established-trend"];

export async function ensureStrategies() {
  for (const s of STRATEGIES) {
    await prisma.paperStrategy.upsert({
      where: { id: s.id },
      create: { id: s.id, name: s.name, description: s.description, params: json(s.params), startingBalance: s.startingBalance, cash: s.startingBalance },
      // Keep balances; refresh the published rules so the UI always shows what is running.
      update: { name: s.name, description: s.description, params: json(s.params) },
    });
  }
  await prisma.paperStrategy.updateMany({ where: { id: { in: RETIRED_STRATEGIES }, enabled: true }, data: { enabled: false } });
}

/** Fee for a stored strategy's params (current or retired shape). */
function feePct(params: unknown): number {
  const p = params as { risk?: { feePct?: number }; sizing?: { feePct?: number } };
  return p.risk?.feePct ?? p.sizing?.feePct ?? 0.5;
}

function startOfUtcDay(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

interface StrategyRunStats {
  exits: number;
  entries: number;
  held: number;
  staleHeld: number;
  evaluated: number;
  passedGate: number;
  halted: string | null;
  duplicatesPrevented: number;
  rejections: Record<string, number>;
  candidates: { symbol: string; tokenId: string; passed: boolean; failed: string[] }[];
}

interface Universe {
  tokens: Token[];
  baselines: Map<string, Baseline>;
  flags: Map<string, string[]>;
}

/** Manage open positions of one strategy (current or retired). */
async function manageExits(strategyId: string, p: Pick<StrategyParams, "exit">, fee: number, now: Date, u: Universe, stats: StrategyRunStats) {
  const open = await prisma.paperPosition.findMany({ where: { strategyId, status: "OPEN" }, include: { token: true } });
  for (const pos of open) {
    const f = marketFacts(pos.token, now, u.baselines.get(pos.tokenId), u.flags.get(pos.tokenId));
    // Without a fresh price no simulated sale is possible: hold and say so.
    if (f.priceUsd === null || f.dataAgeMinutes === null || f.dataAgeMinutes > 30) {
      stats.staleHeld++;
      continue;
    }
    const peak = Math.max(pos.peakPrice, f.priceUsd);
    const d = evaluateExit(p as StrategyParams, { entryPrice: pos.entryPrice, peakPrice: peak, openedAt: pos.openedAt, entryLiquidity: pos.entryLiquidity }, f, now);
    if (!d.exit) {
      await prisma.paperPosition.update({ where: { id: pos.id }, data: { peakPrice: peak, lastPrice: f.priceUsd, lastPriceAt: pos.token.lastMarketUpdateAt ?? now } });
      stats.held++;
      continue;
    }
    const fill = d.unsellable
      ? { slippagePct: 100, fillPrice: 0, quantity: pos.quantity, valueUsd: 0, feeUsd: 0, cashDelta: 0 }
      : simulateFill("SELL", f.priceUsd, pos.quantity, f.liquidityUsd, fee);
    const pnl = fill.cashDelta - pos.costUsd;
    const pnlPct = (pnl / pos.costUsd) * 100;
    try {
      await prisma.$transaction(async (tx) => {
        // Close only if still open (another run cannot sell the same position twice).
        const closed = await tx.paperPosition.updateMany({
          where: { id: pos.id, status: "OPEN" },
          data: { status: "CLOSED", closedAt: now, exitPrice: fill.fillPrice, proceedsUsd: fill.cashDelta, pnlUsd: pnl, pnlPct, exitReason: d.reason, lastPrice: f.priceUsd!, lastPriceAt: now, peakPrice: peak },
        });
        if (closed.count === 0) throw new Prisma.PrismaClientKnownRequestError("already closed", { code: "P2002", clientVersion: "x" });
        await tx.paperTrade.create({ data: { strategyId, positionId: pos.id, tokenId: pos.tokenId, side: "SELL", ts: now, marketPrice: f.priceUsd!, fillPrice: fill.fillPrice, quantity: pos.quantity, valueUsd: fill.valueUsd, feeUsd: fill.feeUsd, slippagePct: fill.slippagePct, pnlUsd: pnl, reason: d.reason, orderKey: `${pos.id}:SELL` } });
        await tx.paperStrategy.update({ where: { id: strategyId }, data: { cash: { increment: fill.cashDelta }, realizedPnl: { increment: pnl }, feesPaid: { increment: fill.feeUsd } } });
        await tx.paperDecision.create({
          data: { strategyId, tokenId: pos.tokenId, ts: now, action: "SELL", summary: `Sold $${pos.token.symbol}: ${d.reason} Simulated P&L ${pnl >= 0 ? "+" : "−"}$${Math.abs(pnl).toFixed(2)} (${pnlPct.toFixed(1)}%) after fees and ${fill.slippagePct.toFixed(2)}% estimated slippage.`, checks: json(d.checks), snapshot: snapshotJson(pos.token, f) },
        });
      });
      stats.exits++;
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      stats.duplicatesPrevented++;
    }
  }
}

async function runStrategy(id: string, p: StrategyParams, now: Date, u: Universe, maxEntriesOverride?: number): Promise<StrategyRunStats> {
  const stats: StrategyRunStats = { exits: 0, entries: 0, held: 0, staleHeld: 0, evaluated: 0, passedGate: 0, halted: null, duplicatesPrevented: 0, rejections: {}, candidates: [] };
  await manageExits(id, p, p.risk.feePct, now, u, stats);

  const strat = await prisma.paperStrategy.findUniqueOrThrow({ where: { id } });
  const open = await prisma.paperPosition.findMany({ where: { strategyId: id, status: "OPEN" }, select: { tokenId: true, quantity: true, lastPrice: true } });
  let cash = strat.cash;
  const equity = cash + open.reduce((s, x) => s + x.quantity * x.lastPrice, 0);

  // ── Risk manager: daily loss limit ──
  const dayStart = startOfUtcDay(now);
  const firstToday = await prisma.paperEquityPoint.findFirst({ where: { strategyId: id, ts: { gte: dayStart } }, orderBy: { ts: "asc" }, select: { equity: true } });
  const lastBefore = firstToday ? null : await prisma.paperEquityPoint.findFirst({ where: { strategyId: id, ts: { lt: dayStart } }, orderBy: { ts: "desc" }, select: { equity: true } });
  const startOfDayEquity = firstToday?.equity ?? lastBefore?.equity ?? strat.startingBalance;
  const loss = dailyLossBreached(p, { startOfDayEquity, equity });
  if (strat.haltedUntil && strat.haltedUntil > now) stats.halted = strat.haltReason ?? "Daily loss limit reached";
  else if (loss.breached) {
    const until = new Date(dayStart.getTime() + 86400000);
    const reason = `Daily loss limit: equity is down ${loss.lossPct.toFixed(1)}% today (limit ${p.risk.maxDailyLossPct}%). No new entries until ${until.toISOString().slice(0, 16).replace("T", " ")} UTC.`;
    await prisma.paperStrategy.update({ where: { id }, data: { haltedUntil: until, haltReason: reason } });
    await prisma.paperDecision.create({ data: { strategyId: id, ts: now, action: "HALT", summary: reason, checks: json([{ label: "Daily loss", rule: `< ${p.risk.maxDailyLossPct}% of start-of-day equity`, value: `${loss.lossPct.toFixed(1)}%`, passed: false }]), snapshot: json({ startOfDayEquity, equity }) } });
    stats.halted = reason;
  } else if (strat.haltedUntil) {
    await prisma.paperStrategy.update({ where: { id }, data: { haltedUntil: null, haltReason: null } });
  }

  // ── Entries ──
  let slots = p.risk.maxOpenPositions - open.length;
  let entriesLeft = maxEntriesOverride ?? p.risk.maxEntriesPerRun;
  const recent = await prisma.paperPosition.findMany({ where: { strategyId: id, openedAt: { gte: new Date(now.getTime() - p.risk.cooldownHours * 3600000) } }, select: { tokenId: true } });
  const exclude = new Set([...open.map((x) => x.tokenId), ...recent.map((x) => x.tokenId)]);
  const nearMisses: { t: Token; f: MarketFacts; checks: Check[]; failed: Check[] }[] = [];

  for (const t of u.tokens) {
    if (exclude.has(t.id)) continue;
    stats.evaluated++;
    const f = marketFacts(t, now, u.baselines.get(t.id), u.flags.get(t.id));
    const checks = evaluateEntry(p, f);
    const failed = checks.filter((c) => !c.passed);
    if (!failed.some((c) => c.gate)) stats.passedGate++;
    if (stats.candidates.length < 12 && (failed.length <= 3 || !failed.some((c) => c.gate))) stats.candidates.push({ symbol: t.symbol, tokenId: t.id, passed: failed.length === 0, failed: failed.map((c) => c.label) });
    if (failed.length) {
      stats.rejections[failed[0].label] = (stats.rejections[failed[0].label] ?? 0) + 1;
      if (failed.length <= 2 && !failed.some((c) => c.gate)) nearMisses.push({ t, f, checks, failed });
      continue;
    }
    const block = (label: string, value: string, rule: string) => {
      const c: Check = { label, rule, value, passed: false };
      nearMisses.unshift({ t, f, checks: [...checks, c], failed: [c] });
      stats.rejections[label] = (stats.rejections[label] ?? 0) + 1;
    };
    if (stats.halted) {
      block("Daily loss limit", "halted", "trading allowed today");
      continue;
    }
    if (slots <= 0) {
      block("Open position slots", "full", `≤ ${p.risk.maxOpenPositions} open`);
      continue;
    }
    if (entriesLeft <= 0) {
      block("Entries this run", "limit reached", `≤ ${p.risk.maxEntriesPerRun} per run`);
      continue;
    }
    const size = positionSize(p, equity, cash, f.liquidityUsd);
    if (size <= 0) {
      block("Position size", "too small", `≥ $${p.risk.minPositionUsd} within cash, $${p.risk.maxPositionUsd} cap and ${p.risk.maxSlippagePct}% max slippage`);
      continue;
    }
    const fill = simulateFill("BUY", f.priceUsd!, size, f.liquidityUsd, p.risk.feePct);
    const sizingCheck: Check = { label: "Position size", rule: `${p.risk.riskPerTradePct ? `${p.risk.riskPerTradePct}% equity at risk` : `${p.risk.positionPct * 100}% of equity`}, ≤ $${p.risk.maxPositionUsd}, ≤ ${p.risk.maxSlippagePct}% slippage`, value: `$${size.toFixed(2)} (est. slippage ${fill.slippagePct.toFixed(2)}%, fee $${fill.feeUsd.toFixed(2)})`, passed: true };
    const reasons = checks.filter((c) => !c.gate).map((c) => `${c.label.toLowerCase()} ${c.value}`);
    try {
      await prisma.$transaction(async (tx) => {
        const pos = await tx.paperPosition.create({ data: { strategyId: id, tokenId: t.id, openedAt: now, entryPrice: fill.fillPrice, quantity: fill.quantity, costUsd: size + fill.feeUsd, entryLiquidity: f.liquidityUsd, peakPrice: f.priceUsd!, lastPrice: f.priceUsd!, lastPriceAt: t.lastMarketUpdateAt ?? now } });
        await tx.paperTrade.create({ data: { strategyId: id, positionId: pos.id, tokenId: t.id, side: "BUY", ts: now, marketPrice: f.priceUsd!, fillPrice: fill.fillPrice, quantity: fill.quantity, valueUsd: size, feeUsd: fill.feeUsd, slippagePct: fill.slippagePct, reason: `All ${checks.length} entry rules passed.`, orderKey: `${pos.id}:BUY` } });
        await tx.paperStrategy.update({ where: { id }, data: { cash: { decrement: size + fill.feeUsd }, feesPaid: { increment: fill.feeUsd } } });
        await tx.paperDecision.create({ data: { strategyId: id, tokenId: t.id, ts: now, action: "BUY", summary: `Simulated buy of $${t.symbol} for $${size.toFixed(2)}: passed the data-reliability gate and all ${checks.length - checks.filter((c) => c.gate).length} strategy rules (${reasons.slice(0, 5).join(", ")}).`, checks: json([...checks, sizingCheck]), snapshot: snapshotJson(t, f) } });
      });
      cash -= size + fill.feeUsd;
      slots--;
      entriesLeft--;
      stats.entries++;
      exclude.add(t.id);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      stats.duplicatesPrevented++; // an open position for this token already exists
    }
  }

  // A few near misses per run so the agent's reasoning is visible even when it does not trade.
  const recentSkips = await prisma.paperDecision.findMany({ where: { strategyId: id, action: "SKIP", ts: { gte: new Date(now.getTime() - 2 * 3600000) } }, select: { tokenId: true } });
  const skipped = new Set(recentSkips.map((s) => s.tokenId));
  for (const m of nearMisses.filter((x) => !skipped.has(x.t.id)).slice(0, 3)) {
    skipped.add(m.t.id);
    await prisma.paperDecision.create({
      data: { strategyId: id, tokenId: m.t.id, ts: now, action: "SKIP", summary: `Skipped $${m.t.symbol}: ${m.failed.map((c) => `${c.label.toLowerCase()} ${c.value}${c.rule ? ` (rule: ${c.rule})` : ""}`).join("; ")}.`, checks: json(m.checks), snapshot: snapshotJson(m.t, m.f) },
    });
  }
  return stats;
}

/** Mark every strategy with open positions or activity to market and record an equity point. */
async function markToMarket(ids: string[], now: Date) {
  for (const id of ids) {
    const s = await prisma.paperStrategy.findUnique({ where: { id }, select: { cash: true } });
    if (!s) continue;
    const marks = await prisma.paperPosition.findMany({ where: { strategyId: id, status: "OPEN" }, select: { quantity: true, lastPrice: true } });
    const positionsValue = marks.reduce((sum, x) => sum + x.quantity * x.lastPrice, 0);
    await prisma.paperStrategy.update({ where: { id }, data: { lastRunAt: now } });
    await prisma.paperEquityPoint.create({ data: { strategyId: id, ts: now, equity: s.cash + positionsValue, cash: s.cash, positionsValue, openPositions: marks.length } });
  }
}

/** The market scan shared by all strategies. */
async function loadUniverse(now: Date): Promise<Universe> {
  const tokens = await prisma.token.findMany({
    where: {
      chainId: { in: env().enabledChains },
      isMock: false,
      status: "ACTIVE",
      priceUsd: { gt: 0 },
      liquidityUsd: { gte: 15000 },
      lastMarketUpdateAt: { gte: new Date(now.getTime() - 15 * 60000) },
    },
    orderBy: [{ trendScore: { sort: "desc", nulls: "last" } }, { volume1h: { sort: "desc", nulls: "last" } }],
    take: 250,
  });
  const openIds = (await prisma.paperPosition.findMany({ where: { status: "OPEN" }, select: { tokenId: true }, distinct: ["tokenId"] })).map((p) => p.tokenId);
  const ids = [...new Set([...tokens.map((t) => t.id), ...openIds])];
  const [baselines, flagRows] = await Promise.all([
    ownVolumeBaselines(ids),
    prisma.$queryRaw<{ tokenId: string; flags: string[] }[]>`
      SELECT DISTINCT ON ("tokenId") "tokenId", flags FROM "TrendScore" WHERE "tokenId" = ANY(${ids}) AND ts >= now() - interval '3 hours' ORDER BY "tokenId", ts DESC`,
  ]);
  return { tokens, baselines, flags: new Map(flagRows.map((r) => [r.tokenId, r.flags])) };
}

/** Job entry point: one autonomous agent run across all strategies. */
export async function runPaperTrading() {
  await ensureStrategies();
  const now = new Date();
  const run = await prisma.paperAgentRun.create({ data: { status: "running", startedAt: now } });
  try {
    const u = await loadUniverse(now);
    const enabled = await prisma.paperStrategy.findMany({ where: { enabled: true }, select: { id: true } });
    const summary: Record<string, unknown> = {};
    let entries = 0;
    let exits = 0;
    let skipped = 0;
    let eligible = 0;
    for (const def of STRATEGIES.filter((s) => enabled.some((e) => e.id === s.id))) {
      const st = await runStrategy(def.id, def.params, now, u);
      summary[def.id] = st;
      entries += st.entries;
      exits += st.exits;
      skipped += st.evaluated - st.entries;
      eligible = Math.max(eligible, st.passedGate);
    }
    // Retired strategies: exits only.
    const retired = await prisma.paperStrategy.findMany({ where: { enabled: false, positions: { some: { status: "OPEN" } } } });
    for (const r of retired) {
      const st: StrategyRunStats = { exits: 0, entries: 0, held: 0, staleHeld: 0, evaluated: 0, passedGate: 0, halted: "retired: exits only", duplicatesPrevented: 0, rejections: {}, candidates: [] };
      await manageExits(r.id, r.params as unknown as StrategyParams, feePct(r.params), now, u, st);
      summary[r.id] = st;
      exits += st.exits;
    }
    await markToMarket([...STRATEGIES.map((s) => s.id).filter((id) => enabled.some((e) => e.id === id)), ...retired.map((r) => r.id)], now);
    await prisma.paperEquityPoint.deleteMany({ where: { ts: { lt: new Date(now.getTime() - 90 * 86400000) } } });
    await prisma.paperAgentRun.deleteMany({ where: { startedAt: { lt: new Date(now.getTime() - 14 * 86400000) } } });
    await prisma.paperAgentRun.update({ where: { id: run.id }, data: { status: "ok", finishedAt: new Date(), scanned: u.tokens.length, eligible, entries, exits, skipped, summary: json(summary) } });
    return { scanned: u.tokens.length, eligible, entries, exits };
  } catch (e) {
    await prisma.paperAgentRun.update({ where: { id: run.id }, data: { status: "error", finishedAt: new Date(), error: (e as Error).message.slice(0, 1000) } });
    throw e;
  }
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
    prisma.paperStrategy.update({ where: { id }, data: { cash: def.startingBalance, startingBalance: def.startingBalance, realizedPnl: 0, feesPaid: 0, lastRunAt: null, haltedUntil: null, haltReason: null } }),
  ]);
}

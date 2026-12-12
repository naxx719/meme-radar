import "server-only";
import { prisma } from "../db";
import { llmStatus } from "../ai/provider";
import { ensureStrategies } from "./engine";
import { performance, STRATEGIES } from "./strategies";

const tokenSelect = { id: true, symbol: true, name: true, chainId: true, address: true, logoUrl: true, priceUsd: true, lastMarketUpdateAt: true, riskLevel: true } as const;

export async function getPaperOverview(strategyId?: string | null) {
  await ensureStrategies();
  const all = await prisma.paperStrategy.findMany({ orderBy: { createdAt: "asc" } });
  // Current strategies first; retired ones stay visible for their history.
  const order = new Map(STRATEGIES.map((s, i) => [s.id, i]));
  const strategies = [...all].sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));
  const ids = strategies.map((s) => s.id);
  const [open, closed, curves, lastRun] = await Promise.all([
    prisma.paperPosition.findMany({ where: { strategyId: { in: ids }, status: "OPEN" }, include: { token: { select: tokenSelect } }, orderBy: { openedAt: "desc" } }),
    prisma.paperPosition.findMany({ where: { strategyId: { in: ids }, status: "CLOSED" }, select: { strategyId: true, pnlPct: true, pnlUsd: true } }),
    prisma.$queryRaw<{ strategyId: string; t: Date; equity: number }[]>`
      SELECT "strategyId", date_bin('1 hour', ts, TIMESTAMP '2000-01-01') AS t, (ARRAY_AGG(equity ORDER BY ts DESC))[1] AS equity
      FROM "PaperEquityPoint" WHERE "strategyId" = ANY(${ids}) AND ts >= now() - interval '30 days'
      GROUP BY 1, 2 ORDER BY 2`,
    prisma.jobRun.findFirst({ where: { job: "paper.trade", status: "ok" }, orderBy: { startedAt: "desc" }, select: { finishedAt: true } }),
  ]);
  const agentRuns = await prisma.paperAgentRun.findMany({ orderBy: { startedAt: "desc" }, take: 20 });
  const filter = strategyId && ids.includes(strategyId) ? { strategyId } : { strategyId: { in: ids } };
  const [trades, decisions] = await Promise.all([
    prisma.paperTrade.findMany({ where: filter, orderBy: { ts: "desc" }, take: 100, include: { token: { select: tokenSelect } } }),
    prisma.paperDecision.findMany({ where: filter, orderBy: { ts: "desc" }, take: 60, include: { token: { select: tokenSelect } } }),
  ]);
  const curveMap = new Map<string, { t: Date; equity: number }[]>();
  for (const c of curves) {
    const arr = curveMap.get(c.strategyId) ?? [];
    arr.push({ t: c.t, equity: Number(c.equity) });
    curveMap.set(c.strategyId, arr);
  }
  const strategyName = new Map(strategies.map((s) => [s.id, s.name]));
  const positions = open.map((p) => {
    // Mark to the latest stored market price when it is newer than the engine's last mark.
    const fresh = p.token.priceUsd !== null && p.token.lastMarketUpdateAt && p.token.lastMarketUpdateAt > p.lastPriceAt;
    const mark = fresh ? p.token.priceUsd! : p.lastPrice;
    const value = p.quantity * mark;
    return {
      id: p.id,
      strategyId: p.strategyId,
      strategyName: strategyName.get(p.strategyId),
      token: p.token,
      openedAt: p.openedAt,
      entryPrice: p.entryPrice,
      markPrice: mark,
      markedAt: fresh ? p.token.lastMarketUpdateAt : p.lastPriceAt,
      quantity: p.quantity,
      costUsd: p.costUsd,
      valueUsd: value,
      pnlUsd: value - p.costUsd,
      pnlPct: ((value - p.costUsd) / p.costUsd) * 100,
      peakPrice: p.peakPrice,
    };
  });
  return {
    ai: llmStatus(),
    lastRunAt: lastRun?.finishedAt ?? null,
    strategies: strategies.map((s) => {
      const mine = positions.filter((p) => p.strategyId === s.id);
      const openValue = mine.reduce((a, p) => a + p.valueUsd, 0);
      const openCost = mine.reduce((a, p) => a + p.costUsd, 0);
      const mineClosed = closed.filter((c) => c.strategyId === s.id && c.pnlPct !== null);
      const closedPcts = mineClosed.map((c) => c.pnlPct!);
      const curve = curveMap.get(s.id) ?? [];
      return {
        id: s.id,
        name: s.name,
        description: s.description,
        params: s.params,
        enabled: s.enabled,
        startingBalance: s.startingBalance,
        cash: s.cash,
        feesPaid: s.feesPaid,
        lastRunAt: s.lastRunAt,
        openPositions: mine.length,
        stats: performance(s.startingBalance, s.cash, openValue, openCost, s.realizedPnl, closedPcts, curve.map((c) => c.equity), mineClosed.map((c) => c.pnlUsd ?? 0)),
        haltedUntil: s.haltedUntil,
        haltReason: s.haltedUntil && s.haltedUntil > new Date() ? s.haltReason : null,
        retired: !order.has(s.id),
        curve,
      };
    }),
    agentRuns,
    positions,
    trades: trades.map((t) => ({ ...t, strategyName: strategyName.get(t.strategyId) })),
    decisions: decisions.map((d) => ({ ...d, strategyName: strategyName.get(d.strategyId) })),
  };
}

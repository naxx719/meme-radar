/**
 * Paper-trading strategies: pure, deterministic rule evaluation (no I/O) so every simulated
 * decision can be reproduced and explained. Virtual money only — nothing here can trade.
 */
export type RiskLabel = "LOW" | "MODERATE" | "HIGH" | "INSUFFICIENT_DATA";

export interface StrategyParams {
  universe: {
    minAgeHours?: number;
    maxAgeHours?: number;
    minLiquidity: number;
    minVolume1h?: number;
    minVolume24h?: number;
    allowedRisk: RiskLabel[];
    maxDataAgeMinutes: number;
  };
  entry: {
    minChange1h?: number;
    maxChange1h?: number;
    minChange24h?: number;
    maxChange24h?: number;
    minBuyShare1h?: number; // buys / (buys + sells), 0–1
    minVolumeAccel?: number;
    minTrendScore?: number;
  };
  exit: {
    takeProfitPct: number;
    stopLossPct: number;
    trailingStopPct: number; // from the highest price seen while holding
    maxHoldHours: number;
    liquidityDropPct: number; // vs. liquidity at entry
    exitOnHighRisk: boolean;
  };
  sizing: {
    positionPct: number; // of current equity
    maxOpenPositions: number;
    feePct: number; // per side, applied to traded value
    maxSlippagePct: number; // skip / shrink entries whose estimated price impact exceeds this
    minPositionUsd: number;
  };
  cooldownHours: number; // no re-entry into the same token within this window
}

export interface StrategyDef {
  id: string;
  name: string;
  description: string;
  startingBalance: number;
  params: StrategyParams;
}

export const STRATEGIES: StrategyDef[] = [
  {
    id: "early-momentum",
    name: "Early Momentum",
    description: "Tokens launched in the last 24h with rising price, accelerating volume and more buys than sells. High risk by design; tight exits.",
    startingBalance: 10000,
    params: {
      universe: { minAgeHours: 0.5, maxAgeHours: 24, minLiquidity: 15000, minVolume1h: 5000, allowedRisk: ["LOW", "MODERATE", "INSUFFICIENT_DATA"], maxDataAgeMinutes: 15 },
      entry: { minChange1h: 5, maxChange1h: 80, minBuyShare1h: 0.55, minVolumeAccel: 2 },
      exit: { takeProfitPct: 50, stopLossPct: 20, trailingStopPct: 25, maxHoldHours: 24, liquidityDropPct: 40, exitOnHighRisk: true },
      sizing: { positionPct: 0.05, maxOpenPositions: 8, feePct: 0.5, maxSlippagePct: 3, minPositionUsd: 50 },
      cooldownHours: 24,
    },
  },
  {
    id: "attention-breakout",
    name: "Attention Breakout",
    description: "Tokens with a high Trend Score (social and volume acceleration) that are not falling in the last hour. Medium-term holds.",
    startingBalance: 10000,
    params: {
      universe: { minAgeHours: 2, minLiquidity: 25000, minVolume24h: 25000, allowedRisk: ["LOW", "MODERATE"], maxDataAgeMinutes: 15 },
      entry: { minTrendScore: 35, minChange24h: 0, minChange1h: -5, minBuyShare1h: 0.5 },
      exit: { takeProfitPct: 40, stopLossPct: 18, trailingStopPct: 20, maxHoldHours: 48, liquidityDropPct: 35, exitOnHighRisk: true },
      sizing: { positionPct: 0.06, maxOpenPositions: 6, feePct: 0.5, maxSlippagePct: 2.5, minPositionUsd: 50 },
      cooldownHours: 24,
    },
  },
  {
    id: "established-trend",
    name: "Established Trend",
    description: "Coins at least 7 days old with deep liquidity and a Low risk label, in a moderate uptrend. Conservative sizing and exits.",
    startingBalance: 10000,
    params: {
      universe: { minAgeHours: 168, minLiquidity: 100000, minVolume24h: 100000, allowedRisk: ["LOW"], maxDataAgeMinutes: 15 },
      entry: { minChange24h: 3, maxChange24h: 40, minChange1h: 0, minBuyShare1h: 0.5 },
      exit: { takeProfitPct: 25, stopLossPct: 10, trailingStopPct: 12, maxHoldHours: 72, liquidityDropPct: 30, exitOnHighRisk: true },
      sizing: { positionPct: 0.08, maxOpenPositions: 6, feePct: 0.3, maxSlippagePct: 1.5, minPositionUsd: 50 },
      cooldownHours: 48,
    },
  },
];

/** Market facts a decision is based on (all from MemeRadar's stored provider data). */
export interface MarketFacts {
  priceUsd: number | null;
  liquidityUsd: number | null;
  volume1h: number | null;
  volume24h: number | null;
  priceChange1h: number | null;
  priceChange24h: number | null;
  buys1h: number | null;
  sells1h: number | null;
  trendScore: number | null;
  riskLevel: RiskLabel | null;
  honeypot: boolean | null;
  riskFlags: string[];
  ageHours: number | null;
  dataAgeMinutes: number | null;
}

export interface Check {
  label: string;
  rule: string;
  value: string;
  passed: boolean;
}

const f1 = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1));
const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

export function buyShare(f: Pick<MarketFacts, "buys1h" | "sells1h">): number | null {
  const b = f.buys1h ?? 0;
  const s = f.sells1h ?? 0;
  return b + s > 0 ? b / (b + s) : null;
}

export function volumeAccel(f: Pick<MarketFacts, "volume1h" | "volume24h">): number | null {
  if (f.volume1h === null || f.volume24h === null) return null;
  const base = (f.volume24h - f.volume1h) / 23;
  return base > 0 ? f.volume1h / base : null;
}

/** Evaluate universe + entry rules. Missing data fails the rule (never assumed). */
export function evaluateEntry(p: StrategyParams, f: MarketFacts): Check[] {
  const c: Check[] = [];
  const add = (label: string, rule: string, v: number | null, passed: (x: number) => boolean, fmt: (x: number) => string = f1) =>
    c.push({ label, rule, value: v === null ? "n/a" : fmt(v), passed: v !== null && passed(v) });
  const u = p.universe;
  const e = p.entry;
  add("Data freshness", `≤ ${u.maxDataAgeMinutes} min old`, f.dataAgeMinutes, (x) => x <= u.maxDataAgeMinutes, (x) => `${Math.round(x)} min`);
  c.push({ label: "Price available", rule: "price > 0", value: f.priceUsd === null ? "n/a" : String(f.priceUsd), passed: f.priceUsd !== null && f.priceUsd > 0 });
  c.push({ label: "Not a reported honeypot", rule: "no provider reports a honeypot", value: f.honeypot === true ? "honeypot reported" : f.honeypot === false ? "not reported" : "not checked", passed: f.honeypot !== true });
  c.push({ label: "Risk label", rule: `one of ${u.allowedRisk.join(", ")}`, value: f.riskLevel ?? "unassessed", passed: !!f.riskLevel && u.allowedRisk.includes(f.riskLevel) });
  if (u.minAgeHours !== undefined) add("Token age", `≥ ${u.minAgeHours}h`, f.ageHours, (x) => x >= u.minAgeHours!, (x) => `${f1(x)}h`);
  if (u.maxAgeHours !== undefined) add("Token age", `≤ ${u.maxAgeHours}h`, f.ageHours, (x) => x <= u.maxAgeHours!, (x) => `${f1(x)}h`);
  add("Liquidity", `≥ ${usd(u.minLiquidity)}`, f.liquidityUsd, (x) => x >= u.minLiquidity, usd);
  if (u.minVolume1h !== undefined) add("Volume 1h", `≥ ${usd(u.minVolume1h)}`, f.volume1h, (x) => x >= u.minVolume1h!, usd);
  if (u.minVolume24h !== undefined) add("Volume 24h", `≥ ${usd(u.minVolume24h)}`, f.volume24h, (x) => x >= u.minVolume24h!, usd);
  if (e.minTrendScore !== undefined) add("Trend Score", `≥ ${e.minTrendScore}`, f.trendScore, (x) => x >= e.minTrendScore!);
  if (e.minChange1h !== undefined) add("1h change", `≥ ${e.minChange1h}%`, f.priceChange1h, (x) => x >= e.minChange1h!, (x) => `${f1(x)}%`);
  if (e.maxChange1h !== undefined) add("1h change", `≤ ${e.maxChange1h}% (avoid chasing spikes)`, f.priceChange1h, (x) => x <= e.maxChange1h!, (x) => `${f1(x)}%`);
  if (e.minChange24h !== undefined) add("24h change", `≥ ${e.minChange24h}%`, f.priceChange24h, (x) => x >= e.minChange24h!, (x) => `${f1(x)}%`);
  if (e.maxChange24h !== undefined) add("24h change", `≤ ${e.maxChange24h}%`, f.priceChange24h, (x) => x <= e.maxChange24h!, (x) => `${f1(x)}%`);
  if (e.minBuyShare1h !== undefined) add("Buy share (1h txns)", `≥ ${Math.round(e.minBuyShare1h * 100)}%`, buyShare(f), (x) => x >= e.minBuyShare1h!, (x) => `${Math.round(x * 100)}%`);
  if (e.minVolumeAccel !== undefined) add("Volume acceleration", `1h ≥ ${e.minVolumeAccel}× hourly average`, volumeAccel(f), (x) => x >= e.minVolumeAccel!, (x) => `${f1(x)}×`);
  return c;
}

/** Estimated price impact of trading `sizeUsd` against a constant-product pool with total liquidity `liquidityUsd`. */
export function estimateSlippagePct(sizeUsd: number, liquidityUsd: number | null, cap = 50): number {
  if (!liquidityUsd || liquidityUsd <= 0) return cap;
  const side = liquidityUsd / 2;
  return Math.min(cap, (sizeUsd / (side + sizeUsd)) * 100);
}

/** Position size: % of equity, limited by cash and by the strategy's maximum slippage. */
export function positionSize(p: StrategyParams, equity: number, cash: number, liquidityUsd: number | null): number {
  const target = equity * p.sizing.positionPct;
  const maxBySlip = liquidityUsd ? ((p.sizing.maxSlippagePct / 100) * (liquidityUsd / 2)) / (1 - p.sizing.maxSlippagePct / 100) : 0;
  const size = Math.min(target, cash / (1 + p.sizing.feePct / 100), maxBySlip);
  return size >= p.sizing.minPositionUsd ? size : 0;
}

export interface OpenPositionState {
  entryPrice: number;
  peakPrice: number;
  openedAt: Date;
  entryLiquidity: number | null;
}

export interface ExitDecision {
  exit: boolean;
  reason: string;
  unsellable?: boolean; // honeypot: simulated as a total loss
  checks: Check[];
}

/** Exit rules, in priority order. Returns the first that fires. */
export function evaluateExit(p: StrategyParams, pos: OpenPositionState, f: MarketFacts, now = new Date()): ExitDecision {
  const x = p.exit;
  const price = f.priceUsd ?? pos.entryPrice;
  const pnlPct = ((price - pos.entryPrice) / pos.entryPrice) * 100;
  const fromPeak = pos.peakPrice > 0 ? ((pos.peakPrice - price) / pos.peakPrice) * 100 : 0;
  const heldH = (now.getTime() - pos.openedAt.getTime()) / 3600000;
  const liqDrop = pos.entryLiquidity && f.liquidityUsd !== null ? ((pos.entryLiquidity - f.liquidityUsd) / pos.entryLiquidity) * 100 : null;
  const checks: Check[] = [
    { label: "Unrealised P&L", rule: `take profit at +${x.takeProfitPct}%, stop at −${x.stopLossPct}%`, value: `${f1(pnlPct)}%`, passed: pnlPct < x.takeProfitPct && pnlPct > -x.stopLossPct },
    { label: "Drawdown from peak", rule: `trailing stop ${x.trailingStopPct}%`, value: `${f1(fromPeak)}%`, passed: !(fromPeak >= x.trailingStopPct && pos.peakPrice > pos.entryPrice) },
    { label: "Holding time", rule: `≤ ${x.maxHoldHours}h`, value: `${f1(heldH)}h`, passed: heldH < x.maxHoldHours },
    { label: "Liquidity vs. entry", rule: `drop < ${x.liquidityDropPct}%`, value: liqDrop === null ? "n/a" : `${f1(-liqDrop)}%`, passed: liqDrop === null || liqDrop < x.liquidityDropPct },
    { label: "Risk label", rule: x.exitOnHighRisk ? "not High" : "ignored", value: f.riskLevel ?? "unassessed", passed: !(x.exitOnHighRisk && f.riskLevel === "HIGH") },
    { label: "Honeypot", rule: "not reported", value: f.honeypot === true ? "reported" : "not reported", passed: f.honeypot !== true },
  ];
  if (f.honeypot === true) return { exit: true, unsellable: true, reason: "A security provider now reports a honeypot. Simulated as unsellable: the position is written off as a total loss.", checks };
  if (liqDrop !== null && liqDrop >= x.liquidityDropPct) return { exit: true, reason: `Liquidity fell ${f1(liqDrop)}% since entry (limit ${x.liquidityDropPct}%), a common sign of liquidity being withdrawn.`, checks };
  if (x.exitOnHighRisk && f.riskLevel === "HIGH") return { exit: true, reason: `Risk label changed to High${f.riskFlags[0] ? ` (${f.riskFlags[0]})` : ""}.`, checks };
  if (pnlPct <= -x.stopLossPct) return { exit: true, reason: `Stop loss: price is ${f1(pnlPct)}% from entry (limit −${x.stopLossPct}%).`, checks };
  if (pnlPct >= x.takeProfitPct) return { exit: true, reason: `Take profit: price is +${f1(pnlPct)}% from entry (target +${x.takeProfitPct}%).`, checks };
  if (pos.peakPrice > pos.entryPrice && fromPeak >= x.trailingStopPct) return { exit: true, reason: `Trailing stop: price fell ${f1(fromPeak)}% from the peak reached while holding (limit ${x.trailingStopPct}%).`, checks };
  if (heldH >= x.maxHoldHours) return { exit: true, reason: `Maximum holding time of ${x.maxHoldHours}h reached.`, checks };
  return { exit: false, reason: "All exit rules still within limits.", checks };
}

export interface PerformanceStats {
  equity: number;
  returnPct: number;
  realizedPnl: number;
  unrealizedPnl: number;
  closedTrades: number;
  wins: number;
  winRate: number | null;
  avgWinPct: number | null;
  avgLossPct: number | null;
  maxDrawdownPct: number | null;
}

/** Summary statistics from closed positions and the equity curve. */
export function performance(start: number, cash: number, openValue: number, openCost: number, realized: number, closedPnlPcts: number[], equityCurve: number[]): PerformanceStats {
  const equity = cash + openValue;
  const wins = closedPnlPcts.filter((x) => x > 0);
  const losses = closedPnlPcts.filter((x) => x <= 0);
  let peak = -Infinity;
  let mdd = 0;
  for (const e of [...equityCurve, equity]) {
    peak = Math.max(peak, e);
    if (peak > 0) mdd = Math.max(mdd, ((peak - e) / peak) * 100);
  }
  const avg = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  return {
    equity,
    returnPct: ((equity - start) / start) * 100,
    realizedPnl: realized,
    unrealizedPnl: openValue - openCost,
    closedTrades: closedPnlPcts.length,
    wins: wins.length,
    winRate: closedPnlPcts.length ? (wins.length / closedPnlPcts.length) * 100 : null,
    avgWinPct: avg(wins),
    avgLossPct: avg(losses),
    maxDrawdownPct: equityCurve.length ? mdd : null,
  };
}

/**
 * Paper-trading strategies: pure, deterministic rule evaluation (no I/O) so every simulated
 * decision can be reproduced, tested and explained. Virtual money only — nothing here can
 * trade, sign or touch a wallet.
 *
 * Every strategy first applies the same data-reliability gate (fresh data, passed quality
 * checks, a confirmed trading pair, no honeypot report, acceptable risk label). Missing data
 * fails a rule; it is never assumed to be fine. Knowing when NOT to buy is the point.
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
    minQuality: number; // data-quality score 0–1
    allowBondingCurve: boolean; // pre-graduation launchpad tokens
    maxTop10HolderPct?: number; // unknown fails when set
    requireAuthoritiesRevoked?: boolean; // Solana mint/freeze: a reported active authority fails
  };
  entry: {
    minChange1h?: number;
    maxChange1h?: number;
    maxChange5m?: number; // avoid buying a vertical candle
    minChange24h?: number;
    maxChange24h?: number;
    minBuyShare1h?: number;
    minTraders1h?: number; // unique traders (Jupiter) or 1h transactions
    minOrganicScore?: number; // applies only when Jupiter reports one
    minVolumeAccel?: number; // vs. a meaningful baseline (see analysis/trend.ts)
    minTrendScore?: number;
    minMarketScore?: number;
    minSocialScore?: number; // unknown social data fails
    minTrendConfidence?: number;
    maxAbsChange1h?: number; // volatility cap
    rejectBotLikeSocial?: boolean;
  };
  exit: {
    takeProfitPct: number;
    stopLossPct: number;
    trailingStopPct: number;
    maxHoldHours: number;
    liquidityDropPct: number;
    exitOnHighRisk: boolean;
  };
  risk: {
    positionPct: number; // of current equity
    riskPerTradePct?: number; // if set, size = equity × risk ÷ stop distance (capped by positionPct)
    maxPositionUsd: number;
    minPositionUsd: number;
    maxOpenPositions: number;
    maxDailyLossPct: number; // of start-of-day equity: halt new entries for the rest of the UTC day
    maxEntriesPerRun: number;
    feePct: number; // per side
    maxSlippagePct: number;
    cooldownHours: number; // no re-entry into the same token
  };
}

export interface StrategyDef {
  id: string;
  name: string;
  description: string;
  startingBalance: number;
  params: StrategyParams;
}

const GATE = { maxDataAgeMinutes: 10, minQuality: 0.6, allowBondingCurve: false };

export const STRATEGIES: StrategyDef[] = [
  {
    id: "early-launch",
    name: "Early Launch",
    description: "Tokens 15 minutes to 6 hours old that already have real liquidity, broad participation and buying pressure, without extreme holder concentration or active mint/freeze authority. Highest risk; small sizes and tight exits.",
    startingBalance: 10000,
    params: {
      universe: { ...GATE, minAgeHours: 0.25, maxAgeHours: 6, minLiquidity: 20000, minVolume1h: 10000, allowedRisk: ["LOW", "MODERATE", "INSUFFICIENT_DATA"], maxTop10HolderPct: 40, requireAuthoritiesRevoked: true },
      entry: { minChange1h: 5, maxChange1h: 100, maxChange5m: 25, minBuyShare1h: 0.55, minTraders1h: 60, minOrganicScore: 40 },
      exit: { takeProfitPct: 60, stopLossPct: 20, trailingStopPct: 25, maxHoldHours: 12, liquidityDropPct: 35, exitOnHighRisk: true },
      risk: { positionPct: 0.03, maxPositionUsd: 400, minPositionUsd: 50, maxOpenPositions: 6, maxDailyLossPct: 8, maxEntriesPerRun: 2, feePct: 0.5, maxSlippagePct: 2.5, cooldownHours: 24 },
    },
  },
  {
    id: "momentum",
    name: "Momentum",
    description: "Tokens at least 6 hours old with a strong market-momentum score, rising 1h and 24h prices and more buys than sells. Avoids parabolic moves.",
    startingBalance: 10000,
    params: {
      universe: { ...GATE, minAgeHours: 6, minLiquidity: 50000, minVolume24h: 100000, allowedRisk: ["LOW", "MODERATE"] },
      entry: { minMarketScore: 50, minTrendConfidence: 0.5, minChange1h: 2, maxChange1h: 40, maxChange5m: 15, minChange24h: 5, minBuyShare1h: 0.52 },
      exit: { takeProfitPct: 35, stopLossPct: 15, trailingStopPct: 15, maxHoldHours: 48, liquidityDropPct: 30, exitOnHighRisk: true },
      risk: { positionPct: 0.05, maxPositionUsd: 600, minPositionUsd: 50, maxOpenPositions: 6, maxDailyLossPct: 6, maxEntriesPerRun: 2, feePct: 0.4, maxSlippagePct: 2, cooldownHours: 24 },
    },
  },
  {
    id: "volume-breakout",
    name: "Volume Breakout",
    description: "1h volume at least 3× a measured baseline while price has not run yet (0–30% in 1h) and buys dominate. Requires a real baseline and no suspicious-volume flag.",
    startingBalance: 10000,
    params: {
      universe: { ...GATE, minAgeHours: 3, minLiquidity: 30000, minVolume1h: 20000, allowedRisk: ["LOW", "MODERATE"] },
      entry: { minVolumeAccel: 3, minChange1h: 0, maxChange1h: 30, maxChange5m: 12, minBuyShare1h: 0.55, minOrganicScore: 35 },
      exit: { takeProfitPct: 40, stopLossPct: 15, trailingStopPct: 18, maxHoldHours: 24, liquidityDropPct: 30, exitOnHighRisk: true },
      risk: { positionPct: 0.04, maxPositionUsd: 500, minPositionUsd: 50, maxOpenPositions: 6, maxDailyLossPct: 6, maxEntriesPerRun: 2, feePct: 0.4, maxSlippagePct: 2, cooldownHours: 24 },
    },
  },
  {
    id: "social-hype",
    name: "Social Hype",
    description: "Genuine, growing social attention (social momentum ≥ 40, no bot-like patterns) backed by at least moderate market activity. Inactive while no social source is collecting.",
    startingBalance: 10000,
    params: {
      universe: { ...GATE, minAgeHours: 1, minLiquidity: 25000, minVolume1h: 5000, allowedRisk: ["LOW", "MODERATE", "INSUFFICIENT_DATA"] },
      entry: { minSocialScore: 40, minMarketScore: 25, rejectBotLikeSocial: true, minChange1h: -5, maxChange1h: 60, maxChange5m: 20, minBuyShare1h: 0.5 },
      exit: { takeProfitPct: 50, stopLossPct: 18, trailingStopPct: 20, maxHoldHours: 24, liquidityDropPct: 35, exitOnHighRisk: true },
      risk: { positionPct: 0.04, maxPositionUsd: 500, minPositionUsd: 50, maxOpenPositions: 5, maxDailyLossPct: 8, maxEntriesPerRun: 2, feePct: 0.5, maxSlippagePct: 2.5, cooldownHours: 24 },
    },
  },
  {
    id: "risk-adjusted",
    name: "Risk-Adjusted",
    description: "Only deep-liquidity tokens a day or more old with a Low risk label, high data quality and known holder concentration. Sized so a stop-loss costs about 1% of equity.",
    startingBalance: 10000,
    params: {
      universe: { ...GATE, minQuality: 0.8, minAgeHours: 24, minLiquidity: 100000, minVolume24h: 100000, allowedRisk: ["LOW"], maxTop10HolderPct: 30 },
      entry: { minTrendScore: 25, minChange24h: -5, maxChange24h: 40, maxAbsChange1h: 15, minBuyShare1h: 0.5 },
      exit: { takeProfitPct: 25, stopLossPct: 10, trailingStopPct: 10, maxHoldHours: 72, liquidityDropPct: 25, exitOnHighRisk: true },
      risk: { positionPct: 0.1, riskPerTradePct: 1, maxPositionUsd: 1000, minPositionUsd: 50, maxOpenPositions: 6, maxDailyLossPct: 4, maxEntriesPerRun: 2, feePct: 0.3, maxSlippagePct: 1.5, cooldownHours: 48 },
    },
  },
];

/** Market facts a decision is based on (all from MemeRadar's stored provider data). */
export interface MarketFacts {
  chainId: string;
  priceUsd: number | null;
  liquidityUsd: number | null;
  volume1h: number | null;
  volume24h: number | null;
  priceChange5m: number | null;
  priceChange1h: number | null;
  priceChange24h: number | null;
  buys1h: number | null;
  sells1h: number | null;
  traders1h: number | null;
  organicScore: number | null;
  top10HolderPct: number | null;
  mintRevoked: boolean | null;
  freezeRevoked: boolean | null;
  onBondingCurve: boolean;
  trendScore: number | null;
  marketScore: number | null;
  socialScore: number | null;
  trendConfidence: number | null;
  trendFlags: string[];
  volumeAccel: number | null; // vs. baseline; null when no meaningful baseline
  riskLevel: RiskLabel | null;
  honeypot: boolean | null;
  riskFlags: string[];
  qualityScore: number | null;
  qualityFlags: string[];
  pairConfirmed: boolean;
  ageHours: number | null;
  dataAgeMinutes: number | null;
}

export interface Check {
  label: string;
  rule: string;
  value: string;
  passed: boolean;
  gate?: boolean; // part of the shared data-reliability gate
}

const f1 = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1));
const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const pct = (v: number) => `${f1(v)}%`;

export function buyShare(f: Pick<MarketFacts, "buys1h" | "sells1h">): number | null {
  if (f.buys1h === null || f.sells1h === null) return null;
  const n = f.buys1h + f.sells1h;
  return n > 0 ? f.buys1h / n : null;
}

const BOT_FLAG = /one author|burst|under 30 days|spam or duplicates/i;

/** The shared data-reliability gate. A token that fails it is never bought by any strategy. */
export function reliabilityGate(p: StrategyParams, f: MarketFacts): Check[] {
  const u = p.universe;
  const g = (label: string, rule: string, value: string, passed: boolean): Check => ({ label, rule, value, passed, gate: true });
  return [
    g("Data freshness", `≤ ${u.maxDataAgeMinutes} min old`, f.dataAgeMinutes === null ? "no data" : `${Math.round(f.dataAgeMinutes)} min`, f.dataAgeMinutes !== null && f.dataAgeMinutes <= u.maxDataAgeMinutes),
    g("Price available", "price > 0", f.priceUsd === null ? "n/a" : String(f.priceUsd), f.priceUsd !== null && f.priceUsd > 0),
    g("Data quality", `≥ ${Math.round(u.minQuality * 100)}%`, f.qualityScore === null ? "not checked" : `${Math.round(f.qualityScore * 100)}%`, f.qualityScore !== null && f.qualityScore >= u.minQuality),
    g("Trading pair confirmed", "DexScreener pair on this chain", f.pairConfirmed ? "confirmed" : "not confirmed", f.pairConfirmed),
    g("Not a reported honeypot", "no provider reports a honeypot", f.honeypot === true ? "honeypot reported" : f.honeypot === false ? "not reported" : "not checked", f.honeypot !== true),
    g("Risk label", `one of ${u.allowedRisk.join(", ")}`, f.riskLevel ?? "unassessed", !!f.riskLevel && u.allowedRisk.includes(f.riskLevel)),
    g("Launch stage", u.allowBondingCurve ? "any" : "graduated (not on a bonding curve)", f.onBondingCurve ? "bonding curve" : "trading pool", u.allowBondingCurve || !f.onBondingCurve),
  ];
}

/** Evaluate gate + universe + entry rules. */
export function evaluateEntry(p: StrategyParams, f: MarketFacts): Check[] {
  const c: Check[] = reliabilityGate(p, f);
  const add = (label: string, rule: string, v: number | null, passed: (x: number) => boolean, fmt: (x: number) => string = f1) =>
    c.push({ label, rule, value: v === null ? "n/a" : fmt(v), passed: v !== null && passed(v) });
  const u = p.universe;
  const e = p.entry;
  if (u.minAgeHours !== undefined) add("Token age", `≥ ${u.minAgeHours}h`, f.ageHours, (x) => x >= u.minAgeHours!, (x) => `${f1(x)}h`);
  if (u.maxAgeHours !== undefined) add("Token age", `≤ ${u.maxAgeHours}h`, f.ageHours, (x) => x <= u.maxAgeHours!, (x) => `${f1(x)}h`);
  add("Liquidity", `≥ ${usd(u.minLiquidity)}`, f.liquidityUsd, (x) => x >= u.minLiquidity, usd);
  if (u.minVolume1h !== undefined) add("Volume 1h", `≥ ${usd(u.minVolume1h)}`, f.volume1h, (x) => x >= u.minVolume1h!, usd);
  if (u.minVolume24h !== undefined) add("Volume 24h", `≥ ${usd(u.minVolume24h)}`, f.volume24h, (x) => x >= u.minVolume24h!, usd);
  if (u.maxTop10HolderPct !== undefined) add("Top-10 holders", `≤ ${u.maxTop10HolderPct}% of supply (must be known)`, f.top10HolderPct, (x) => x <= u.maxTop10HolderPct!, pct);
  if (u.requireAuthoritiesRevoked && f.chainId === "solana") {
    const active = f.mintRevoked === false || f.freezeRevoked === false;
    c.push({ label: "Mint / freeze authority", rule: "not reported as active", value: active ? "active authority reported" : f.mintRevoked === null && f.freezeRevoked === null ? "not reported" : "revoked", passed: !active });
  }
  if (e.minTrendScore !== undefined) add("Trend Score", `≥ ${e.minTrendScore}`, f.trendScore, (x) => x >= e.minTrendScore!);
  if (e.minMarketScore !== undefined) add("Market momentum", `≥ ${e.minMarketScore}`, f.marketScore, (x) => x >= e.minMarketScore!);
  if (e.minSocialScore !== undefined) add("Social momentum", `≥ ${e.minSocialScore} (unknown fails)`, f.socialScore, (x) => x >= e.minSocialScore!);
  if (e.minTrendConfidence !== undefined) add("Score confidence", `≥ ${Math.round(e.minTrendConfidence * 100)}%`, f.trendConfidence, (x) => x >= e.minTrendConfidence!, (x) => `${Math.round(x * 100)}%`);
  if (e.rejectBotLikeSocial) {
    const bot = f.trendFlags.filter((x) => BOT_FLAG.test(x));
    c.push({ label: "Bot-like social patterns", rule: "none detected", value: bot.length ? bot[0] : "none detected", passed: bot.length === 0 });
  }
  if (e.minVolumeAccel !== undefined) add("Volume vs. baseline", `≥ ${e.minVolumeAccel}× (needs a measured baseline)`, f.volumeAccel, (x) => x >= e.minVolumeAccel!, (x) => `${f1(x)}×`);
  if (e.minChange1h !== undefined) add("1h change", `≥ ${e.minChange1h}%`, f.priceChange1h, (x) => x >= e.minChange1h!, pct);
  if (e.maxChange1h !== undefined) add("1h change", `≤ ${e.maxChange1h}% (avoid chasing)`, f.priceChange1h, (x) => x <= e.maxChange1h!, pct);
  if (e.maxAbsChange1h !== undefined) add("1h volatility", `|change| ≤ ${e.maxAbsChange1h}%`, f.priceChange1h, (x) => Math.abs(x) <= e.maxAbsChange1h!, pct);
  // 5m change protects against buying a vertical candle; when unknown it cannot protect, so it fails.
  if (e.maxChange5m !== undefined) add("5m change", `≤ ${e.maxChange5m}% (no vertical candle)`, f.priceChange5m, (x) => x <= e.maxChange5m!, pct);
  if (e.minChange24h !== undefined) add("24h change", `≥ ${e.minChange24h}%`, f.priceChange24h, (x) => x >= e.minChange24h!, pct);
  if (e.maxChange24h !== undefined) add("24h change", `≤ ${e.maxChange24h}%`, f.priceChange24h, (x) => x <= e.maxChange24h!, pct);
  if (e.minBuyShare1h !== undefined) add("Buy share (1h)", `≥ ${Math.round(e.minBuyShare1h * 100)}%`, buyShare(f), (x) => x >= e.minBuyShare1h!, (x) => `${Math.round(x * 100)}%`);
  if (e.minTraders1h !== undefined) {
    const n = f.traders1h ?? (f.buys1h !== null && f.sells1h !== null ? f.buys1h + f.sells1h : null);
    add(f.traders1h !== null ? "Unique traders (1h)" : "Transactions (1h)", `≥ ${e.minTraders1h}`, n, (x) => x >= e.minTraders1h!, (x) => String(Math.round(x)));
  }
  if (e.minOrganicScore !== undefined && f.organicScore !== null) add("Organic activity", `Jupiter organic score ≥ ${e.minOrganicScore}`, f.organicScore, (x) => x >= e.minOrganicScore!, (x) => String(Math.round(x)));
  return c;
}

/** Estimated price impact of trading `sizeUsd` against a constant-product pool with total liquidity `liquidityUsd`. */
export function estimateSlippagePct(sizeUsd: number, liquidityUsd: number | null, cap = 50): number {
  if (!liquidityUsd || liquidityUsd <= 0) return cap;
  const side = liquidityUsd / 2;
  return Math.min(cap, (sizeUsd / (side + sizeUsd)) * 100);
}

/** Position size: % of equity (or risk-based), capped by max size, cash and max slippage. 0 = do not trade. */
export function positionSize(p: StrategyParams, equity: number, cash: number, liquidityUsd: number | null): number {
  const r = p.risk;
  let target = equity * r.positionPct;
  if (r.riskPerTradePct) target = Math.min(target, (equity * (r.riskPerTradePct / 100)) / (p.exit.stopLossPct / 100));
  const maxBySlip = liquidityUsd ? ((r.maxSlippagePct / 100) * (liquidityUsd / 2)) / (1 - r.maxSlippagePct / 100) : 0;
  const size = Math.min(target, r.maxPositionUsd, cash / (1 + r.feePct / 100), maxBySlip);
  return size >= r.minPositionUsd ? Math.floor(size * 100) / 100 : 0;
}

/** Simulated fill for a buy (value in USD) or sell (quantity): price impact + fee. */
export function simulateFill(side: "BUY" | "SELL", marketPrice: number, valueOrQty: number, liquidityUsd: number | null, feePct: number) {
  if (side === "BUY") {
    const size = valueOrQty;
    const slippagePct = estimateSlippagePct(size, liquidityUsd);
    const fillPrice = marketPrice * (1 + slippagePct / 100);
    const fee = (size * feePct) / 100;
    return { slippagePct, fillPrice, quantity: size / fillPrice, valueUsd: size, feeUsd: fee, cashDelta: -(size + fee) };
  }
  const qty = valueOrQty;
  const slippagePct = estimateSlippagePct(qty * marketPrice, liquidityUsd);
  const fillPrice = marketPrice * (1 - slippagePct / 100);
  const value = qty * fillPrice;
  const fee = (value * feePct) / 100;
  return { slippagePct, fillPrice, quantity: qty, valueUsd: value, feeUsd: fee, cashDelta: value - fee };
}

/** Daily loss limit: breached when today's drawdown from start-of-day equity reaches the limit. */
export function dailyLossBreached(p: StrategyParams, s: { startOfDayEquity: number; equity: number }): { breached: boolean; lossPct: number } {
  const lossPct = s.startOfDayEquity > 0 ? ((s.startOfDayEquity - s.equity) / s.startOfDayEquity) * 100 : 0;
  return { breached: lossPct >= p.risk.maxDailyLossPct, lossPct };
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
export function evaluateExit(p: StrategyParams, pos: OpenPositionState, f: Pick<MarketFacts, "priceUsd" | "liquidityUsd" | "riskLevel" | "riskFlags" | "honeypot">, now = new Date()): ExitDecision {
  const x = p.exit;
  const price = f.priceUsd ?? pos.entryPrice;
  const pnlPct = ((price - pos.entryPrice) / pos.entryPrice) * 100;
  const fromPeak = pos.peakPrice > 0 ? ((pos.peakPrice - price) / pos.peakPrice) * 100 : 0;
  const heldH = (now.getTime() - pos.openedAt.getTime()) / 3600000;
  const liqDrop = pos.entryLiquidity && f.liquidityUsd !== null ? ((pos.entryLiquidity - f.liquidityUsd) / pos.entryLiquidity) * 100 : null;
  const checks: Check[] = [
    { label: "Unrealised P&L", rule: `take profit at +${x.takeProfitPct}%, stop at −${x.stopLossPct}%`, value: pct(pnlPct), passed: pnlPct < x.takeProfitPct && pnlPct > -x.stopLossPct },
    { label: "Drawdown from peak", rule: `trailing stop ${x.trailingStopPct}%`, value: pct(fromPeak), passed: !(fromPeak >= x.trailingStopPct && pos.peakPrice > pos.entryPrice) },
    { label: "Holding time", rule: `≤ ${x.maxHoldHours}h`, value: `${f1(heldH)}h`, passed: heldH < x.maxHoldHours },
    { label: "Liquidity vs. entry", rule: `drop < ${x.liquidityDropPct}%`, value: liqDrop === null ? "n/a" : pct(-liqDrop), passed: liqDrop === null || liqDrop < x.liquidityDropPct },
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
  profitFactor: number | null;
  maxDrawdownPct: number | null;
}

/** Summary statistics from closed positions and the equity curve. */
export function performance(start: number, cash: number, openValue: number, openCost: number, realized: number, closedPnlPcts: number[], equityCurve: number[], closedPnlUsd: number[] = []): PerformanceStats {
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
  const grossWin = closedPnlUsd.filter((x) => x > 0).reduce((s, x) => s + x, 0);
  const grossLoss = -closedPnlUsd.filter((x) => x < 0).reduce((s, x) => s + x, 0);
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
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : null,
    maxDrawdownPct: equityCurve.length ? mdd : null,
  };
}

import { describe, expect, it } from "vitest";
import { dailyLossBreached, estimateSlippagePct, evaluateEntry, evaluateExit, performance, positionSize, simulateFill, STRATEGIES, type MarketFacts } from "@/server/paper/strategies";
import { aggregateNarratives, matchNarratives, negativeTerms } from "@/server/analysis/narratives";
import { contractFacts } from "@/server/analysis/risk";

const S = (id: string) => STRATEGIES.find((s) => s.id === id)!.params;
const momentum = S("momentum");
const facts = (o: Partial<MarketFacts> = {}): MarketFacts => ({
  chainId: "solana",
  priceUsd: 0.001,
  liquidityUsd: 150_000,
  volume1h: 40_000,
  volume24h: 600_000,
  priceChange5m: 2,
  priceChange1h: 10,
  priceChange24h: 30,
  buys1h: 300,
  sells1h: 150,
  traders1h: 200,
  organicScore: 70,
  top10HolderPct: 20,
  mintRevoked: true,
  freezeRevoked: true,
  onBondingCurve: false,
  trendScore: 50,
  marketScore: 60,
  socialScore: 50,
  trendConfidence: 0.8,
  trendFlags: [],
  volumeAccel: 4,
  riskLevel: "LOW",
  honeypot: false,
  riskFlags: [],
  qualityScore: 0.9,
  qualityFlags: [],
  pairConfirmed: true,
  ageHours: 30,
  dataAgeMinutes: 2,
  ...o,
});
const failed = (id: string, f: MarketFacts) => evaluateEntry(S(id), f).filter((c) => !c.passed).map((c) => c.label);

describe("five strategies", () => {
  it("defines the five strategies with separate $10k portfolios", () => {
    expect(STRATEGIES.map((s) => s.id)).toEqual(["early-launch", "momentum", "volume-breakout", "social-hype", "risk-adjusted"]);
    for (const s of STRATEGIES) expect(s.startingBalance).toBe(10_000);
  });
  it("each strategy buys a token that meets its own profile", () => {
    expect(failed("momentum", facts())).toEqual([]);
    expect(failed("volume-breakout", facts({ ageHours: 5 }))).toEqual([]);
    expect(failed("social-hype", facts())).toEqual([]);
    expect(failed("risk-adjusted", facts({ priceChange1h: 5 }))).toEqual([]);
    expect(failed("early-launch", facts({ ageHours: 2, riskLevel: "MODERATE", liquidityUsd: 60_000 }))).toEqual([]);
  });
  it("early launch rejects old tokens, concentrated holders and active mint authority", () => {
    const young = { ageHours: 2, riskLevel: "MODERATE" as const, liquidityUsd: 60_000 };
    expect(failed("early-launch", facts({ ...young, ageHours: 10 }))).toContain("Token age");
    expect(failed("early-launch", facts({ ...young, top10HolderPct: 70 }))).toContain("Top-10 holders");
    expect(failed("early-launch", facts({ ...young, top10HolderPct: null }))).toContain("Top-10 holders");
    expect(failed("early-launch", facts({ ...young, mintRevoked: false }))).toContain("Mint / freeze authority");
  });
  it("volume breakout needs a measured baseline", () => {
    expect(failed("volume-breakout", facts({ ageHours: 5, volumeAccel: null }))).toContain("Volume vs. baseline");
    expect(failed("volume-breakout", facts({ ageHours: 5, volumeAccel: 1.5 }))).toContain("Volume vs. baseline");
  });
  it("social hype fails when social data is unknown or bot-like", () => {
    expect(failed("social-hype", facts({ socialScore: null }))).toContain("Social momentum");
    expect(failed("social-hype", facts({ trendFlags: ["Bot-like: 55% of mentions from one author"] }))).toContain("Bot-like social patterns");
  });
  it("risk-adjusted accepts only LOW risk and high data quality", () => {
    expect(failed("risk-adjusted", facts({ priceChange1h: 5, riskLevel: "MODERATE" }))).toContain("Risk label");
    expect(failed("risk-adjusted", facts({ priceChange1h: 5, qualityScore: 0.7 }))).toContain("Data quality");
  });
});

describe("knowing when not to buy: the reliability gate", () => {
  it("treats missing data as a failed rule, never as a pass", () => {
    const c = evaluateEntry(momentum, facts({ buys1h: null, sells1h: null }));
    const buy = c.find((x) => x.label.startsWith("Buy share"))!;
    expect(buy.passed).toBe(false);
    expect(buy.value).toBe("n/a");
  });
  it("skips stale, unchecked, unconfirmed, honeypot, bonding-curve and high-risk tokens", () => {
    expect(failed("momentum", facts({ dataAgeMinutes: 60 }))).toContain("Data freshness");
    expect(failed("momentum", facts({ qualityScore: null }))).toContain("Data quality");
    expect(failed("momentum", facts({ qualityScore: 0.3 }))).toContain("Data quality");
    expect(failed("momentum", facts({ pairConfirmed: false }))).toContain("Trading pair confirmed");
    expect(failed("momentum", facts({ honeypot: true }))).toContain("Not a reported honeypot");
    expect(failed("momentum", facts({ onBondingCurve: true }))).toContain("Launch stage");
    expect(failed("momentum", facts({ riskLevel: "HIGH" }))).toContain("Risk label");
    expect(failed("momentum", facts({ riskLevel: null }))).toContain("Risk label");
  });
  it("does not chase spikes or vertical candles", () => {
    expect(failed("momentum", facts({ priceChange1h: 300 }))).toContain("1h change");
    expect(failed("momentum", facts({ priceChange5m: 40 }))).toContain("5m change");
    expect(failed("momentum", facts({ priceChange5m: null }))).toContain("5m change");
  });
});

describe("paper sizing, fees and slippage", () => {
  it("estimates constant-product price impact", () => {
    expect(estimateSlippagePct(1000, 100_000)).toBeCloseTo((1000 / 51_000) * 100, 5);
    expect(estimateSlippagePct(1000, null)).toBe(50);
  });
  it("caps size by max position, cash and the slippage limit", () => {
    expect(positionSize(momentum, 100_000, 100_000, 10_000_000)).toBe(momentum.risk.maxPositionUsd);
    const size = positionSize(momentum, 10_000, 10_000, 20_000);
    expect(estimateSlippagePct(size, 20_000)).toBeLessThanOrEqual(momentum.risk.maxSlippagePct + 1e-9);
    expect(positionSize(momentum, 10_000, 10, 1_000_000)).toBe(0);
  });
  it("risk-adjusted sizes so a stop-loss costs about 1% of equity", () => {
    const ra = S("risk-adjusted");
    const size = positionSize(ra, 10_000, 10_000, 10_000_000);
    expect(size * (ra.exit.stopLossPct / 100)).toBeCloseTo(100, 0);
  });
  it("simulates buy and sell fills with slippage and fees", () => {
    const buy = simulateFill("BUY", 1, 500, 100_000, 0.5);
    expect(buy.fillPrice).toBeGreaterThan(1);
    expect(buy.feeUsd).toBeCloseTo(2.5);
    expect(buy.cashDelta).toBeCloseTo(-502.5);
    expect(buy.quantity).toBeCloseTo(500 / buy.fillPrice);
    const sell = simulateFill("SELL", 1, buy.quantity, 100_000, 0.5);
    expect(sell.fillPrice).toBeLessThan(1);
    expect(sell.cashDelta).toBeLessThan(500); // a round trip at an unchanged price loses fees + slippage
    expect(sell.cashDelta).toBeCloseTo(sell.valueUsd - sell.feeUsd);
  });
  it("halts entries after the daily loss limit", () => {
    expect(dailyLossBreached(momentum, { startOfDayEquity: 10_000, equity: 9_300 }).breached).toBe(true);
    expect(dailyLossBreached(momentum, { startOfDayEquity: 10_000, equity: 9_700 }).breached).toBe(false);
  });
});

describe("paper exit rules", () => {
  const p = S("early-launch");
  const pos = { entryPrice: 1, peakPrice: 1, openedAt: new Date("2026-12-12T00:00:00Z"), entryLiquidity: 60_000 };
  const at = new Date("2026-12-12T02:00:00Z");
  it("stops out, takes profit and trails from the peak", () => {
    expect(evaluateExit(p, pos, facts({ priceUsd: 0.75, liquidityUsd: 60_000 }), at).reason).toMatch(/Stop loss/);
    expect(evaluateExit(p, pos, facts({ priceUsd: 1.6, liquidityUsd: 60_000 }), at).reason).toMatch(/Take profit/);
    expect(evaluateExit(p, { ...pos, peakPrice: 1.4 }, facts({ priceUsd: 1.0, liquidityUsd: 60_000 }), at).reason).toMatch(/Trailing stop/);
    expect(evaluateExit(p, pos, facts({ priceUsd: 1.05, liquidityUsd: 60_000 }), at).exit).toBe(false);
  });
  it("writes off honeypots as unsellable and exits on liquidity pulls", () => {
    const hp = evaluateExit(p, pos, facts({ priceUsd: 1.1, honeypot: true }), at);
    expect(hp.exit && hp.unsellable).toBe(true);
    expect(evaluateExit(p, pos, facts({ priceUsd: 1.0, liquidityUsd: 30_000 }), at).reason).toMatch(/Liquidity fell/);
  });
  it("exits after the maximum holding time", () => {
    expect(evaluateExit(p, pos, facts({ priceUsd: 1.0, liquidityUsd: 60_000 }), new Date("2026-12-13T01:00:00Z")).reason).toMatch(/Maximum holding/);
  });
});

describe("paper performance", () => {
  it("computes return, win rate, drawdown and profit factor", () => {
    const p = performance(10_000, 9_000, 1_500, 1_000, 200, [10, -5, 20], [10_000, 11_000, 9_900, 10_500], [100, -50, 150]);
    expect(p.equity).toBe(10_500);
    expect(p.returnPct).toBeCloseTo(5);
    expect(p.winRate).toBeCloseTo(66.67, 1);
    expect(p.maxDrawdownPct).toBeCloseTo(10, 5);
    expect(p.unrealizedPnl).toBe(500);
    expect(p.profitFactor).toBeCloseTo(5);
  });
});

describe("narratives", () => {
  it("matches whole words and camelCase token names", () => {
    expect(matchNarratives("CatWifHat")).toEqual(expect.arrayContaining(["cats", "dogs"]));
    expect(matchNarratives("Trump AI agent")).toEqual(expect.arrayContaining(["politics", "ai"]));
    expect(matchNarratives("certificate")).not.toContain("cats");
  });
  it("compares the last 24h with the previous 24h", () => {
    const now = new Date("2026-12-12T12:00:00Z");
    const rows = aggregateNarratives(
      [
        { id: "a", text: "Doge Moon", at: new Date(now.getTime() - 3600000), kind: "tokens" },
        { id: "b", text: "new dog coin", at: new Date(now.getTime() - 7200000), kind: "posts" },
        { id: "c", text: "dog", at: new Date(now.getTime() - 30 * 3600000), kind: "news" },
      ],
      now,
    );
    const dogs = rows.find((r) => r.key === "dogs")!;
    expect(dogs.total).toBe(2);
    expect(dogs.previousTotal).toBe(1);
    expect(dogs.growthPct).toBe(100);
  });
  it("finds scam and exploit terms", () => {
    expect(negativeTerms("Protocol exploited, funds drained in rug pull")).toEqual(expect.arrayContaining(["exploited", "drained", "rug pull"]));
    expect(negativeTerms("Drug policy update")).toEqual([]);
  });
});

describe("contract facts", () => {
  it("lets any negative report win and keeps unknowns as null", () => {
    const c = contractFacts(
      [
        { provider: "a", fetchedAt: "", mintAuthority: false, isOpenSource: true },
        { provider: "b", fetchedAt: "", mintAuthority: true },
      ],
      [{ code: "X", severity: "high", title: "Mint authority not revoked", detail: "", source: "b" }],
    );
    expect(c.mintRevoked).toBe(false);
    expect(c.contractVerified).toBe(true);
    expect(c.freezeRevoked).toBeNull();
    expect(c.honeypot).toBeNull();
    expect(c.riskFlags).toEqual(["Mint authority not revoked"]);
  });
});

import { describe, expect, it } from "vitest";
import { estimateSlippagePct, evaluateEntry, evaluateExit, performance, positionSize, STRATEGIES, type MarketFacts } from "@/server/paper/strategies";
import { aggregateNarratives, matchNarratives, negativeTerms } from "@/server/analysis/narratives";
import { contractFacts } from "@/server/analysis/risk";

const early = STRATEGIES.find((s) => s.id === "early-momentum")!.params;
const facts = (o: Partial<MarketFacts> = {}): MarketFacts => ({
  priceUsd: 0.001,
  liquidityUsd: 60_000,
  volume1h: 30_000,
  volume24h: 120_000,
  priceChange1h: 20,
  priceChange24h: 60,
  buys1h: 300,
  sells1h: 150,
  trendScore: 40,
  riskLevel: "MODERATE",
  honeypot: false,
  riskFlags: [],
  ageHours: 6,
  dataAgeMinutes: 2,
  ...o,
});

describe("paper strategy entry rules", () => {
  it("passes when every rule is met", () => {
    expect(evaluateEntry(early, facts()).every((c) => c.passed)).toBe(true);
  });
  it("treats missing data as a failed rule, never as a pass", () => {
    const c = evaluateEntry(early, facts({ buys1h: null, sells1h: null }));
    const buy = c.find((x) => x.label.startsWith("Buy share"))!;
    expect(buy.passed).toBe(false);
    expect(buy.value).toBe("n/a");
  });
  it("rejects stale data, honeypots, high risk and chased spikes", () => {
    expect(evaluateEntry(early, facts({ dataAgeMinutes: 60 })).some((c) => !c.passed)).toBe(true);
    expect(evaluateEntry(early, facts({ honeypot: true })).find((c) => c.label.includes("honeypot"))!.passed).toBe(false);
    expect(evaluateEntry(early, facts({ riskLevel: "HIGH" })).find((c) => c.label === "Risk label")!.passed).toBe(false);
    expect(evaluateEntry(early, facts({ priceChange1h: 300 })).some((c) => c.label === "1h change" && !c.passed)).toBe(true);
  });
});

describe("paper sizing and slippage", () => {
  it("estimates constant-product price impact", () => {
    expect(estimateSlippagePct(1000, 100_000)).toBeCloseTo((1000 / 51_000) * 100, 5);
    expect(estimateSlippagePct(1000, null)).toBe(50);
  });
  it("caps size so estimated slippage stays within the strategy limit", () => {
    const size = positionSize(early, 10_000, 10_000, 20_000);
    expect(estimateSlippagePct(size, 20_000)).toBeLessThanOrEqual(early.sizing.maxSlippagePct + 1e-9);
    expect(positionSize(early, 10_000, 10, 1_000_000)).toBe(0); // not enough cash for the minimum
  });
});

describe("paper exit rules", () => {
  const pos = { entryPrice: 1, peakPrice: 1, openedAt: new Date("2026-12-12T00:00:00Z"), entryLiquidity: 60_000 };
  const at = new Date("2026-12-12T02:00:00Z");
  it("stops out, takes profit and trails from the peak", () => {
    expect(evaluateExit(early, pos, facts({ priceUsd: 0.75 }), at).reason).toMatch(/Stop loss/);
    expect(evaluateExit(early, pos, facts({ priceUsd: 1.6 }), at).reason).toMatch(/Take profit/);
    expect(evaluateExit(early, { ...pos, peakPrice: 1.4 }, facts({ priceUsd: 1.0 }), at).reason).toMatch(/Trailing stop/);
    expect(evaluateExit(early, pos, facts({ priceUsd: 1.05 }), at).exit).toBe(false);
  });
  it("writes off honeypots as unsellable and exits on liquidity pulls", () => {
    const hp = evaluateExit(early, pos, facts({ priceUsd: 1.1, honeypot: true }), at);
    expect(hp.exit && hp.unsellable).toBe(true);
    expect(evaluateExit(early, pos, facts({ priceUsd: 1.0, liquidityUsd: 30_000 }), at).reason).toMatch(/Liquidity fell/);
  });
  it("exits after the maximum holding time", () => {
    expect(evaluateExit(early, pos, facts({ priceUsd: 1.0 }), new Date("2026-12-13T01:00:00Z")).reason).toMatch(/Maximum holding/);
  });
});

describe("paper performance", () => {
  it("computes return, win rate and drawdown", () => {
    const p = performance(10_000, 9_000, 1_500, 1_000, 200, [10, -5, 20], [10_000, 11_000, 9_900, 10_500]);
    expect(p.equity).toBe(10_500);
    expect(p.returnPct).toBeCloseTo(5);
    expect(p.winRate).toBeCloseTo(66.67, 1);
    expect(p.maxDrawdownPct).toBeCloseTo(10, 5);
    expect(p.unrealizedPnl).toBe(500);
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

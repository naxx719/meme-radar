import { describe, expect, it } from "vitest";
import { computeTrendScore, type TrendInput } from "@/server/analysis/trend";

const quiet: TrendInput = {
  mentions1h: 1, mentions24h: 24, uniqueAuthors1h: 1, uniqueAuthors24h: 20, uniqueSources24h: 1, totalMentions24hIncludingSpam: 25,
  volume1h: 2000, volume24h: 48000, liquidityUsd: 150000, liquidityChangePct6h: 0, holderGrowthPct24h: 1, priceChange1h: 0.5,
};

describe("trend score", () => {
  it("is low for steady activity", () => {
    expect(computeTrendScore(quiet).score).toBeLessThan(10);
  });

  it("rises with accelerating, diverse, multi-author attention", () => {
    const r = computeTrendScore({ ...quiet, mentions1h: 30, mentions24h: 60, uniqueAuthors1h: 22, uniqueAuthors24h: 40, uniqueSources24h: 4, totalMentions24hIncludingSpam: 66, volume1h: 60000, volume24h: 120000, liquidityChangePct6h: 40, holderGrowthPct24h: 25 });
    expect(r.score).toBeGreaterThan(60);
    expect(r.coverage).toBe(1);
  });

  it("caps the influence of price: a pure price pump without attention scores low", () => {
    const r = computeTrendScore({ ...quiet, priceChange1h: 400 });
    const price = r.components.find((c) => c.key === "priceMove")!;
    expect(price.points).toBe(10);
    expect(r.score).toBeLessThan(20);
  });

  it("dampens social components when most mentions are spam/duplicates", () => {
    const genuine = computeTrendScore({ ...quiet, mentions1h: 30, mentions24h: 60, uniqueAuthors1h: 20, uniqueAuthors24h: 40, totalMentions24hIncludingSpam: 62 });
    const spammy = computeTrendScore({ ...quiet, mentions1h: 30, mentions24h: 60, uniqueAuthors1h: 20, uniqueAuthors24h: 40, totalMentions24hIncludingSpam: 400 });
    expect(spammy.score).toBeLessThan(genuine.score);
    expect(spammy.flags.join(" ")).toMatch(/spam/);
  });

  it("scores missing data as zero and reports lower coverage (never imputes)", () => {
    const r = computeTrendScore({ ...quiet, mentions1h: null, mentions24h: null, uniqueAuthors1h: null, uniqueAuthors24h: null, uniqueSources24h: null, totalMentions24hIncludingSpam: null });
    expect(r.coverage).toBe(0.5);
    expect(r.components.filter((c) => !c.hasData).every((c) => c.points === 0)).toBe(true);
    expect(r.flags.join(" ")).toMatch(/No social data/);
  });

  it("halves the score for very thin liquidity", () => {
    const hot = { ...quiet, mentions1h: 30, mentions24h: 60, uniqueAuthors1h: 20, uniqueAuthors24h: 40, uniqueSources24h: 3, totalMentions24hIncludingSpam: 62 };
    const thin = computeTrendScore({ ...hot, liquidityUsd: 3000 });
    const normal = computeTrendScore(hot);
    expect(thin.score).toBeCloseTo(normal.score / 2, 0);
  });

  it("reduces volume credit for wash-trading-like volume/liquidity ratios", () => {
    const r = computeTrendScore({ ...quiet, volume1h: 500000, volume24h: 2000000, liquidityUsd: 20000 });
    expect(r.flags.join(" ")).toMatch(/wash trading/);
  });

  it("keeps the score within 0–100 and breakdown sums to the score (before liquidity penalty)", () => {
    const r = computeTrendScore({ ...quiet, mentions1h: 999, mentions24h: 1000, uniqueAuthors1h: 999, uniqueAuthors24h: 1000, uniqueSources24h: 9, totalMentions24hIncludingSpam: 1000, volume1h: 1e7, volume24h: 1.1e7, liquidityUsd: 5e6, liquidityChangePct6h: 500, holderGrowthPct24h: 500, priceChange1h: 999 });
    expect(r.score).toBeLessThanOrEqual(100);
    const sum = r.components.reduce((s, c) => s + c.points, 0);
    expect(Math.abs(sum - r.score)).toBeLessThan(0.6);
  });
});

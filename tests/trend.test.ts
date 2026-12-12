import { describe, expect, it } from "vitest";
import { computeTrendScore, volumeBaseline, type TrendInput } from "@/server/analysis/trend";

const quiet: TrendInput = {
  ageHours: 48,
  liquidityUsd: 80000,
  volume1h: 3000,
  volume6h: 18000,
  volume24h: 72000,
  ownBaseline: { hourly: 3000, samples: 20, spanHours: 22 },
  buys1h: 40,
  sells1h: 40,
  traders1h: 60,
  organicScore: 70,
  priceChange1h: 0,
  liquidityChangePct6h: 0,
  holderGrowthPct24h: 0,
  qualityScore: 1,
  suspiciousVolume: false,
  socialAvailable: true,
  socialSourcesActive: ["reddit"],
  mentions1h: 0,
  mentions24h: 2,
  uniqueAuthors1h: 0,
  uniqueAuthors24h: 2,
  uniqueSources24h: 1,
  totalMentions24hIncludingSpam: 2,
  topAuthorShare24h: null,
  burstShare1h: null,
  newAccountShare24h: null,
};

const hot: TrendInput = {
  ...quiet,
  volume1h: 60000,
  buys1h: 300,
  sells1h: 150,
  traders1h: 280,
  priceChange1h: 30,
  liquidityChangePct6h: 50,
  holderGrowthPct24h: 30,
  mentions1h: 25,
  mentions24h: 40,
  uniqueAuthors1h: 18,
  uniqueAuthors24h: 30,
  uniqueSources24h: 3,
  totalMentions24hIncludingSpam: 44,
};

describe("trend score v2", () => {
  it("scores a quiet token low", () => {
    expect(computeTrendScore(quiet).score).toBeLessThan(15);
  });

  it("scores genuine market + social acceleration high, with separate market and social scores", () => {
    const r = computeTrendScore(hot);
    expect(r.marketScore).toBeGreaterThan(55);
    expect(r.socialScore).toBeGreaterThan(55);
    expect(r.score).toBeGreaterThan(50);
    expect(r.confidence).toBeGreaterThan(0.8);
  });

  it("does not explode when historical volume is near zero (baseline floor)", () => {
    const r = computeTrendScore({ ...quiet, volume1h: 3000, ownBaseline: { hourly: 1, samples: 20, spanHours: 22 } });
    const accel = r.components.find((c) => c.key === "volumeAccel")!;
    // $3k vs the $500/h floor is ×6 at most, and $3k earns only partial credit (full at $20k)
    expect(accel.points).toBeLessThan(6);
  });

  it("does not score acceleration for a brand-new token without a baseline", () => {
    const r = computeTrendScore({ ...hot, ageHours: 2, ownBaseline: null });
    const accel = r.components.find((c) => c.key === "volumeAccel")!;
    expect(accel.hasData).toBe(false);
    expect(accel.points).toBe(0);
    expect(r.baseline).toBe("none");
    expect(r.confidence).toBeLessThan(computeTrendScore(hot).confidence);
  });

  it("uses provider windows only when the token is old enough", () => {
    expect(volumeBaseline({ ownBaseline: null, ageHours: 3, volume1h: 1000, volume6h: 2000, volume24h: 2000 })).toBeNull();
    expect(volumeBaseline({ ownBaseline: null, ageHours: 8, volume1h: 1000, volume6h: 6000, volume24h: 6000 })?.kind).toBe("provider-window");
    expect(volumeBaseline({ ownBaseline: { hourly: 900, samples: 3, spanHours: 2 }, ageHours: 30, volume1h: 1000, volume6h: 6000, volume24h: 24000 })?.detail).toContain("23h");
  });

  it("caps market score below minimum liquidity / volume", () => {
    const r = computeTrendScore({ ...hot, liquidityUsd: 4000 });
    expect(r.marketScore).toBeLessThanOrEqual(15);
    expect(r.flags.join(" ")).toMatch(/minimum activity/);
  });

  it("dampens suspicious volume", () => {
    const normal = computeTrendScore(hot);
    const wash = computeTrendScore({ ...hot, volume24h: 80000 * 60 });
    expect(wash.marketScore).toBeLessThan(normal.marketScore * 0.5);
    expect(computeTrendScore({ ...hot, organicScore: 10 }).marketScore).toBeLessThan(normal.marketScore * 0.5);
  });

  it("treats missing social data as unknown, not zero activity, and caps the score", () => {
    const r = computeTrendScore({ ...hot, socialAvailable: false, mentions1h: null, mentions24h: null });
    expect(r.socialScore).toBeNull();
    expect(r.components.filter((c) => c.group === "social").every((c) => !c.hasData)).toBe(true);
    expect(r.score).toBeLessThanOrEqual(80);
    expect(r.flags.join(" ")).toMatch(/unknown/i);
  });

  it("dampens bot-like mention patterns", () => {
    const base = computeTrendScore(hot);
    expect(computeTrendScore({ ...hot, topAuthorShare24h: 0.7 }).socialScore!).toBeLessThan(base.socialScore! * 0.6);
    expect(computeTrendScore({ ...hot, burstShare1h: 0.9 }).socialScore!).toBeLessThan(base.socialScore!);
    expect(computeTrendScore({ ...hot, newAccountShare24h: 0.8 }).socialScore!).toBeLessThan(base.socialScore!);
    expect(computeTrendScore({ ...hot, totalMentions24hIncludingSpam: 400 }).socialScore!).toBeLessThan(base.socialScore! * 0.3);
  });

  it("caps unreliable data at 20", () => {
    expect(computeTrendScore({ ...hot, qualityScore: 0.3 }).score).toBeLessThanOrEqual(20);
  });

  it("never exceeds 100 and price alone cannot carry the score", () => {
    const r = computeTrendScore({ ...quiet, priceChange1h: 900 });
    expect(r.score - computeTrendScore(quiet).score).toBeLessThanOrEqual(10);
    expect(r.score).toBeLessThanOrEqual(20);
    const max = computeTrendScore({ ...hot, volume1h: 1e8, mentions1h: 9999, mentions24h: 10000, uniqueAuthors1h: 9999, uniqueAuthors24h: 10000, uniqueSources24h: 9, totalMentions24hIncludingSpam: 10000, liquidityUsd: 5e7, volume24h: 2e8 });
    expect(max.score).toBeLessThanOrEqual(100);
  });
});

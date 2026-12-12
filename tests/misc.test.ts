import { describe, expect, it } from "vitest";
import { approachingMilestone, crossedMilestones, nextMilestone } from "@/server/analysis/milestones";
import { categorizeNews, findDuplicateStory, misleadingFlags, titleSimilarity } from "@/server/analysis/news";
import { checkImpersonation } from "@/server/analysis/impersonation";
import { computePnl, sumPortfolio } from "@/lib/pnl";
import { normalizeAddress } from "@/lib/address";
import { fmtPrice, fmtUsd, fmtPct } from "@/lib/format";

describe("milestones", () => {
  it("finds the next milestone and approach distance", () => {
    expect(nextMilestone(900_000)).toEqual({ milestone: 1_000_000, pctToGo: expect.closeTo(11.11, 1) });
    expect(approachingMilestone(900_000, 15)?.milestone).toBe(1_000_000);
    expect(approachingMilestone(600_000, 15)).toBeNull();
  });
  it("detects upward crossings only", () => {
    expect(crossedMilestones(900_000, 5_200_000)).toEqual([1_000_000, 5_000_000]);
    expect(crossedMilestones(5_200_000, 900_000)).toEqual([]);
    expect(crossedMilestones(null, 1_000_000)).toEqual([]);
  });
});

describe("news", () => {
  it("categorises headlines", () => {
    expect(categorizeNews("Protocol drained in $4M exploit")).toBe("SECURITY_INCIDENT");
    expect(categorizeNews("Binance will list BONK perpetuals")).toBe("EXCHANGE_LISTING");
    expect(categorizeNews("SEC delays decision on memecoin ETF")).toBe("REGULATORY");
    expect(categorizeNews("Project X announces migration to Solana")).toBe("TOKEN_MIGRATION");
    expect(categorizeNews("Pump.fun launches new creator rewards")).toBe("NEW_LAUNCH");
    expect(categorizeNews("Memecoins rally as risk appetite returns")).toBe("MARKET_TRENDS");
  });
  it("detects duplicate stories across outlets", () => {
    expect(titleSimilarity("Binance lists PEPE perpetual futures", "Binance Lists PEPE Perpetual Futures Contracts")).toBeGreaterThan(0.6);
    expect(findDuplicateStory("Binance lists PEPE perpetual futures contracts", [{ id: "1", title: "Binance Lists PEPE Perpetual Futures" }])).toBe("1");
    expect(findDuplicateStory("Solana fees hit record low", [{ id: "1", title: "Binance Lists PEPE Perpetual Futures" }])).toBeNull();
  });
  it("flags potentially misleading items", () => {
    expect(misleadingFlags("This memecoin will explode: next 100x?", "", "Some Blog")).toEqual(expect.arrayContaining(["Speculative price prediction"]));
    expect(misleadingFlags("Token X announces presale", "Sponsored content", "GlobeNewswire")).toContain("Sponsored or press-release content");
    expect(misleadingFlags("Reportedly, exchange to list FOO", "", "Outlet")).toContain("Unconfirmed / rumour-based report");
    expect(misleadingFlags("Solana validators approve upgrade", "", "CoinDesk")).toEqual([]);
  });
});

describe("impersonation", () => {
  it("flags same-chain ticker copies but not the canonical token", () => {
    expect(checkImpersonation({ chainId: "ethereum", address: "0x6982508145454ce325ddbe47a25d4ec3d2311933", symbol: "PEPE", name: "Pepe" })).toEqual([]);
    expect(checkImpersonation({ chainId: "ethereum", address: "0x1111111111111111111111111111111111111111", symbol: "PEPE", name: "Pepe" })[0].severity).toBe("high");
    expect(checkImpersonation({ chainId: "base", address: "0x1111111111111111111111111111111111111111", symbol: "PEPE", name: "Pepe" })[0].severity).toBe("medium");
    expect(checkImpersonation({ chainId: "solana", address: "x", symbol: "USDC", name: "USD Coin" })[0].severity).toBe("high");
  });
});

describe("hypothetical P&L", () => {
  it("computes per-position and portfolio P&L", () => {
    const a = computePnl({ buyPrice: 0.001, amount: 1_000_000, currentPrice: 0.0015 });
    expect(a).toMatchObject({ costBasis: 1000, currentValue: 1500, pnlUsd: 500, pnlPct: 50 });
    const b = computePnl({ buyPrice: 2, amount: 100, currentPrice: 1 });
    expect(sumPortfolio([a, b])).toMatchObject({ costBasis: 1200, currentValue: 1600, pnlUsd: 400 });
  });
  it("returns nulls when inputs are missing instead of inventing values", () => {
    expect(computePnl({ buyPrice: null, amount: 5, currentPrice: 1 }).pnlPct).toBeNull();
    expect(computePnl({ buyPrice: 1, amount: null, currentPrice: 2 })).toMatchObject({ pnlPct: 100, pnlUsd: null });
  });
});

describe("addresses & formatting", () => {
  it("validates and normalises addresses per chain", () => {
    expect(normalizeAddress("ethereum", "0x6982508145454Ce325dDbE47a25d4ec3d2311933")).toBe("0x6982508145454ce325ddbe47a25d4ec3d2311933");
    expect(normalizeAddress("ethereum", "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263")).toBeNull();
    expect(normalizeAddress("solana", "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263")).toBe("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263");
    expect(normalizeAddress("solana", "0OIl000000000000000000000000000000")).toBeNull();
  });
  it("formats tiny prices and missing values", () => {
    expect(fmtPrice(0.00000001234)).toBe("$0.0₇1234");
    expect(fmtPrice(null)).toBe("—");
    expect(fmtUsd(1_234_567)).toBe("$1.23M");
    expect(fmtPct(12.345)).toBe("+12.3%");
  });
});

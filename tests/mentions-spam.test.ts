import { describe, expect, it } from "vitest";
import { extractAddresses, extractCashtags, extractMentions, resolveMentions, type TokenRef } from "@/server/analysis/mentions";
import { contentHash, findNearDuplicate, spamScore, SPAM_THRESHOLD } from "@/server/analysis/spam";
import { lexiconSentiment } from "@/server/analysis/sentiment";

describe("mention extraction", () => {
  it("extracts cashtags but ignores majors, stablecoins and money amounts", () => {
    expect(extractCashtags("Loading $BONK and $wif, not $SOL or $USDC. Made $500 and $10K today, $1M soon")).toEqual(["BONK", "WIF"]);
  });

  it("does not treat words with $ inside as cashtags", () => {
    expect(extractCashtags("price is US$5 and email a$b")).toEqual([]);
  });

  it("extracts EVM (lower-cased) and Solana addresses", () => {
    const r = extractAddresses("CA: 0x6982508145454Ce325dDbE47a25d4ec3d2311933 and https://pump.fun/coin/7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr");
    expect(r.evm).toEqual(["0x6982508145454ce325ddbe47a25d4ec3d2311933"]);
    expect(r.solana).toEqual(["7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr"]);
  });

  it("resolves addresses with full confidence and ambiguous cashtags with split confidence", () => {
    const a: TokenRef = { id: "a", symbol: "CAT", address: "0x1111111111111111111111111111111111111111", chainId: "base" };
    const b: TokenRef = { id: "b", symbol: "CAT", address: "So1anaCat1111111111111111111111111111111111", chainId: "solana" };
    const byAddress = new Map([[a.address, a]]);
    const bySymbol = new Map([["CAT", [a, b]], ["DOG", []]]);
    const res = resolveMentions(extractMentions("$CAT to the moon, also $NEWTHING"), byAddress, bySymbol);
    expect(res).toContainEqual({ tokenId: "a", symbol: "CAT", matchType: "CASHTAG", confidence: 0.5 });
    expect(res).toContainEqual({ tokenId: null, symbol: "NEWTHING", matchType: "UNRESOLVED", confidence: 0 });
    const res2 = resolveMentions(extractMentions(`$CAT ${a.address}`), byAddress, bySymbol);
    expect(res2).toEqual([{ tokenId: "a", symbol: "CAT", matchType: "ADDRESS", confidence: 1 }]);
  });
});

describe("spam & duplicate detection", () => {
  it("hashes normalised text so trivial variations collide", () => {
    expect(contentHash("🚀 $PEPE to the MOON!!! https://t.co/abc")).toBe(contentHash("$pepe to the moon https://t.co/xyz"));
  });

  it("finds near-duplicate copy-paste campaigns", () => {
    const recent = [{ id: "p1", text: "Huge news everyone, $FROG just launched on Base with locked liquidity and renounced contract, get in early" }];
    expect(findNearDuplicate("Huge news everyone! $FROG just launched on Base with locked liquidity and renounced contract, get in early!!", recent)).toBe("p1");
    expect(findNearDuplicate("I looked at $FROG holders today; distribution seems concentrated in a few wallets", recent)).toBeNull();
  });

  it("scores obvious shill spam above the threshold and normal posts below", () => {
    const spam = spamScore({ text: "FREE AIRDROP 🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀 claim now! 100x guaranteed $A $B $C $D $E $F", cashtagCount: 6, authorFollowers: 2, authorCreatedAt: new Date(Date.now() - 2 * 86400000), isDuplicate: false });
    expect(spam.score).toBeGreaterThanOrEqual(SPAM_THRESHOLD);
    expect(spam.reasons.length).toBeGreaterThan(2);
    const normal = spamScore({ text: "Interesting volume on $WIF today, liquidity looks deeper than last week.", cashtagCount: 1, authorFollowers: 1500, authorCreatedAt: new Date(Date.now() - 900 * 86400000), isDuplicate: false });
    expect(normal.score).toBeLessThan(SPAM_THRESHOLD);
  });

  it("excludes duplicates from genuine counts via the threshold", () => {
    expect(spamScore({ text: "same text", cashtagCount: 1, isDuplicate: true }).score).toBeGreaterThanOrEqual(SPAM_THRESHOLD);
  });

  it("penalises authors flooding many token posts per hour", () => {
    expect(spamScore({ text: "check $X", cashtagCount: 1, authorPostsLastHour: 12, isDuplicate: false }).reasons.join()).toMatch(/posted 12/);
  });
});

describe("lexicon sentiment", () => {
  it("labels crypto slang", () => {
    expect(lexiconSentiment("this is a rug, total scam, devs dumped").label).toBe("negative");
    expect(lexiconSentiment("bullish, strong community, lfg 🚀").label).toBe("positive");
    expect(lexiconSentiment("contract deployed at block 123").label).toBe("neutral");
  });
  it("handles simple negation", () => {
    expect(lexiconSentiment("not bullish at all").score).toBeLessThan(0);
  });
});

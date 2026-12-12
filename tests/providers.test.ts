import { describe, expect, it } from "vitest";
import { aggregateDsPairs, normalizeDsPair, normalizeDsProfile, type DsPair } from "@/server/providers/dexscreener";
import { normalizeGtPools, normalizeGtTokenInfo } from "@/server/providers/geckoterminal";
import { normalizeGoPlusEvm, normalizeGoPlusSolana, normalizeHoneypotIs, normalizeRugcheck } from "@/server/providers/security";
import { normalizeReddit, normalizeX, normalizeTelegram } from "@/server/providers/social";
import { parseFeed } from "@/server/providers/news";
import { normalizeCgMarkets } from "@/server/providers/coingecko";
import dsPairs from "./fixtures/dexscreener-pairs.json";
import gtPools from "./fixtures/geckoterminal-new-pools.json";
import goplusEvm from "./fixtures/goplus-evm.json";

describe("DexScreener normalisation", () => {
  it("normalises a pair (EVM address lower-cased, numbers parsed, socials mapped)", () => {
    const s = normalizeDsPair(dsPairs[0] as DsPair)!;
    expect(s.chainId).toBe("base");
    expect(s.address).toBe("0xabcdefabcdefabcdefabcdefabcdefabcdefabcd");
    expect(s.priceUsd).toBeCloseTo(0.00001234);
    expect(s.liquidityUsd).toBe(85000);
    expect(s.socials).toContainEqual({ type: "twitter", url: "https://x.com/frogbase" });
    expect(s.pairCreatedAt?.toISOString()).toBe("2026-12-12T08:00:00.000Z");
  });

  it("rejects unsupported chains and invalid addresses", () => {
    expect(normalizeDsPair({ ...(dsPairs[0] as DsPair), chainId: "sui" })).toBeNull();
    expect(normalizeDsPair({ ...(dsPairs[0] as DsPair), baseToken: { address: "0x123", name: "x", symbol: "x" } })).toBeNull();
  });

  it("aggregates multiple pools: sums volume/liquidity, keeps earliest launch, main pair = most liquid", () => {
    const agg = aggregateDsPairs(dsPairs as DsPair[]);
    const e = agg.get("base:0xabcdefabcdefabcdefabcdefabcdefabcdefabcd")!;
    expect(e.pairs).toHaveLength(2);
    expect(e.snapshot.liquidityUsd).toBe(85000 + 15000);
    expect(e.snapshot.volume24h).toBe(250000 + 30000);
    expect(e.snapshot.pairAddress).toBe("0xpool1");
    expect(e.snapshot.pairCreatedAt?.toISOString()).toBe("2026-12-12T07:00:00.000Z");
  });

  it("normalises token profiles into discovery candidates", () => {
    const c = normalizeDsProfile({ chainId: "solana", tokenAddress: "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr", icon: "https://x/i.png", links: [{ type: "twitter", url: "https://x.com/a" }, { label: "Website", url: "https://a.io" }] }, "dexscreener-profiles")!;
    expect(c.socials).toEqual([{ type: "twitter", url: "https://x.com/a" }]);
    expect(c.websites).toEqual([{ label: "Website", url: "https://a.io" }]);
  });
});

describe("GeckoTerminal normalisation", () => {
  it("maps new pools to base-token snapshots using included tokens", () => {
    const snaps = normalizeGtPools(gtPools as unknown as Parameters<typeof normalizeGtPools>[0], "geckoterminal");
    expect(snaps).toHaveLength(1);
    const s = snaps[0];
    expect(s.chainId).toBe("solana");
    expect(s.symbol).toBe("MOONCAT");
    expect(s.quoteSymbol).toBe("SOL");
    expect(s.liquidityUsd).toBe(12345.67);
    expect(s.buys1h).toBe(40);
    expect(s.marketCap).toBeUndefined(); // null in source → unknown, not 0
    expect(s.fdv).toBe(98000);
  });

  it("parses holder info when present and tolerates absence", () => {
    const info = normalizeGtTokenInfo({ data: { attributes: { holders: { count: 1234, distribution_percentage: { top_10: "45.5", rest: "54.5" } }, gt_score: 61.2, mint_authority: "no", freeze_authority: "no" } } });
    expect(info?.holders).toBe(1234);
    expect(info?.top10Pct).toBe(45.5);
    expect(info?.mintAuthority).toBe(false);
    expect(normalizeGtTokenInfo({ data: { attributes: {} } })?.holders).toBeUndefined();
  });
});

describe("Security normalisation", () => {
  it("GoPlus EVM: percentages, flags, and holder concentration excluding LP and burn", () => {
    const s = normalizeGoPlusEvm(goplusEvm, "2026-12-12T00:00:00Z");
    expect(s.sellTax).toBeCloseTo(12);
    expect(s.isOpenSource).toBe(true);
    expect(s.isMintable).toBe(true);
    expect(s.ownerRenounced).toBe(false);
    expect(s.holderCount).toBe(2150);
    // holders: LP pair (excluded), dead address (excluded), 0.2 and 0.05 → 25%
    expect(s.top10Pct).toBeCloseTo(25);
    expect(s.topHolderPct).toBeCloseTo(20);
    expect(s.lpLockedPct).toBeCloseTo(90);
  });

  it("GoPlus Solana: authorities", () => {
    const s = normalizeGoPlusSolana({ mintable: { status: "1" }, freezable: { status: "0" }, holders: [{ percent: "0.3" }, { percent: "0.1" }] }, "t");
    expect(s.mintAuthority).toBe(true);
    expect(s.freezeAuthority).toBe(false);
    expect(s.top10Pct).toBeCloseTo(40);
  });

  it("RugCheck: risks keep their level; score is informational only", () => {
    const s = normalizeRugcheck({ score_normalised: 12, lpLockedPct: 99, risks: [{ name: "Freeze Authority still enabled", level: "danger", description: "Tokens can be frozen" }, { name: "Low amount of LP Providers", level: "warn" }] }, "t");
    expect(s.freezeAuthority).toBe(true);
    expect(s.providerRisks).toHaveLength(2);
    expect(s.externalScore?.value).toBe(12);
  });

  it("Honeypot.is: only trusts results when the simulation succeeded", () => {
    expect(normalizeHoneypotIs({ simulationSuccess: false, honeypotResult: { isHoneypot: true } }, "t").isHoneypot).toBeUndefined();
    expect(normalizeHoneypotIs({ simulationSuccess: true, honeypotResult: { isHoneypot: true }, simulationResult: { buyTax: 1, sellTax: 99 } }, "t")).toMatchObject({ isHoneypot: true, sellTax: 99 });
  });
});

describe("Social & news normalisation", () => {
  it("Reddit: posts and comments, skips stickied/AutoModerator", () => {
    const items = normalizeReddit([
      { kind: "t3", data: { id: "a", name: "t3_a", title: "$FROG thoughts?", selftext: "body", author: "u1", permalink: "/r/memecoins/comments/a/x/", created_utc: 1765540800, score: 12, num_comments: 4, subreddit: "memecoins" } },
      { kind: "t3", data: { id: "b", name: "t3_b", title: "Rules", author: "AutoModerator", created_utc: 1765540800, stickied: true } },
      { kind: "t1", data: { id: "c", name: "t1_c", body: "$FROG is a rug", author: "u2", permalink: "/r/memecoins/comments/a/x/c/", created_utc: 1765540900, score: 3 } },
    ]);
    expect(items.map((i) => i.externalId)).toEqual(["t3_a", "t1_c"]);
    expect(items[0].url).toBe("https://www.reddit.com/r/memecoins/comments/a/x/");
    expect(items[0].text).toContain("$FROG thoughts?");
  });

  it("X: joins author expansion and builds post URLs", () => {
    const items = normalizeX({ data: [{ id: "99", text: "$WIF", author_id: "1", created_at: "2026-12-12T10:00:00Z", public_metrics: { like_count: 5, retweet_count: 2, quote_count: 1, reply_count: 3 } }], includes: { users: [{ id: "1", username: "alice", created_at: "2020-01-01T00:00:00Z", public_metrics: { followers_count: 900 } }] } });
    expect(items[0]).toMatchObject({ url: "https://x.com/alice/status/99", authorFollowers: 900, shares: 3, comments: 3 });
  });

  it("Telegram: keeps only public chats (linkable posts)", () => {
    const items = normalizeTelegram([
      { update_id: 1, channel_post: { message_id: 10, date: 1765540800, text: "$BONK", chat: { id: -100, username: "pubchan", title: "Pub", type: "channel" } } },
      { update_id: 2, message: { message_id: 11, date: 1765540800, text: "$BONK", chat: { id: -200, title: "Private", type: "group" } } },
    ]);
    expect(items).toHaveLength(1);
    expect(items[0].url).toBe("https://t.me/pubchan/10");
  });

  it("RSS and Atom parsing with HTML stripped", () => {
    const rss = `<?xml version="1.0"?><rss><channel><item><title><![CDATA[Binance lists $PEPE &amp; more]]></title><link>https://ex.com/a</link><pubDate>Fri, 11 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[<p>Big <b>news</b></p>]]></description></item></channel></rss>`;
    const items = parseFeed(rss, "Ex");
    expect(items[0]).toMatchObject({ title: "Binance lists $PEPE & more", url: "https://ex.com/a", summary: "Big news", source: "Ex" });
    const atom = `<feed><entry><title>Solana upgrade</title><link rel="alternate" href="https://sol.com/x"/><updated>2026-12-10T00:00:00Z</updated><summary>text</summary></entry></feed>`;
    expect(parseFeed(atom, "Sol", "official")[0]).toMatchObject({ url: "https://sol.com/x", sourceType: "official" });
  });

  it("CoinGecko: maps ids to contracts on supported chains only", () => {
    const snaps = normalizeCgMarkets(
      [{ id: "pepe", symbol: "pepe", name: "Pepe", price_change_percentage_7d_in_currency: -3.2, market_cap: 1e9 }],
      { pepe: [{ chainId: "ethereum", address: "0x6982508145454ce325ddbe47a25d4ec3d2311933" }] },
    );
    expect(snaps).toEqual([expect.objectContaining({ chainId: "ethereum", symbol: "PEPE", priceChange7d: -3.2, source: "coingecko" })]);
  });
});

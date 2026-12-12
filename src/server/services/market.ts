import "server-only";
import { prisma } from "../db";
import { env } from "@/lib/env";
import * as ds from "../providers/dexscreener";
import * as gt from "../providers/geckoterminal";
import * as cg from "../providers/coingecko";
import * as birdeye from "../providers/birdeye";
import { withSource } from "./sourceStatus";
import { priceChange7dFromHistory, priceChangeFromHistory, upsertTokenFromSnapshot } from "./tokens";
import type { Prisma } from "@/generated/prisma/client";

const MAX_DS_CALLS_PER_RUN = 40;

/** Pick which tokens to refresh this run (hot tokens every run, the rest round-robin). */
async function selectTokensForRefresh(limit: number) {
  const enabled = env().enabledChains;
  const dayAgo = new Date(Date.now() - 86400000);
  const watchedItems = await prisma.watchlistItem.findMany({ select: { tokenId: true }, distinct: ["tokenId"] });
  // Tokens held by the paper-trading agent need fresh prices for simulated exits.
  const held = await prisma.paperPosition.findMany({ where: { status: "OPEN" }, select: { tokenId: true }, distinct: ["tokenId"] });
  const watched = [...watchedItems, ...held];
  const hot = await prisma.token.findMany({
    where: {
      chainId: { in: enabled },
      isMock: false,
      OR: [{ discoveredAt: { gte: dayAgo } }, { launchedAt: { gte: dayAgo } }, { trendScore: { gte: 25 } }, { id: { in: watched.map((w) => w.tokenId) } }],
    },
    select: { id: true, chainId: true, address: true },
    orderBy: { lastMarketUpdateAt: { sort: "asc", nulls: "first" } },
    take: Math.floor(limit * 0.6),
  });
  const hotIds = new Set(hot.map((t) => t.id));
  const rest = await prisma.token.findMany({
    where: { chainId: { in: enabled }, isMock: false, status: "ACTIVE", id: { notIn: [...hotIds] } },
    select: { id: true, chainId: true, address: true },
    orderBy: { lastMarketUpdateAt: { sort: "asc", nulls: "first" } },
    take: limit - hot.length,
  });
  const dormant = await prisma.token.findMany({
    where: { chainId: { in: enabled }, isMock: false, status: "DORMANT", lastMarketUpdateAt: { lt: new Date(Date.now() - 6 * 3600000) } },
    select: { id: true, chainId: true, address: true },
    orderBy: { lastMarketUpdateAt: "asc" },
    take: 30,
  });
  return [...hot, ...rest, ...dormant];
}

export async function updateMarketData() {
  const tokens = await selectTokensForRefresh(MAX_DS_CALLS_PER_RUN * 30 - 30);
  const byChain = new Map<string, { id: string; address: string }[]>();
  for (const t of tokens) {
    const arr = byChain.get(t.chainId) ?? [];
    arr.push(t);
    byChain.set(t.chainId, arr);
  }
  let updated = 0;
  let missing = 0;
  const now = new Date();
  for (const [chainId, list] of byChain) {
    const pairs = await withSource("dexscreener", () => ds.pairsForTokens(chainId, list.map((t) => t.address)));
    if (!pairs) continue; // source down: leave data as-is, UI shows it as stale
    const agg = ds.aggregateDsPairs(pairs);
    for (const t of list) {
      const entry = agg.get(`${chainId}:${t.address}`);
      if (!entry) {
        missing++;
        // No pairs at all for >24h → dormant (polled rarely). Values are kept but marked stale by age.
        await prisma.token.updateMany({
          where: { id: t.id, status: "ACTIVE", OR: [{ lastMarketUpdateAt: null }, { lastMarketUpdateAt: { lt: new Date(now.getTime() - 86400000) } }] },
          data: { status: "DORMANT" },
        });
        continue;
      }
      const snap = entry.snapshot;
      if (snap.priceUsd !== undefined) {
        // 15-minute change from our own minute-level history when we have a point ~15 min ago
        const c15 = await priceChangeFromHistory(t.id, snap.priceUsd, 15, 4, now);
        if (c15 !== null) snap.priceChange15m = c15;
      }
      if (snap.priceUsd !== undefined && snap.priceChange7d === undefined) {
        const c7 = await priceChange7dFromHistory(t.id, snap.priceUsd, now);
        if (c7 !== null) snap.priceChange7d = c7;
      }
      await upsertTokenFromSnapshot(snap, { allowCreate: false, pairs: entry.pairs, now });
      updated++;
    }
  }
  // Long-quiet tokens with negligible liquidity become dormant
  const dormant = await prisma.token.updateMany({
    where: { status: "ACTIVE", isMock: false, discoveredAt: { lt: new Date(now.getTime() - 3 * 86400000) }, liquidityUsd: { lt: 1000 } },
    data: { status: "DORMANT" },
  });
  return { selected: tokens.length, updated, missing, markedDormant: dormant.count };
}

/**
 * GeckoTerminal /pools/multi for the most active tokens: provider-reported 5m/15m change and
 * transactions for their primary pool. One request covers 30 pools; capped to stay well inside
 * GeckoTerminal's public rate limit.
 */
export async function updateShortTermFromGeckoterminal(maxCallsPerChain = 2) {
  const enabled = env().enabledChains;
  const fresh = new Date(Date.now() - 30 * 60000);
  let updated = 0;
  let calls = 0;
  for (const chainId of enabled) {
    const tokens = await prisma.token.findMany({
      where: { chainId, isMock: false, status: "ACTIVE", primaryPairAddress: { not: null }, lastMarketUpdateAt: { gte: fresh }, liquidityUsd: { gte: 5000 } },
      orderBy: { volume1h: { sort: "desc", nulls: "last" } },
      select: { id: true, address: true, primaryPairAddress: true },
      take: 30 * maxCallsPerChain,
    });
    for (let i = 0; i < tokens.length; i += 30) {
      const batch = tokens.slice(i, i + 30);
      calls++;
      const snaps = await withSource("geckoterminal", () => gt.multiPools(chainId, batch.map((t) => t.primaryPairAddress!)), (r) => r.length);
      if (!snaps) break; // rate-limited or down: try again next run
      const byPool = new Map(snaps.map((x) => [x.pairAddress?.toLowerCase(), x]));
      for (const t of batch) {
        const x = byPool.get(t.primaryPairAddress!.toLowerCase());
        if (!x || x.address !== t.address) continue;
        const data: Prisma.TokenUpdateInput = {};
        if (x.priceChange15m !== undefined) data.priceChange15m = x.priceChange15m;
        if (Object.keys(data).length) {
          await prisma.token.update({ where: { id: t.id }, data });
          updated++;
        }
      }
    }
  }
  return { calls, updated };
}

/** CoinGecko meme category: adds established memecoins and verified 7-day change. */
export async function updateFromCoingecko() {
  const markets = await withSource("coingecko", () => cg.memeMarkets(1));
  if (!markets) return { skipped: true };
  const platformMap = await withSource("coingecko", () => cg.coinPlatformMap(), (m) => Object.keys(m).length);
  if (!platformMap) return { skipped: true };
  const enabled = new Set(env().enabledChains);
  const snaps = cg.normalizeCgMarkets(markets, platformMap).filter((s) => enabled.has(s.chainId));
  let created = 0;
  let updated = 0;
  for (const s of snaps) {
    const existing = await prisma.token.findUnique({ where: { chainId_address: { chainId: s.chainId, address: s.address } }, select: { id: true } });
    if (existing) {
      await prisma.token.update({
        where: { id: existing.id },
        data: { priceChange7d: s.priceChange7d ?? undefined, coingeckoId: markets.find((m) => m.symbol.toUpperCase() === s.symbol)?.id },
      });
      updated++;
    } else {
      // New: resolve through DexScreener to get DEX liquidity and verify the contract trades
      const pairs = await withSource("dexscreener", () => ds.pairsForTokens(s.chainId, [s.address]));
      const entry = pairs ? ds.aggregateDsPairs(pairs).get(`${s.chainId}:${s.address}`) : undefined;
      if (!entry) continue;
      entry.snapshot.priceChange7d = s.priceChange7d;
      const r = await upsertTokenFromSnapshot(entry.snapshot, { allowCreate: true, discoverySource: "coingecko-meme-category", pairs: entry.pairs, meta: { logoUrl: s.logoUrl } });
      if (r?.created) created++;
    }
  }
  return { markets: markets.length, mapped: snaps.length, created, updated };
}

/** Holder counts / distribution (GeckoTerminal token info, Birdeye when configured). */
export async function updateHolders(limit = 12) {
  const enabled = env().enabledChains;
  const now = Date.now();
  const tokens = await prisma.token.findMany({
    where: {
      chainId: { in: enabled },
      isMock: false,
      status: "ACTIVE",
      OR: [
        { holdersCheckedAt: null },
        { holdersCheckedAt: { lt: new Date(now - 3600000) }, OR: [{ discoveredAt: { gte: new Date(now - 86400000) } }, { trendScore: { gte: 25 } }] },
        { holdersCheckedAt: { lt: new Date(now - 12 * 3600000) } },
      ],
    },
    orderBy: [{ trendScore: { sort: "desc", nulls: "last" } }, { volume24h: { sort: "desc", nulls: "last" } }],
    take: limit,
  });
  let snapshots = 0;
  for (const t of tokens) {
    const info = await withSource("geckoterminal", () => gt.tokenInfo(t.chainId, t.address), (r) => (r ? 1 : 0));
    let holderCount = info?.holders;
    let source = "geckoterminal";
    if (birdeye.birdeyeConfigured() && holderCount === undefined) {
      const ov = await withSource("birdeye", () => birdeye.tokenOverview(t.chainId, t.address), (r) => (r ? 1 : 0));
      if (ov?.holders !== undefined) {
        holderCount = ov.holders;
        source = "birdeye";
      }
    }
    const update: Prisma.TokenUpdateInput = { holdersCheckedAt: new Date() };
    if (holderCount !== undefined || info?.top10Pct !== undefined) {
      await prisma.tokenHolderSnapshot.create({
        data: { tokenId: t.id, holderCount: holderCount ?? null, top10Pct: info?.top10Pct ?? null, source, raw: info?.distribution ?? undefined },
      });
      snapshots++;
      if (holderCount !== undefined) update.holders = holderCount;
      if (info?.top10Pct !== undefined) update.top10HolderPct = info.top10Pct;
    }
    if (info) {
      if (!t.description && info.description) update.description = info.description.slice(0, 2000);
      if (!t.socials) {
        const socials = [
          info.twitter && { type: "twitter", url: `https://x.com/${info.twitter.replace(/^@/, "")}` },
          info.telegram && { type: "telegram", url: `https://t.me/${info.telegram.replace(/^@/, "")}` },
          info.discord && { type: "discord", url: info.discord },
        ].filter(Boolean);
        if (socials.length) update.socials = socials as Prisma.InputJsonValue;
      }
      if (!t.websites && info.websites?.length) update.websites = info.websites.map((url) => ({ url })) as Prisma.InputJsonValue;
      if (!t.logoUrl && info.imageUrl && !info.imageUrl.includes("missing")) update.logoUrl = info.imageUrl;
      // GeckoTerminal authority/honeypot flags are stored as a security report too
      if (info.mintAuthority !== undefined || info.freezeAuthority !== undefined || info.isHoneypot !== undefined) {
        await prisma.securityReport.create({ data: { tokenId: t.id, provider: "geckoterminal", ok: true, data: info as unknown as Prisma.InputJsonValue } });
      }
    }
    await prisma.token.update({ where: { id: t.id }, data: update });
  }
  return { checked: tokens.length, snapshots };
}

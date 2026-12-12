import "server-only";
import { prisma } from "../db";
import { env } from "@/lib/env";
import { log } from "../log";
import * as ds from "../providers/dexscreener";
import * as gt from "../providers/geckoterminal";
import * as birdeye from "../providers/birdeye";
import * as jup from "../providers/jupiter";
import { getSourceMeta, setSourceMeta, withSource } from "./sourceStatus";
import { applyJupFacts } from "./jupiter";
import { discoveryMinLiquidity, isTrackableSymbol, upsertTokenFromSnapshot } from "./tokens";
import type { DiscoveryCandidate, MarketSnapshot } from "../providers/types";
import { cacheGet, cacheSet } from "../cache";

export interface DiscoveryStats {
  candidates: number;
  created: number;
  updated: number;
  unavailable?: number; // candidates that could not be verified because the provider failed
  notOnDex?: number; // DexScreener reports no trading pair on that chain: not stored
  belowLiquidity?: number;
  skipped: number;
}

/**
 * Resolve candidates (address-only) through DexScreener to verify they trade on a DEX and get
 * market data. Candidates DexScreener does not know are skipped (not stored unverified).
 */
export async function resolveCandidates(
  cands: DiscoveryCandidate[],
  opts: { minLiquidity?: number; anyChain?: boolean; jupiter?: Map<string, { facts: jup.JupFacts; price?: number }> } = {},
): Promise<DiscoveryStats> {
  const stats: DiscoveryStats = { candidates: cands.length, created: 0, updated: 0, skipped: 0 };
  const enabled = new Set(env().enabledChains);
  const byChain = new Map<string, DiscoveryCandidate[]>();
  const seen = new Set<string>();
  for (const c of cands) {
    const key = `${c.chainId}:${c.address}`;
    if ((!opts.anyChain && !enabled.has(c.chainId)) || seen.has(key)) continue;
    seen.add(key);
    const arr = byChain.get(c.chainId) ?? [];
    arr.push(c);
    byChain.set(c.chainId, arr);
  }
  const minLiq = opts.minLiquidity ?? 0;
  for (const [chainId, list] of byChain) {
    const pairs = await withSource("dexscreener", () => ds.pairsForTokens(chainId, list.map((c) => c.address)));
    if (!pairs) {
      stats.skipped += list.length;
      stats.unavailable = (stats.unavailable ?? 0) + list.length;
      continue;
    }
    const agg = ds.aggregateDsPairs(pairs);
    for (const c of list) {
      const entry = agg.get(`${c.chainId}:${c.address}`);
      if (!entry) {
        stats.skipped++;
        stats.notOnDex = (stats.notOnDex ?? 0) + 1;
        continue;
      }
      if ((entry.snapshot.liquidityUsd ?? 0) < minLiq) {
        stats.skipped++;
        stats.belowLiquidity = (stats.belowLiquidity ?? 0) + 1;
        continue;
      }
      const r = await upsertTokenFromSnapshot(entry.snapshot, { allowCreate: true, discoverySource: c.source, discoveryDetail: c.detail, pairs: entry.pairs, meta: c });
      const jf = opts.jupiter?.get(c.address);
      if (r && jf) await applyJupFacts(r.token.id, jf.facts, jf.price);
      if (!r) stats.skipped++;
      else if (r.created) stats.created++;
      else stats.updated++;
    }
  }
  return stats;
}

/** DexScreener: latest token profiles + boosts (paid listings, mostly brand-new memecoins). */
export async function discoverDexscreener(): Promise<DiscoveryStats> {
  const [profiles, boosts] = await Promise.all([
    withSource("dexscreener", () => ds.latestTokenProfiles()),
    withSource("dexscreener", () => ds.latestBoosts()),
  ]);
  const cands: DiscoveryCandidate[] = [];
  for (const p of profiles ?? []) {
    const c = ds.normalizeDsProfile(p, "dexscreener-profiles");
    if (c) cands.push(c);
  }
  for (const p of boosts ?? []) {
    const c = ds.normalizeDsProfile(p, "dexscreener-boosts");
    if (c) cands.push(c);
  }
  return resolveCandidates(cands);
}

/** GeckoTerminal: newest pools per enabled network (market data included in the response). */
export async function discoverGeckoterminal(): Promise<DiscoveryStats> {
  const stats: DiscoveryStats = { candidates: 0, created: 0, updated: 0, skipped: 0 };
  const minLiq = discoveryMinLiquidity();
  // new_pools returns the 20 newest pools per page. When runs are far apart (no visitors,
  // 15-minute schedule) read deeper so launches between runs are not missed.
  const meta = (await getSourceMeta<{ newPoolsAt?: Record<string, number> }>("geckoterminal")) ?? {};
  const lastAt = meta.newPoolsAt ?? {};
  for (const chainId of env().enabledChains) {
    const gapMin = lastAt[chainId] ? (Date.now() - lastAt[chainId]) / 60000 : 60;
    const maxPages = chainId === "solana" ? 5 : 3;
    const pages = Math.max(1, Math.min(maxPages, Math.ceil(gapMin / 3)));
    const pools: MarketSnapshot[] = [];
    for (let page = 1; page <= pages; page++) {
      const res = await withSource("geckoterminal", () => gt.newPools(chainId, page));
      if (!res) break;
      pools.push(...res);
      if (res.length < 20) break;
    }
    if (!pools.length) continue;
    lastAt[chainId] = Date.now();
    stats.candidates += pools.length;
    // Several new pools can belong to the same token; keep the most liquid
    const best = new Map<string, MarketSnapshot>();
    for (const p of pools) {
      const k = p.address;
      if (!best.has(k) || (p.liquidityUsd ?? 0) > (best.get(k)!.liquidityUsd ?? 0)) best.set(k, p);
    }
    for (const p of best.values()) {
      if ((p.liquidityUsd ?? 0) < minLiq || !isTrackableSymbol(p.symbol)) {
        stats.skipped++;
        continue;
      }
      const r = await upsertTokenFromSnapshot(p, { allowCreate: true, discoverySource: "geckoterminal-new-pools", fillOnly: false });
      if (!r) stats.skipped++;
      else if (r.created) stats.created++;
      else stats.updated++;
    }
  }
  await setSourceMeta("geckoterminal", { ...meta, newPoolsAt: lastAt });
  return stats;
}

/**
 * Jupiter (Solana): recently launched tokens (incl. pump.fun and other launchpads) plus the
 * 1h trending and organic-score rankings. Every candidate is confirmed through DexScreener
 * (a real trading pair on Solana) before it is stored; Jupiter's organic score, holder and
 * audit facts are attached. Tokens Jupiter flags as suspicious are not added.
 */
export async function discoverJupiter(): Promise<DiscoveryStats & { suspicious: number }> {
  const empty = { candidates: 0, created: 0, updated: 0, skipped: 0, suspicious: 0 };
  if (!env().enabledChains.includes("solana")) return empty;
  const recent = await withSource("jupiter", () => jup.recentTokens());
  if (recent === null) return empty;
  const trending = (await withSource("jupiter", () => jup.rankedTokens("toptrending", "1h", 50))) ?? [];
  const organic = (await withSource("jupiter", () => jup.rankedTokens("toporganicscore", "1h", 50))) ?? [];
  const minLiq = discoveryMinLiquidity();
  const lists: [jup.JupToken[], string][] = [[recent, "jupiter-recent"], [trending, "jupiter-trending-1h"], [organic, "jupiter-organic-1h"]];
  const cands: DiscoveryCandidate[] = [];
  const facts = new Map<string, { facts: jup.JupFacts; price?: number }>();
  let suspicious = 0;
  for (const [list, source] of lists) {
    for (const t of list) {
      const snap = jup.normalizeJup(t);
      if (!snap || facts.has(snap.address) || !isTrackableSymbol(snap.symbol)) continue;
      const f = jup.jupFacts(t);
      if (f.suspicious) {
        suspicious++;
        continue;
      }
      if ((snap.liquidityUsd ?? 0) < minLiq) continue;
      facts.set(snap.address, { facts: f, price: snap.priceUsd });
      cands.push({ chainId: "solana", address: snap.address, source, name: snap.name, symbol: snap.symbol, logoUrl: snap.logoUrl, websites: snap.websites, socials: snap.socials, detail: { launchpad: f.launchpad ?? null, organicScore: f.organicScore ?? null, firstPoolCreatedAt: f.firstPoolCreatedAt?.toISOString() ?? null } });
    }
  }
  const stats = await resolveCandidates(cands, { minLiquidity: minLiq, jupiter: facts });
  return { ...stats, candidates: cands.length, suspicious };
}

/**
 * Pump.fun activity: the most-traded pools on GeckoTerminal's pump.fun DEXes (bonding curve and
 * PumpSwap). DEX ids are looked up by name once a day instead of being hard-coded.
 */
export async function discoverPumpfun(): Promise<DiscoveryStats & { dexes: string[] }> {
  const stats = { candidates: 0, created: 0, updated: 0, skipped: 0, dexes: [] as string[] };
  if (!env().enabledChains.includes("solana")) return stats;
  const meta = (await getSourceMeta<{ newPoolsAt?: Record<string, number>; pumpDexes?: string[]; pumpDexesAt?: number }>("geckoterminal")) ?? {};
  let dexes = meta.pumpDexes;
  if (!dexes?.length || !meta.pumpDexesAt || Date.now() - meta.pumpDexesAt > 86400000) {
    const found: string[] = [];
    for (let page = 1; page <= 4; page++) {
      const res = await withSource("geckoterminal", () => gt.networkDexes("solana", page));
      if (!res?.length) break;
      found.push(...res.filter((d) => /pump/i.test(d.id) || /pump/i.test(d.name)).map((d) => d.id));
    }
    if (found.length) {
      dexes = [...new Set(found)].slice(0, 3);
      await setSourceMeta("geckoterminal", { ...meta, pumpDexes: dexes, pumpDexesAt: Date.now() });
    }
  }
  stats.dexes = dexes ?? [];
  const minLiq = discoveryMinLiquidity();
  for (const dex of dexes ?? []) {
    const pools = await withSource("geckoterminal", () => gt.dexPools("solana", dex, "h24_tx_count_desc"));
    if (!pools) continue;
    stats.candidates += pools.length;
    for (const p of pools) {
      if ((p.liquidityUsd ?? 0) < minLiq || !isTrackableSymbol(p.symbol)) {
        stats.skipped++;
        continue;
      }
      const r = await upsertTokenFromSnapshot(p, { allowCreate: true, discoverySource: `pumpfun:${dex}`, fillOnly: false });
      if (r) await prisma.token.update({ where: { id: r.token.id }, data: { launchpad: r.token.launchpad ?? "pump.fun" } });
      if (!r) stats.skipped++;
      else if (r.created) stats.created++;
      else stats.updated++;
    }
  }
  return stats;
}

/** Birdeye: new Solana listings (requires BIRDEYE_API_KEY). */
export async function discoverBirdeye(): Promise<DiscoveryStats> {
  const cands = await withSource("birdeye", () => birdeye.newListings("solana"));
  if (!cands) return { candidates: 0, created: 0, updated: 0, skipped: 0 };
  return resolveCandidates(cands, { minLiquidity: discoveryMinLiquidity() });
}

/**
 * Social-led discovery: cashtags that several distinct authors discuss but that we do not
 * track yet are looked up on DexScreener. Only exact symbol matches with real liquidity on
 * enabled chains are added. This is how attention can surface a token before it trends.
 */
export async function discoverFromSocial(): Promise<DiscoveryStats & { symbols: string[] }> {
  const since = new Date(Date.now() - 6 * 3600000);
  const rows = await prisma.$queryRaw<{ symbol: string; authors: bigint; mentions: bigint }[]>`
    SELECT symbol, COUNT(DISTINCT "authorKey") AS authors, COUNT(*) AS mentions
    FROM "SocialMention"
    WHERE "matchType" = 'UNRESOLVED' AND genuine = true AND "publishedAt" >= ${since}
    GROUP BY symbol
    HAVING COUNT(DISTINCT "authorKey") >= 3
    ORDER BY authors DESC
    LIMIT 15`;
  const stats = { candidates: 0, created: 0, updated: 0, skipped: 0, symbols: [] as string[] };
  const enabled = new Set(env().enabledChains);
  for (const r of rows) {
    const cacheKey = `social-discovery:${r.symbol}`;
    if (await cacheGet(cacheKey)) continue;
    await cacheSet(cacheKey, 1, 3600);
    const pairs = await withSource("dexscreener", () => ds.searchPairs(r.symbol));
    if (!pairs) continue;
    const agg = ds.aggregateDsPairs(pairs.filter((p) => p.baseToken?.symbol?.toUpperCase() === r.symbol));
    const matches = [...agg.values()]
      .filter((e) => enabled.has(e.snapshot.chainId) && (e.snapshot.liquidityUsd ?? 0) >= 5000)
      .sort((a, b) => (b.snapshot.liquidityUsd ?? 0) - (a.snapshot.liquidityUsd ?? 0))
      .slice(0, 2);
    stats.candidates += matches.length;
    for (const m of matches) {
      const res = await upsertTokenFromSnapshot(m.snapshot, {
        allowCreate: true,
        discoverySource: "social-cashtag",
        discoveryDetail: { symbol: r.symbol, uniqueAuthors6h: Number(r.authors), mentions6h: Number(r.mentions), candidates: matches.length },
        pairs: m.pairs,
      });
      if (res?.created) stats.created++;
      else if (res) stats.updated++;
    }
    if (matches.length) {
      stats.symbols.push(r.symbol);
      const top = await prisma.token.findUnique({ where: { chainId_address: { chainId: matches[0].snapshot.chainId, address: matches[0].snapshot.address } } });
      if (top) {
        // Re-attribute recent unresolved mentions (ambiguity reflected in confidence)
        await prisma.socialMention.updateMany({
          where: { symbol: r.symbol, matchType: "UNRESOLVED", tokenId: null },
          data: { tokenId: top.id, matchType: "CASHTAG", confidence: 1 / matches.length },
        }).catch((e) => log.warn("[social-discovery] reattribute failed", (e as Error).message));
      }
    }
  }
  return stats;
}

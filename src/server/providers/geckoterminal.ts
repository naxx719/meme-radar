import "server-only";
import { fetchJson } from "../http";
import { chainFromGeckoterminal, getChain } from "@/lib/chains";
import { normalizeAddress } from "@/lib/address";
import { num } from "@/lib/utils";
import type { MarketSnapshot } from "./types";

/** GeckoTerminal public API — https://www.geckoterminal.com/dex-api (no key, ~30 req/min). */
const BASE = "https://api.geckoterminal.com/api/v2";
const HEADERS = { accept: "application/json;version=20230302" };

interface GtResource<A> {
  id: string;
  type: string;
  attributes: A;
  relationships?: Record<string, { data?: { id: string; type: string } | null }>;
}
interface GtPoolAttrs {
  name?: string;
  address: string;
  base_token_price_usd?: string | null;
  fdv_usd?: string | null;
  market_cap_usd?: string | null;
  reserve_in_usd?: string | null;
  pool_created_at?: string | null;
  price_change_percentage?: Record<string, string | null>;
  transactions?: Record<string, { buys?: number; sells?: number; buyers?: number; sellers?: number }>;
  volume_usd?: Record<string, string | null>;
}
interface GtTokenAttrs {
  address: string;
  name?: string;
  symbol?: string;
  image_url?: string | null;
  coingecko_coin_id?: string | null;
}
export interface GtPoolsResponse {
  data?: GtResource<GtPoolAttrs>[];
  included?: GtResource<GtTokenAttrs & Record<string, unknown>>[];
}

/** Normalise a GeckoTerminal pools response (new_pools / trending_pools) into base-token snapshots. */
export function normalizeGtPools(res: GtPoolsResponse, source: string): MarketSnapshot[] {
  const tokens = new Map((res.included ?? []).filter((i) => i.type === "token").map((i) => [i.id, i.attributes]));
  const out: MarketSnapshot[] = [];
  for (const pool of res.data ?? []) {
    const baseId = pool.relationships?.base_token?.data?.id;
    const quoteId = pool.relationships?.quote_token?.data?.id;
    const dexId = pool.relationships?.dex?.data?.id;
    if (!baseId) continue;
    const network = baseId.slice(0, baseId.indexOf("_"));
    const chain = chainFromGeckoterminal(network);
    if (!chain) continue;
    const tok = tokens.get(baseId);
    const rawAddr = tok?.address ?? baseId.slice(baseId.indexOf("_") + 1);
    const address = normalizeAddress(chain.id, rawAddr);
    if (!address) continue;
    const a = pool.attributes;
    const nameFromPool = a.name?.split("/")[0]?.trim();
    out.push({
      chainId: chain.id,
      address,
      name: tok?.name?.trim() || nameFromPool || "?",
      symbol: tok?.symbol?.trim() || nameFromPool || "?",
      logoUrl: tok?.image_url && !tok.image_url.includes("missing") ? tok.image_url : undefined,
      priceUsd: num(a.base_token_price_usd),
      marketCap: num(a.market_cap_usd),
      fdv: num(a.fdv_usd),
      liquidityUsd: num(a.reserve_in_usd),
      volume1h: num(a.volume_usd?.h1),
      volume6h: num(a.volume_usd?.h6),
      volume24h: num(a.volume_usd?.h24),
      priceChange1h: num(a.price_change_percentage?.h1),
      priceChange6h: num(a.price_change_percentage?.h6),
      priceChange24h: num(a.price_change_percentage?.h24),
      priceChange5m: num(a.price_change_percentage?.m5),
      priceChange15m: num(a.price_change_percentage?.m15),
      volume5m: num(a.volume_usd?.m5),
      buys5m: num(a.transactions?.m5?.buys),
      sells5m: num(a.transactions?.m5?.sells),
      buys1h: num(a.transactions?.h1?.buys),
      sells1h: num(a.transactions?.h1?.sells),
      buys24h: num(a.transactions?.h24?.buys),
      sells24h: num(a.transactions?.h24?.sells),
      pairAddress: a.address,
      dexId: dexId ?? undefined,
      quoteSymbol: quoteId ? tokens.get(quoteId)?.symbol : undefined,
      pairUrl: `https://www.geckoterminal.com/${network}/pools/${a.address}`,
      pairCreatedAt: a.pool_created_at ? new Date(a.pool_created_at) : undefined,
      source,
    });
  }
  return out;
}

export async function newPools(chainId: string, page = 1): Promise<MarketSnapshot[]> {
  const chain = getChain(chainId);
  if (!chain) return [];
  const res = await fetchJson<GtPoolsResponse>(`${BASE}/networks/${chain.geckoterminalId}/new_pools?include=base_token,quote_token,dex&page=${page}`, { headers: HEADERS });
  return res ? normalizeGtPools(res, "geckoterminal") : [];
}

export async function trendingPools(chainId: string): Promise<MarketSnapshot[]> {
  const chain = getChain(chainId);
  if (!chain) return [];
  const res = await fetchJson<GtPoolsResponse>(`${BASE}/networks/${chain.geckoterminalId}/trending_pools?include=base_token,quote_token,dex&duration=1h`, { headers: HEADERS });
  return res ? normalizeGtPools(res, "geckoterminal") : [];
}

/** Up to 30 pools on one network in a single call (/pools/multi). Used for 15-minute change. */
export async function multiPools(chainId: string, pools: string[]): Promise<MarketSnapshot[]> {
  const chain = getChain(chainId);
  if (!chain || !pools.length) return [];
  const res = await fetchJson<GtPoolsResponse>(`${BASE}/networks/${chain.geckoterminalId}/pools/multi/${pools.slice(0, 30).join(",")}?include=base_token,quote_token,dex`, { headers: HEADERS });
  return res ? normalizeGtPools(res, "geckoterminal") : [];
}

export interface GtTokenInfo {
  holders?: number;
  top10Pct?: number;
  distribution?: Record<string, number>;
  gtScore?: number;
  mintAuthority?: boolean;
  freezeAuthority?: boolean;
  isHoneypot?: boolean;
  websites?: string[];
  twitter?: string;
  telegram?: string;
  discord?: string;
  description?: string;
  imageUrl?: string;
  lastUpdated?: string;
}

/** Normalise /tokens/{address}/info. Holder data is only present for some networks/tokens. */
export function normalizeGtTokenInfo(res: { data?: { attributes?: Record<string, unknown> } } | null): GtTokenInfo | null {
  const a = res?.data?.attributes;
  if (!a) return null;
  const holders = a.holders as { count?: number; distribution_percentage?: Record<string, string | number>; last_updated?: string } | undefined;
  const dist: Record<string, number> = {};
  for (const [k, v] of Object.entries(holders?.distribution_percentage ?? {})) {
    const n = num(v);
    if (n !== undefined) dist[k] = n;
  }
  const authority = (v: unknown) => (v === "no" ? false : v === "yes" ? true : typeof v === "string" && v.length > 20 ? true : undefined);
  return {
    holders: num(holders?.count),
    top10Pct: dist["top_10"],
    distribution: Object.keys(dist).length ? dist : undefined,
    gtScore: num(a.gt_score),
    mintAuthority: authority(a.mint_authority),
    freezeAuthority: authority(a.freeze_authority),
    isHoneypot: a.is_honeypot === "yes" ? true : a.is_honeypot === "no" ? false : undefined,
    websites: Array.isArray(a.websites) ? (a.websites as string[]) : undefined,
    twitter: (a.twitter_handle as string) || undefined,
    telegram: (a.telegram_handle as string) || undefined,
    discord: (a.discord_url as string) || undefined,
    description: (a.description as string) || undefined,
    imageUrl: (a.image_url as string) || undefined,
    lastUpdated: holders?.last_updated,
  };
}

export async function tokenInfo(chainId: string, address: string): Promise<GtTokenInfo | null> {
  const chain = getChain(chainId);
  if (!chain) return null;
  const res = await fetchJson<{ data?: { attributes?: Record<string, unknown> } }>(`${BASE}/networks/${chain.geckoterminalId}/tokens/${address}/info`, { headers: HEADERS, allow404: true });
  return normalizeGtTokenInfo(res);
}

export type Timeframe = "minute" | "hour" | "day";
export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export async function ohlcv(chainId: string, pool: string, tf: Timeframe, aggregate = 1, limit = 300): Promise<Candle[]> {
  const chain = getChain(chainId);
  if (!chain) return [];
  const res = await fetchJson<{ data?: { attributes?: { ohlcv_list?: number[][] } } }>(
    `${BASE}/networks/${chain.geckoterminalId}/pools/${pool}/ohlcv/${tf}?aggregate=${aggregate}&limit=${limit}&currency=usd`,
    { headers: HEADERS, allow404: true },
  );
  return (res?.data?.attributes?.ohlcv_list ?? [])
    .map(([time, open, high, low, close, volume]) => ({ time, open, high, low, close, volume }))
    .sort((a, b) => a.time - b.time);
}

/** DEX ids on a network (e.g. pump-fun, pumpswap on Solana). Paged; ~100 per page. */
export async function networkDexes(chainId: string, page = 1): Promise<{ id: string; name: string }[]> {
  const chain = getChain(chainId);
  if (!chain) return [];
  const res = await fetchJson<{ data?: { id: string; attributes?: { name?: string } }[] }>(`${BASE}/networks/${chain.geckoterminalId}/dexes?page=${page}`, { headers: HEADERS, allow404: true });
  return (res?.data ?? []).map((d) => ({ id: d.id, name: d.attributes?.name ?? d.id }));
}

/** Top pools of one DEX on a network, sorted by 24h transactions or volume. */
export async function dexPools(chainId: string, dexId: string, sort: "h24_tx_count_desc" | "h24_volume_usd_desc" = "h24_tx_count_desc", page = 1): Promise<MarketSnapshot[]> {
  const chain = getChain(chainId);
  if (!chain) return [];
  const res = await fetchJson<GtPoolsResponse>(`${BASE}/networks/${chain.geckoterminalId}/dexes/${dexId}/pools?include=base_token,quote_token,dex&sort=${sort}&page=${page}`, { headers: HEADERS, allow404: true });
  return res ? normalizeGtPools(res, "geckoterminal") : [];
}

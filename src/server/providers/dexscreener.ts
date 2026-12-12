import "server-only";
import { fetchJson } from "../http";
import { chainFromDexscreener, getChain } from "@/lib/chains";
import { normalizeAddress } from "@/lib/address";
import { num, chunk } from "@/lib/utils";
import type { DiscoveryCandidate, MarketSnapshot } from "./types";

/** DexScreener public API — https://docs.dexscreener.com/api/reference (no key). */
const BASE = "https://api.dexscreener.com";

export interface DsPair {
  chainId: string;
  dexId?: string;
  url?: string;
  pairAddress: string;
  baseToken: { address: string; name: string; symbol: string };
  quoteToken?: { address: string; name: string; symbol: string };
  priceUsd?: string;
  txns?: Record<string, { buys?: number; sells?: number }>;
  volume?: Record<string, number>;
  priceChange?: Record<string, number>;
  liquidity?: { usd?: number; base?: number; quote?: number };
  fdv?: number;
  marketCap?: number;
  pairCreatedAt?: number;
  info?: {
    imageUrl?: string;
    websites?: { url: string; label?: string }[];
    socials?: { type?: string; platform?: string; url?: string; handle?: string }[];
  };
}

export interface DsProfile {
  url?: string;
  chainId: string;
  tokenAddress: string;
  icon?: string;
  description?: string;
  links?: { type?: string; label?: string; url: string }[];
  amount?: number;
  totalAmount?: number;
}

function socialUrl(s: { type?: string; platform?: string; url?: string; handle?: string }): { type: string; url: string } | null {
  const type = (s.type ?? s.platform ?? "link").toLowerCase();
  if (s.url) return { type, url: s.url };
  if (s.handle) {
    if (type === "twitter" || type === "x") return { type: "twitter", url: `https://x.com/${s.handle.replace(/^@/, "")}` };
    if (type === "telegram") return { type, url: `https://t.me/${s.handle.replace(/^@/, "")}` };
  }
  return null;
}

/** Normalise one pair into a snapshot for its base token (null for unsupported chain / bad address). */
export function normalizeDsPair(p: DsPair): MarketSnapshot | null {
  const chain = chainFromDexscreener(p.chainId);
  if (!chain) return null;
  const address = normalizeAddress(chain.id, p.baseToken?.address ?? "");
  if (!address) return null;
  return {
    chainId: chain.id,
    address,
    name: p.baseToken.name?.trim() || p.baseToken.symbol,
    symbol: p.baseToken.symbol?.trim() || "?",
    logoUrl: p.info?.imageUrl,
    websites: p.info?.websites?.filter((w) => w.url).map((w) => ({ label: w.label, url: w.url })),
    socials: (p.info?.socials ?? []).map(socialUrl).filter((s): s is { type: string; url: string } => !!s),
    priceUsd: num(p.priceUsd),
    marketCap: num(p.marketCap),
    fdv: num(p.fdv),
    liquidityUsd: num(p.liquidity?.usd),
    volume1h: num(p.volume?.h1),
    volume6h: num(p.volume?.h6),
    volume24h: num(p.volume?.h24),
    priceChange1h: num(p.priceChange?.h1),
    priceChange6h: num(p.priceChange?.h6),
    priceChange24h: num(p.priceChange?.h24),
    priceChange5m: num(p.priceChange?.m5),
    volume5m: num(p.volume?.m5),
    buys5m: num(p.txns?.m5?.buys),
    sells5m: num(p.txns?.m5?.sells),
    buys1h: num(p.txns?.h1?.buys),
    sells1h: num(p.txns?.h1?.sells),
    buys24h: num(p.txns?.h24?.buys),
    sells24h: num(p.txns?.h24?.sells),
    pairAddress: p.pairAddress,
    dexId: p.dexId,
    quoteSymbol: p.quoteToken?.symbol,
    pairUrl: p.url,
    pairCreatedAt: p.pairCreatedAt ? new Date(p.pairCreatedAt) : undefined,
    source: "dexscreener",
  };
}

/**
 * Collapse many pairs into one snapshot per token: market fields from the most liquid pair,
 * volume/txns summed across pairs, launch time = earliest pair.
 */
export function aggregateDsPairs(pairs: DsPair[]): Map<string, { snapshot: MarketSnapshot; pairs: MarketSnapshot[] }> {
  const groups = new Map<string, MarketSnapshot[]>();
  for (const p of pairs) {
    const s = normalizeDsPair(p);
    if (!s) continue;
    const key = `${s.chainId}:${s.address}`;
    const g = groups.get(key) ?? [];
    g.push(s);
    groups.set(key, g);
  }
  const out = new Map<string, { snapshot: MarketSnapshot; pairs: MarketSnapshot[] }>();
  for (const [key, g] of groups) {
    g.sort((a, b) => (b.liquidityUsd ?? 0) - (a.liquidityUsd ?? 0));
    const main = { ...g[0] };
    const sum = (k: keyof MarketSnapshot) => {
      const vals = g.map((x) => x[k]).filter((v): v is number => typeof v === "number");
      return vals.length ? vals.reduce((a, b) => a + b, 0) : undefined;
    };
    main.liquidityUsd = sum("liquidityUsd");
    main.volume5m = sum("volume5m");
    main.buys5m = sum("buys5m");
    main.sells5m = sum("sells5m");
    main.volume1h = sum("volume1h");
    main.volume6h = sum("volume6h");
    main.volume24h = sum("volume24h");
    main.buys1h = sum("buys1h");
    main.sells1h = sum("sells1h");
    main.buys24h = sum("buys24h");
    main.sells24h = sum("sells24h");
    const created = g.map((x) => x.pairCreatedAt?.getTime()).filter((t): t is number => !!t);
    if (created.length) main.pairCreatedAt = new Date(Math.min(...created));
    main.logoUrl = g.find((x) => x.logoUrl)?.logoUrl;
    main.websites = g.find((x) => x.websites?.length)?.websites;
    main.socials = g.find((x) => x.socials?.length)?.socials;
    out.set(key, { snapshot: main, pairs: g });
  }
  return out;
}

export function normalizeDsProfile(p: DsProfile, source: string): DiscoveryCandidate | null {
  const chain = chainFromDexscreener(p.chainId);
  if (!chain) return null;
  const address = normalizeAddress(chain.id, p.tokenAddress);
  if (!address) return null;
  const links = p.links ?? [];
  return {
    chainId: chain.id,
    address,
    source,
    logoUrl: p.icon,
    description: p.description,
    websites: links.filter((l) => !l.type && l.url).map((l) => ({ label: l.label, url: l.url })),
    socials: links.filter((l) => l.type && l.url).map((l) => ({ type: l.type!.toLowerCase(), url: l.url })),
    detail: p.totalAmount ? { boostAmount: p.totalAmount } : undefined,
  };
}

export async function latestTokenProfiles(): Promise<DsProfile[]> {
  return (await fetchJson<DsProfile[]>(`${BASE}/token-profiles/latest/v1`)) ?? [];
}

export async function latestBoosts(): Promise<DsProfile[]> {
  return (await fetchJson<DsProfile[]>(`${BASE}/token-boosts/latest/v1`)) ?? [];
}

export async function topBoosts(): Promise<DsProfile[]> {
  return (await fetchJson<DsProfile[]>(`${BASE}/token-boosts/top/v1`)) ?? [];
}

/** Pairs for up to 30 token addresses on one chain. */
export async function pairsForTokens(chainId: string, addresses: string[]): Promise<DsPair[]> {
  const chain = getChain(chainId);
  if (!chain) return [];
  const out: DsPair[] = [];
  for (const batch of chunk(addresses, 30)) {
    const res = await fetchJson<DsPair[]>(`${BASE}/tokens/v1/${chain.dexscreenerId}/${batch.join(",")}`);
    if (Array.isArray(res)) out.push(...res);
  }
  return out;
}

export async function searchPairs(query: string): Promise<DsPair[]> {
  const res = await fetchJson<{ pairs?: DsPair[] }>(`${BASE}/latest/dex/search?q=${encodeURIComponent(query)}`);
  return res?.pairs ?? [];
}

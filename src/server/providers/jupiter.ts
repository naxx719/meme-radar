import "server-only";
import { fetchJson, HttpError } from "../http";
import { env } from "@/lib/env";
import { normalizeAddress } from "@/lib/address";
import { num } from "@/lib/utils";
import type { MarketSnapshot } from "./types";

/**
 * Jupiter Tokens API v2 and Price API v3 (Solana) — https://dev.jup.ag/docs/tokens/v2
 * Documented, public endpoints. With JUPITER_API_KEY the keyed host is used
 * (api.jup.ag, x-api-key header); without it the free host (lite-api.jup.ag).
 * Read-only market data: nothing here quotes, swaps or signs.
 */
function base(): { url: string; headers: Record<string, string> } {
  const key = env().JUPITER_API_KEY;
  return key ? { url: "https://api.jup.ag", headers: { "x-api-key": key } } : { url: "https://lite-api.jup.ag", headers: {} };
}

interface JupStats {
  priceChange?: number;
  holderChange?: number;
  liquidityChange?: number;
  volumeChange?: number;
  buyVolume?: number;
  sellVolume?: number;
  buyOrganicVolume?: number;
  sellOrganicVolume?: number;
  numBuys?: number;
  numSells?: number;
  numTraders?: number;
  numOrganicBuyers?: number;
  numNetBuyers?: number;
}

export interface JupToken {
  id: string;
  name?: string;
  symbol?: string;
  icon?: string;
  twitter?: string;
  telegram?: string;
  website?: string;
  launchpad?: string;
  holderCount?: number;
  fdv?: number;
  mcap?: number;
  usdPrice?: number;
  liquidity?: number;
  stats5m?: JupStats;
  stats1h?: JupStats;
  stats6h?: JupStats;
  stats24h?: JupStats;
  firstPool?: { id?: string; createdAt?: string };
  graduatedPool?: string;
  graduatedAt?: string;
  bondingCurve?: number;
  audit?: { isSus?: boolean; mintAuthorityDisabled?: boolean; freezeAuthorityDisabled?: boolean; topHoldersPercentage?: number; devBalancePercentage?: number; devMints?: number };
  organicScore?: number;
  organicScoreLabel?: string;
  isVerified?: boolean;
  tags?: string[];
  updatedAt?: string;
}

/** Facts Jupiter reports that other providers do not (stored on the Token row). */
export interface JupFacts {
  launchpad?: string;
  organicScore?: number;
  organicScoreLabel?: string;
  bondingCurvePct?: number;
  traders1h?: number;
  organicBuyers1h?: number;
  jupiterVerified?: boolean;
  holders?: number;
  top10HolderPct?: number;
  mintRevoked?: boolean;
  freezeRevoked?: boolean;
  suspicious?: boolean;
  devBalancePct?: number;
  graduated: boolean;
  firstPoolId?: string;
  firstPoolCreatedAt?: Date;
}

const vol = (s?: JupStats) => (s && (s.buyVolume !== undefined || s.sellVolume !== undefined) ? (s.buyVolume ?? 0) + (s.sellVolume ?? 0) : undefined);

export function jupFacts(t: JupToken): JupFacts {
  const a = t.audit ?? {};
  return {
    launchpad: t.launchpad || undefined,
    organicScore: num(t.organicScore),
    organicScoreLabel: t.organicScoreLabel || undefined,
    bondingCurvePct: t.graduatedPool ? undefined : num(t.bondingCurve),
    traders1h: num(t.stats1h?.numTraders),
    organicBuyers1h: num(t.stats1h?.numOrganicBuyers),
    jupiterVerified: typeof t.isVerified === "boolean" ? t.isVerified : undefined,
    holders: num(t.holderCount),
    top10HolderPct: num(a.topHoldersPercentage),
    mintRevoked: typeof a.mintAuthorityDisabled === "boolean" ? a.mintAuthorityDisabled : undefined,
    freezeRevoked: typeof a.freezeAuthorityDisabled === "boolean" ? a.freezeAuthorityDisabled : undefined,
    suspicious: a.isSus === true ? true : undefined,
    devBalancePct: num(a.devBalancePercentage),
    graduated: !!t.graduatedPool,
    firstPoolId: t.firstPool?.id,
    firstPoolCreatedAt: t.firstPool?.createdAt ? new Date(t.firstPool.createdAt) : undefined,
  };
}

/** Normalise to a MarketSnapshot. Only fields Jupiter actually reports are set. */
export function normalizeJup(t: JupToken): MarketSnapshot | null {
  const address = normalizeAddress("solana", t.id ?? "");
  if (!address) return null;
  const socials = [
    t.twitter ? { type: "twitter", url: t.twitter } : null,
    t.telegram ? { type: "telegram", url: t.telegram } : null,
  ].filter(Boolean) as { type: string; url: string }[];
  const buys1h = num(t.stats1h?.numBuys);
  const sells1h = num(t.stats1h?.numSells);
  return {
    chainId: "solana",
    address,
    name: t.name?.trim() || "?",
    symbol: t.symbol?.trim() || "?",
    logoUrl: t.icon || undefined,
    priceUsd: num(t.usdPrice),
    marketCap: num(t.mcap),
    fdv: num(t.fdv),
    liquidityUsd: num(t.liquidity),
    volume5m: vol(t.stats5m),
    volume1h: vol(t.stats1h),
    volume6h: vol(t.stats6h),
    volume24h: vol(t.stats24h),
    priceChange5m: num(t.stats5m?.priceChange),
    priceChange1h: num(t.stats1h?.priceChange),
    priceChange6h: num(t.stats6h?.priceChange),
    priceChange24h: num(t.stats24h?.priceChange),
    buys5m: num(t.stats5m?.numBuys),
    sells5m: num(t.stats5m?.numSells),
    buys1h,
    sells1h,
    buys24h: num(t.stats24h?.numBuys),
    sells24h: num(t.stats24h?.numSells),
    holders: num(t.holderCount),
    websites: t.website ? [{ label: "Website", url: t.website }] : undefined,
    socials: socials.length ? socials : undefined,
    pairAddress: t.graduatedPool ?? t.firstPool?.id,
    pairCreatedAt: t.firstPool?.createdAt ? new Date(t.firstPool.createdAt) : undefined,
    source: "jupiter",
  };
}

async function get<T>(path: string): Promise<T | null> {
  const b = base();
  try {
    return await fetchJson<T>(`${b.url}${path}`, { headers: b.headers, retries: 1 });
  } catch (e) {
    // The free host may be retired in favour of keyed access: say so instead of a bare 401/403.
    if (e instanceof HttpError && (e.status === 401 || e.status === 403) && !env().JUPITER_API_KEY) {
      throw new Error(`Jupiter rejected keyless access (${e.status}). Get a free key at portal.jup.ag and set JUPITER_API_KEY.`);
    }
    throw e;
  }
}

/** Tokens whose first pool was created most recently (includes launchpad tokens such as pump.fun). */
export async function recentTokens(): Promise<JupToken[]> {
  return (await get<JupToken[]>("/tokens/v2/recent")) ?? [];
}

/** Ranked lists: toptrending | toptraded | toporganicscore over 5m | 1h | 6h | 24h. */
export async function rankedTokens(category: "toptrending" | "toptraded" | "toporganicscore", interval: "5m" | "1h" | "6h" | "24h", limit = 50): Promise<JupToken[]> {
  return (await get<JupToken[]>(`/tokens/v2/${category}/${interval}?limit=${limit}`)) ?? [];
}

/** Search by symbol, name or mint. Comma-separated mints (up to 100) return those tokens. */
export async function searchTokens(query: string): Promise<JupToken[]> {
  return (await get<JupToken[]>(`/tokens/v2/search?query=${encodeURIComponent(query)}`)) ?? [];
}

/** USD prices for up to 50 mints. Tokens without a reliable price are omitted by Jupiter. */
export async function prices(mints: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  for (let i = 0; i < mints.length; i += 50) {
    const res = await get<Record<string, { usdPrice?: number } | null>>(`/price/v3?ids=${mints.slice(i, i + 50).join(",")}`);
    for (const [k, v] of Object.entries(res ?? {})) {
      const p = num(v?.usdPrice);
      if (p !== undefined && p > 0) out.set(k, p);
    }
  }
  return out;
}

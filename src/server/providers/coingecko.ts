import "server-only";
import { fetchJson } from "../http";
import { env } from "@/lib/env";
import { cached } from "../cache";
import { chainFromCoingecko } from "@/lib/chains";
import { normalizeAddress } from "@/lib/address";
import { num } from "@/lib/utils";
import type { MarketSnapshot } from "./types";

/** CoinGecko API — https://docs.coingecko.com (free Demo key recommended). */
function base() {
  const e = env();
  return e.COINGECKO_PLAN === "pro" ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
}
function headers(): Record<string, string> {
  const e = env();
  if (!e.COINGECKO_API_KEY) return {};
  return e.COINGECKO_PLAN === "pro" ? { "x-cg-pro-api-key": e.COINGECKO_API_KEY } : { "x-cg-demo-api-key": e.COINGECKO_API_KEY };
}

interface CgListCoin {
  id: string;
  symbol: string;
  name: string;
  platforms?: Record<string, string | null>;
}
export interface CgMarket {
  id: string;
  symbol: string;
  name: string;
  image?: string;
  current_price?: number | null;
  market_cap?: number | null;
  fully_diluted_valuation?: number | null;
  total_volume?: number | null;
  price_change_percentage_1h_in_currency?: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
}

/** Map CoinGecko id → contract on our supported chains (cached for 24h). */
export async function coinPlatformMap(): Promise<Record<string, { chainId: string; address: string }[]>> {
  return cached("cg:platform-map", 86400, async () => {
    const list = (await fetchJson<CgListCoin[]>(`${base()}/coins/list?include_platform=true`, { headers: headers(), timeoutMs: 60000 })) ?? [];
    const map: Record<string, { chainId: string; address: string }[]> = {};
    for (const c of list) {
      for (const [platform, addr] of Object.entries(c.platforms ?? {})) {
        if (!addr) continue;
        const chain = chainFromCoingecko(platform);
        if (!chain) continue;
        const a = normalizeAddress(chain.id, addr);
        if (a) (map[c.id] ??= []).push({ chainId: chain.id, address: a });
      }
    }
    return map;
  });
}

export function normalizeCgMarkets(markets: CgMarket[], platformMap: Record<string, { chainId: string; address: string }[]>): MarketSnapshot[] {
  const out: MarketSnapshot[] = [];
  for (const m of markets) {
    for (const p of platformMap[m.id] ?? []) {
      out.push({
        chainId: p.chainId,
        address: p.address,
        name: m.name,
        symbol: m.symbol.toUpperCase(),
        logoUrl: m.image,
        // Only fields CoinGecko aggregates across venues; DEX liquidity comes from DEX providers.
        priceChange7d: num(m.price_change_percentage_7d_in_currency),
        marketCap: num(m.market_cap) || undefined,
        fdv: num(m.fully_diluted_valuation),
        source: "coingecko",
      });
    }
  }
  return out;
}

export async function memeMarkets(page = 1): Promise<CgMarket[]> {
  return (
    (await fetchJson<CgMarket[]>(
      `${base()}/coins/markets?vs_currency=usd&category=meme-token&order=volume_desc&per_page=250&page=${page}&price_change_percentage=1h,24h,7d`,
      { headers: headers() },
    )) ?? []
  );
}

export interface CgTrendingCoin {
  id: string;
  name: string;
  symbol: string;
  score?: number;
}
export async function trending(): Promise<CgTrendingCoin[]> {
  const res = await fetchJson<{ coins?: { item: CgTrendingCoin }[] }>(`${base()}/search/trending`, { headers: headers() });
  return (res?.coins ?? []).map((c) => c.item);
}

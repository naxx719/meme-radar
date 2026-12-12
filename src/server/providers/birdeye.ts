import "server-only";
import { fetchJson } from "../http";
import { env } from "@/lib/env";
import { normalizeAddress } from "@/lib/address";
import { num } from "@/lib/utils";
import { ProviderNotConfigured, type DiscoveryCandidate } from "./types";

/** Birdeye Data Services — https://docs.birdeye.so (API key required). */
const BASE = "https://public-api.birdeye.so";
const CHAIN_MAP: Record<string, string> = { solana: "solana", ethereum: "ethereum", base: "base", bsc: "bsc", arbitrum: "arbitrum", polygon: "polygon", avalanche: "avalanche" };

function headers(chainId: string) {
  const key = env().BIRDEYE_API_KEY;
  if (!key) throw new ProviderNotConfigured("Birdeye", "BIRDEYE_API_KEY");
  return { "X-API-KEY": key, "x-chain": CHAIN_MAP[chainId] ?? chainId, accept: "application/json" };
}

export const birdeyeConfigured = () => !!env().BIRDEYE_API_KEY;

interface NewListing {
  address: string;
  symbol?: string;
  name?: string;
  logoURI?: string;
  liquidity?: number;
  liquidityAddedAt?: string;
}

export function normalizeBirdeyeListing(chainId: string, l: NewListing): DiscoveryCandidate | null {
  const address = normalizeAddress(chainId, l.address);
  if (!address) return null;
  return { chainId, address, source: "birdeye-new-listing", name: l.name, symbol: l.symbol, logoUrl: l.logoURI, detail: { liquidity: l.liquidity, liquidityAddedAt: l.liquidityAddedAt } };
}

export async function newListings(chainId = "solana"): Promise<DiscoveryCandidate[]> {
  const res = await fetchJson<{ data?: { items?: NewListing[] } }>(`${BASE}/defi/v2/tokens/new_listing?limit=20&meme_platform_enabled=true`, { headers: headers(chainId) });
  return (res?.data?.items ?? []).map((l) => normalizeBirdeyeListing(chainId, l)).filter((c): c is DiscoveryCandidate => !!c);
}

export interface BirdeyeOverview {
  holders?: number;
  priceUsd?: number;
  marketCap?: number;
  liquidityUsd?: number;
  volume24h?: number;
}

export async function tokenOverview(chainId: string, address: string): Promise<BirdeyeOverview | null> {
  const res = await fetchJson<{ data?: Record<string, unknown> }>(`${BASE}/defi/token_overview?address=${address}`, { headers: headers(chainId), allow404: true });
  const d = res?.data;
  if (!d) return null;
  return { holders: num(d.holder), priceUsd: num(d.price), marketCap: num(d.marketCap ?? d.mc), liquidityUsd: num(d.liquidity), volume24h: num(d.v24hUSD) };
}

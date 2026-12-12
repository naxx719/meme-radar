/** Normalised market snapshot produced by any market provider. */
export interface MarketSnapshot {
  chainId: string; // internal chain id
  address: string; // normalised token address
  name: string;
  symbol: string;
  logoUrl?: string;
  description?: string;
  websites?: { label?: string; url: string }[];
  socials?: { type: string; url: string }[];
  priceUsd?: number;
  marketCap?: number;
  fdv?: number;
  liquidityUsd?: number;
  volume1h?: number;
  volume6h?: number;
  volume24h?: number;
  priceChange1h?: number;
  priceChange6h?: number;
  priceChange24h?: number;
  priceChange7d?: number;
  priceChange5m?: number;
  priceChange15m?: number;
  volume5m?: number;
  buys5m?: number;
  sells5m?: number;
  buys1h?: number;
  sells1h?: number;
  buys24h?: number;
  sells24h?: number;
  holders?: number;
  pairAddress?: string;
  dexId?: string;
  quoteSymbol?: string;
  pairUrl?: string;
  pairCreatedAt?: Date;
  source: string;
}

/** Token candidate found by a discovery source (may lack market data). */
export interface DiscoveryCandidate {
  chainId: string;
  address: string;
  source: string;
  name?: string;
  symbol?: string;
  logoUrl?: string;
  description?: string;
  websites?: { label?: string; url: string }[];
  socials?: { type: string; url: string }[];
  detail?: Record<string, unknown>;
}

export class ProviderNotConfigured extends Error {
  constructor(provider: string, key: string) {
    super(`${provider} is not configured (set ${key})`);
  }
}

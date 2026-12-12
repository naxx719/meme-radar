/** Client-side shapes of API responses (dates arrive as ISO strings). */
export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "INSUFFICIENT_DATA";

export interface Token {
  id: string;
  chainId: string;
  address: string;
  name: string;
  symbol: string;
  logoUrl: string | null;
  priceUsd: number | null;
  marketCap: number | null;
  fdv: number | null;
  liquidityUsd: number | null;
  volume1h: number | null;
  volume24h: number | null;
  priceChange1h: number | null;
  priceChange6h: number | null;
  priceChange24h: number | null;
  priceChange7d: number | null;
  priceChange5m: number | null;
  priceChange15m: number | null;
  volume5m: number | null;
  buys5m: number | null;
  sells5m: number | null;
  buys1h: number | null;
  sells1h: number | null;
  buys24h: number | null;
  sells24h: number | null;
  volumeAccel: number | null;
  holders: number | null;
  top10HolderPct: number | null;
  contractVerified: boolean | null;
  mintRevoked: boolean | null;
  freezeRevoked: boolean | null;
  honeypot: boolean | null;
  lpLockedPct: number | null;
  riskFlags: string[];
  launchedAt: string | null;
  discoveredAt: string;
  discoverySource: string;
  websites: { label?: string; url: string }[];
  socials: { type: string; url: string }[];
  riskLevel: RiskLevel | null;
  riskScore: number | null;
  trendScore: number | null;
  lastMarketUpdateAt: string | null;
  marketSource: string | null;
  priceAtDiscovery: number | null;
  marketCapAtDiscovery: number | null;
  initialLiquidity: number | null;
  sinceDiscoveryPct: number | null;
  isMock: boolean;
  status: string;
  launchpad?: string | null;
  organicScore?: number | null;
  bondingCurvePct?: number | null;
  traders1h?: number | null;
  pairConfirmedAt?: string | null;
  qualityScore?: number | null;
  qualityFlags?: string[];
  marketScore?: number | null;
  socialScore?: number | null;
  trendConfidence?: number | null;
  sparkline?: number[];
  [extra: string]: unknown;
}

export interface SourceStatus {
  id: string;
  label: string;
  configured: boolean;
  state: "ok" | "degraded" | "failing" | "not_configured" | "never_run";
  lastSuccessAt: string | null;
  lastAttemptAt: string | null;
  lastErrorAt: string | null;
  lastError: string | null;
  consecutiveFailures: number;
  lastItemCount: number | null;
}

export interface TrendComponent {
  key: string;
  group?: "market" | "social";
  label: string;
  points: number;
  maxPoints: number;
  hasData: boolean;
  detail: string;
}

export interface RiskFactor {
  code: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  title: string;
  detail: string;
  source: string;
  evidence?: Record<string, unknown>;
}

export interface Statement {
  text: string;
  kind: "FACT" | "ESTIMATE" | "INTERPRETATION";
  refs: string[];
}

/**
 * Data-quality checks for one token (pure, no I/O).
 *
 * The goal is to know how far a token's stored data can be trusted before it is ranked,
 * scored or traded on. Every check reports ok / warn / fail / unknown with the raw values it
 * used. "unknown" never counts as ok or as a failure: it lowers nothing but is shown.
 */
import { normalizeAddress } from "@/lib/address";

export const QUALITY_VERSION = "quality-1.0";
/** Below this score a token's data is treated as unreliable (no trend ranking, no paper entries). */
export const RELIABLE_QUALITY = 0.6;

export interface QualityInput {
  chainId: string;
  address: string;
  priceUsd: number | null;
  liquidityUsd: number | null;
  volume1h: number | null;
  volume24h: number | null;
  buys1h: number | null;
  sells1h: number | null;
  buys24h: number | null;
  sells24h: number | null;
  priceChange1h: number | null;
  launchedAt: Date | null;
  lastMarketUpdateAt: Date | null;
  pairConfirmedAt: Date | null;
  pairsOnChain: number;
  pairsOtherChains: number;
  liquidityPoints24h: number;
  /** Last two recorded price points (newest first) within ~30 min. */
  recentPrices: { ts: Date; price: number }[];
  /** Independent price from a second source, if one was fetched recently. */
  altPrice: { source: string; price: number; at: Date } | null;
  duplicateRows: number; // other rows with the same chain and case-insensitive address
  organicScore: number | null;
  providerSuspicious: boolean | null; // e.g. Jupiter audit isSus
  now: Date;
}

export type CheckStatus = "ok" | "warn" | "fail" | "unknown";
export interface QualityCheck {
  key: string;
  label: string;
  status: CheckStatus;
  detail: string;
  critical?: boolean; // a failure makes the token's data unusable
}
export interface QualityResult {
  score: number;
  reliable: boolean;
  flags: string[];
  checks: QualityCheck[];
}

const usd = (v: number) => (v >= 1000 ? `$${Math.round(v).toLocaleString("en-US")}` : `$${v.toPrecision(3)}`);
const minutes = (from: Date, now: Date) => (now.getTime() - from.getTime()) / 60000;

export function assessQuality(i: QualityInput): QualityResult {
  const c: QualityCheck[] = [];
  const add = (key: string, label: string, status: CheckStatus, detail: string, critical = false) => c.push({ key, label, status, detail, critical });

  // 1. Contract address format for the chain
  const norm = normalizeAddress(i.chainId, i.address);
  add("address", "Contract address", norm === i.address ? "ok" : "fail", norm === i.address ? "Valid address format for this chain" : "Address is not a valid, canonical address for this chain", true);

  // 2. A real trading pair on this chain, confirmed by DexScreener
  if (i.pairConfirmedAt) {
    const age = minutes(i.pairConfirmedAt, i.now);
    add("pair", "Trading pair confirmed", age <= 24 * 60 ? "ok" : "warn", age <= 24 * 60 ? `DexScreener confirmed a pair ${Math.round(age)} min ago` : `Last confirmed ${Math.round(age / 60)}h ago`);
  } else {
    add("pair", "Trading pair confirmed", i.pairsOnChain > 0 ? "warn" : "fail", i.pairsOnChain > 0 ? "Pair known from another provider; not yet confirmed by DexScreener" : "No trading pair confirmed on this chain", i.pairsOnChain === 0);
  }

  // 3. Chain identification
  if (i.pairsOtherChains > 0 && i.pairsOnChain === 0) add("chain", "Chain identification", "fail", `Pairs found only on another chain (${i.pairsOtherChains})`, true);
  else add("chain", "Chain identification", i.pairsOnChain > 0 ? "ok" : "unknown", i.pairsOnChain > 0 ? `${i.pairsOnChain} pair(s) on this chain` : "No stored pairs to compare");

  // 4. Duplicate rows
  add("duplicate", "Duplicate token rows", i.duplicateRows > 0 ? "fail" : "ok", i.duplicateRows > 0 ? `${i.duplicateRows} other row(s) share this address on this chain` : "No duplicates", i.duplicateRows > 0);

  // 5. Freshness
  if (!i.lastMarketUpdateAt) add("fresh", "Market data freshness", "fail", "No market data recorded yet", true);
  else {
    const age = minutes(i.lastMarketUpdateAt, i.now);
    add("fresh", "Market data freshness", age <= 15 ? "ok" : age <= 60 ? "warn" : "fail", `Updated ${Math.round(age)} min ago${age > 15 ? " (stale)" : ""}`);
  }

  // 6. Price present and consistent across sources
  if (i.priceUsd === null || i.priceUsd <= 0) add("price", "Price available", "fail", "No valid price", true);
  else add("price", "Price available", "ok", usd(i.priceUsd));
  if (i.altPrice && i.priceUsd && i.priceUsd > 0 && minutes(i.altPrice.at, i.now) <= 30) {
    const diff = (Math.abs(i.priceUsd - i.altPrice.price) / Math.min(i.priceUsd, i.altPrice.price)) * 100;
    add("priceAgree", "Cross-source price check", diff <= 10 ? "ok" : diff <= 25 ? "warn" : "fail", `${diff.toFixed(1)}% difference vs ${i.altPrice.source} (${usd(i.altPrice.price)})`);
  } else add("priceAgree", "Cross-source price check", "unknown", "No recent second-source price");

  // 7. Abrupt price jump between consecutive recorded points
  if (i.recentPrices.length >= 2 && i.recentPrices[1].price > 0) {
    const r = i.recentPrices[0].price / i.recentPrices[1].price;
    const gapMin = (i.recentPrices[0].ts.getTime() - i.recentPrices[1].ts.getTime()) / 60000;
    const jump = (r >= 5 || r <= 0.2) && gapMin <= 15;
    add("priceJump", "Price continuity", jump ? "warn" : "ok", jump ? `Price moved ×${r.toFixed(2)} within ${Math.max(1, Math.round(gapMin))} min` : "No abrupt jump between recent points");
  } else add("priceJump", "Price continuity", "unknown", "Fewer than two recent price points");

  // 8. Liquidity known
  if (i.liquidityUsd === null) add("liquidity", "Liquidity reported", "fail", "Liquidity unknown", true);
  else add("liquidity", "Liquidity reported", "ok", usd(i.liquidityUsd));

  // 9. Suspicious volume patterns
  const vol: string[] = [];
  let volStatus: CheckStatus = "ok";
  if (i.volume24h !== null && i.liquidityUsd && i.liquidityUsd > 0) {
    const turnover = i.volume24h / i.liquidityUsd;
    if (turnover > 100) {
      volStatus = "fail";
      vol.push(`24h volume is ${Math.round(turnover)}× liquidity`);
    } else if (turnover > 30) {
      volStatus = "warn";
      vol.push(`24h volume is ${Math.round(turnover)}× liquidity`);
    }
  }
  const tx24 = (i.buys24h ?? 0) + (i.sells24h ?? 0);
  if (i.volume24h && tx24 > 0 && tx24 < 50 && i.liquidityUsd && i.volume24h / tx24 > i.liquidityUsd * 0.1) {
    if (volStatus === "ok") volStatus = "warn";
    vol.push(`few, very large trades (${tx24} txns, avg ${usd(i.volume24h / tx24)})`);
  }
  const b = i.buys1h ?? 0;
  const s = i.sells1h ?? 0;
  if (b >= 20 && s >= 20 && Math.abs(b - s) / (b + s) < 0.04 && i.priceChange1h !== null && Math.abs(i.priceChange1h) < 1 && i.volume1h && i.liquidityUsd && i.volume1h > i.liquidityUsd * 0.5) {
    if (volStatus === "ok") volStatus = "warn";
    vol.push("near-identical buy and sell counts with a flat price (possible wash trading)");
  }
  if (i.organicScore !== null && i.organicScore < 20 && (i.volume24h ?? 0) > 50000) {
    if (volStatus === "ok") volStatus = "warn";
    vol.push(`mostly non-organic activity (Jupiter organic score ${Math.round(i.organicScore)})`);
  }
  if (i.volume24h === null) add("volume", "Volume patterns", "unknown", "Volume unknown");
  else add("volume", "Volume patterns", volStatus, vol.length ? vol.join("; ") : "No suspicious pattern detected in the available data");

  // 10. Liquidity history depth
  const ageH = i.launchedAt ? minutes(i.launchedAt, i.now) / 60 : null;
  if (i.liquidityPoints24h >= 6) add("liqHistory", "Liquidity history", "ok", `${i.liquidityPoints24h} points in 24h`);
  else if (ageH !== null && ageH < 1) add("liqHistory", "Liquidity history", "unknown", "Token is under an hour old");
  else add("liqHistory", "Liquidity history", "warn", i.liquidityPoints24h ? `Only ${i.liquidityPoints24h} point(s) in 24h` : "No liquidity history recorded");

  // 11. Provider audit flag
  if (i.providerSuspicious === true) add("audit", "Provider audit", "fail", "Jupiter's token audit marks this token as suspicious", true);
  else add("audit", "Provider audit", i.providerSuspicious === false ? "ok" : "unknown", i.providerSuspicious === false ? "Not marked suspicious by Jupiter" : "Not audited by a provider");

  let score = 1;
  for (const x of c) {
    if (x.status === "fail") score *= x.critical ? 0 : 0.35;
    else if (x.status === "warn") score *= 0.85;
  }
  score = Math.round(score * 100) / 100;
  const flags = c.filter((x) => x.status === "fail" || x.status === "warn").map((x) => `${x.label}: ${x.detail}`);
  return { score, reliable: score >= RELIABLE_QUALITY, flags, checks: c };
}

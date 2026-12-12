import "server-only";
import { prisma } from "../db";
import type { Prisma, Token } from "@/generated/prisma/client";
import type { DiscoveryCandidate, MarketSnapshot } from "../providers/types";
import { IGNORED_SYMBOLS } from "../analysis/mentions";

const MARKET_FIELDS = [
  "priceUsd", "marketCap", "fdv", "liquidityUsd", "volume1h", "volume6h", "volume24h",
  "priceChange1h", "priceChange6h", "priceChange24h", "priceChange7d",
  "buys1h", "sells1h", "buys24h", "sells24h", "holders",
  "priceChange5m", "priceChange15m", "volume5m", "buys5m", "sells5m",
] as const;

const POINT_MIN_INTERVAL_MS = 50_000;

export function discoveryMinLiquidity(): number {
  const n = Number(process.env.DISCOVERY_MIN_LIQUIDITY ?? 1000);
  return Number.isFinite(n) ? n : 1000;
}

/** Quote/major assets are not memecoins: never create token rows for them. */
export function isTrackableSymbol(symbol: string | undefined): boolean {
  if (!symbol) return true;
  return !IGNORED_SYMBOLS.has(symbol.toUpperCase().replace(/^\$/, ""));
}

const isPlaceholder = (v: string | null | undefined) => !v || v === "?" || v.trim() === "";

export interface UpsertOptions {
  allowCreate: boolean;
  discoverySource?: string;
  discoveryDetail?: Record<string, unknown>;
  pairs?: MarketSnapshot[];
  meta?: Partial<DiscoveryCandidate>;
  /** Only fill empty market fields (lower-priority source). */
  fillOnly?: boolean;
  now?: Date;
}

/**
 * Create or update a token from a market snapshot.
 *  - Dedupes on (chainId, normalised address).
 *  - Never overwrites known values with missing ones.
 *  - Appends price/liquidity history (at most one point per ~minute per token).
 */
export async function upsertTokenFromSnapshot(s: MarketSnapshot, opts: UpsertOptions): Promise<{ token: Token; created: boolean } | null> {
  const now = opts.now ?? new Date();
  const existing = await prisma.token.findUnique({ where: { chainId_address: { chainId: s.chainId, address: s.address } } });
  if (!existing && (!opts.allowCreate || !isTrackableSymbol(s.symbol))) return null;

  const market: Record<string, number> = {};
  for (const f of MARKET_FIELDS) {
    const v = s[f];
    if (typeof v === "number" && Number.isFinite(v)) {
      if (opts.fillOnly && existing && existing[f] !== null) continue;
      market[f] = v;
    }
  }
  const hasMarket = market.priceUsd !== undefined || market.liquidityUsd !== undefined;
  // Short-window fields describe "right now": when the primary market source omits them,
  // clear the old value instead of keeping a stale number.
  const cleared: Record<string, null> = {};
  if (hasMarket && !opts.fillOnly && s.source === "dexscreener") {
    for (const f of ["priceChange5m", "volume5m", "buys5m", "sells5m"] as const) if (market[f] === undefined) cleared[f] = null;
  }
  const meta = opts.meta ?? {};
  const websites = s.websites?.length ? s.websites : meta.websites?.length ? meta.websites : undefined;
  const socials = s.socials?.length ? s.socials : meta.socials?.length ? meta.socials : undefined;

  let token: Token;
  let created = false;
  if (!existing) {
    token = await prisma.token.create({
      data: {
        chainId: s.chainId,
        address: s.address,
        name: (meta.name ?? s.name ?? "?").slice(0, 120),
        symbol: (meta.symbol ?? s.symbol ?? "?").slice(0, 32),
        logoUrl: s.logoUrl ?? meta.logoUrl,
        description: (meta.description ?? s.description)?.slice(0, 2000),
        websites: websites as Prisma.InputJsonValue | undefined,
        socials: socials as Prisma.InputJsonValue | undefined,
        verified: true, // created only from DEX-provider data with a validated address
        discoverySource: opts.discoverySource ?? s.source,
        discoveredAt: now,
        launchedAt: s.pairCreatedAt,
        primaryPairAddress: s.pairAddress,
        dexId: s.dexId,
        ...market,
        marketSource: hasMarket ? s.source : null,
        lastMarketUpdateAt: hasMarket ? now : null,
        pairConfirmedAt: s.source === "dexscreener" && s.pairAddress ? now : null,
        priceAtDiscovery: market.priceUsd,
        marketCapAtDiscovery: market.marketCap ?? market.fdv,
        initialLiquidity: market.liquidityUsd,
      },
    });
    created = true;
  } else {
    const data: Prisma.TokenUpdateInput = { ...cleared, ...market };
    // DexScreener only returns pairs that trade on the requested chain: that confirms both
    // the contract address and the chain.
    if (s.source === "dexscreener" && s.pairAddress) data.pairConfirmedAt = now;
    if (hasMarket && !opts.fillOnly) {
      data.marketSource = s.source;
      data.lastMarketUpdateAt = now;
      if (existing.status === "DORMANT" && (market.liquidityUsd ?? 0) >= discoveryMinLiquidity()) data.status = "ACTIVE";
    }
    if (isPlaceholder(existing.name) && s.name) data.name = s.name.slice(0, 120);
    if (isPlaceholder(existing.symbol) && s.symbol) data.symbol = s.symbol.slice(0, 32);
    if (!existing.logoUrl && (s.logoUrl ?? meta.logoUrl)) data.logoUrl = s.logoUrl ?? meta.logoUrl;
    if (!existing.description && (meta.description ?? s.description)) data.description = (meta.description ?? s.description)!.slice(0, 2000);
    if (!existing.websites && websites) data.websites = websites as Prisma.InputJsonValue;
    if (!existing.socials && socials) data.socials = socials as Prisma.InputJsonValue;
    if (s.pairCreatedAt && (!existing.launchedAt || s.pairCreatedAt < existing.launchedAt)) data.launchedAt = s.pairCreatedAt;
    if (s.pairAddress && !opts.fillOnly) {
      data.primaryPairAddress = s.pairAddress;
      data.dexId = s.dexId;
    }
    if (existing.priceAtDiscovery === null && market.priceUsd !== undefined) {
      data.priceAtDiscovery = market.priceUsd;
      data.marketCapAtDiscovery = market.marketCap ?? market.fdv;
      data.initialLiquidity = market.liquidityUsd;
    }
    token = await prisma.token.update({ where: { id: existing.id }, data });
  }

  // History (append-only)
  const lastPointAt = existing?.lastMarketUpdateAt?.getTime() ?? 0;
  if (hasMarket && !opts.fillOnly && (created || now.getTime() - lastPointAt >= POINT_MIN_INTERVAL_MS)) {
    if (market.priceUsd !== undefined) {
      await prisma.tokenPricePoint.create({
        data: { tokenId: token.id, ts: now, priceUsd: market.priceUsd, marketCap: market.marketCap, fdv: market.fdv, volume24h: market.volume24h, volume1h: market.volume1h, source: s.source },
      });
    }
    if (market.liquidityUsd !== undefined) {
      await prisma.tokenLiquidityPoint.create({ data: { tokenId: token.id, ts: now, liquidityUsd: market.liquidityUsd, source: s.source } });
    }
  }

  for (const p of opts.pairs ?? (s.pairAddress ? [s] : [])) {
    if (!p.pairAddress) continue;
    await prisma.pair.upsert({
      where: { chainId_pairAddress: { chainId: p.chainId, pairAddress: p.pairAddress } },
      create: { tokenId: token.id, chainId: p.chainId, pairAddress: p.pairAddress, dexId: p.dexId, quoteSymbol: p.quoteSymbol, url: p.pairUrl, liquidityUsd: p.liquidityUsd, volume24h: p.volume24h, pairCreatedAt: p.pairCreatedAt },
      update: { liquidityUsd: p.liquidityUsd, volume24h: p.volume24h, url: p.pairUrl ?? undefined },
    });
  }

  if (opts.discoverySource) {
    await prisma.discoveryEvent.upsert({
      where: { tokenId_source: { tokenId: token.id, source: opts.discoverySource } },
      create: { tokenId: token.id, source: opts.discoverySource, discoveredAt: now, detail: (opts.discoveryDetail ?? undefined) as Prisma.InputJsonValue | undefined },
      update: {},
    });
  }
  return { token, created };
}

/** Change vs. our own price point closest to `minutes` ago (±window), or null if no such point. */
export async function priceChangeFromHistory(tokenId: string, currentPrice: number, minutes: number, windowMinutes: number, now = new Date()): Promise<number | null> {
  const target = now.getTime() - minutes * 60000;
  const rows = await prisma.$queryRaw<{ priceUsd: number }[]>`
    SELECT "priceUsd" FROM "TokenPricePoint"
    WHERE "tokenId" = ${tokenId} AND ts BETWEEN ${new Date(target - windowMinutes * 60000)} AND ${new Date(target + windowMinutes * 60000)}
    ORDER BY abs(extract(epoch FROM ts) - ${target / 1000}) LIMIT 1`;
  const p = rows[0];
  if (!p || p.priceUsd <= 0) return null;
  return ((currentPrice - p.priceUsd) / p.priceUsd) * 100;
}

/** 7-day change from our own price history (only when ≥7 days of data exist). */
export async function priceChange7dFromHistory(tokenId: string, currentPrice: number, now = new Date()): Promise<number | null> {
  const target = new Date(now.getTime() - 7 * 86400000);
  const p = await prisma.tokenPricePoint.findFirst({
    where: { tokenId, ts: { gte: new Date(target.getTime() - 6 * 3600000), lte: new Date(target.getTime() + 6 * 3600000) } },
    orderBy: { ts: "asc" },
    select: { priceUsd: true },
  });
  if (!p || p.priceUsd <= 0) return null;
  return ((currentPrice - p.priceUsd) / p.priceUsd) * 100;
}

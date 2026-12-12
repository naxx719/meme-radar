import "server-only";
import { prisma } from "../db";
import { computeTrendScore, type TrendInput } from "../analysis/trend";
import type { Prisma } from "@/generated/prisma/client";

interface SocialAgg {
  tokenId: string;
  m1h: bigint;
  m24h: bigint;
  a1h: bigint;
  a24h: bigint;
  sources: bigint;
  total24h: bigint;
}

export async function socialAggregates(tokenIds: string[]): Promise<Map<string, SocialAgg>> {
  if (!tokenIds.length) return new Map();
  const rows = await prisma.$queryRaw<SocialAgg[]>`
    SELECT "tokenId",
      COUNT(*) FILTER (WHERE genuine AND "publishedAt" >= now() - interval '1 hour') AS m1h,
      COUNT(*) FILTER (WHERE genuine) AS m24h,
      COUNT(DISTINCT "authorKey") FILTER (WHERE genuine AND "publishedAt" >= now() - interval '1 hour') AS a1h,
      COUNT(DISTINCT "authorKey") FILTER (WHERE genuine) AS a24h,
      COUNT(DISTINCT source) FILTER (WHERE genuine) AS sources,
      COUNT(*) AS total24h
    FROM "SocialMention"
    WHERE "tokenId" = ANY(${tokenIds}) AND "publishedAt" >= now() - interval '24 hours'
    GROUP BY "tokenId"`;
  return new Map(rows.map((r) => [r.tokenId, r]));
}

async function liquidity6hAgo(tokenIds: string[]): Promise<Map<string, number>> {
  if (!tokenIds.length) return new Map();
  const rows = await prisma.$queryRaw<{ tokenId: string; liquidityUsd: number }[]>`
    SELECT DISTINCT ON ("tokenId") "tokenId", "liquidityUsd"
    FROM "TokenLiquidityPoint"
    WHERE "tokenId" = ANY(${tokenIds}) AND ts BETWEEN now() - interval '7 hours' AND now() - interval '5 hours'
    ORDER BY "tokenId", ts ASC`;
  return new Map(rows.map((r) => [r.tokenId, r.liquidityUsd]));
}

async function holders24hAgo(tokenIds: string[]): Promise<Map<string, number>> {
  if (!tokenIds.length) return new Map();
  const rows = await prisma.$queryRaw<{ tokenId: string; holderCount: number }[]>`
    SELECT DISTINCT ON ("tokenId") "tokenId", "holderCount"
    FROM "TokenHolderSnapshot"
    WHERE "tokenId" = ANY(${tokenIds}) AND "holderCount" IS NOT NULL AND ts BETWEEN now() - interval '30 hours' AND now() - interval '18 hours'
    ORDER BY "tokenId", ts ASC`;
  return new Map(rows.map((r) => [r.tokenId, r.holderCount]));
}

const SOCIAL_SOURCES = ["x", "reddit", "youtube", "telegram", "discord"];

/** Social sources that collected successfully in the last 6 hours (a stale source is not "available"). */
export async function activeSocialSources(): Promise<string[]> {
  const rows = await prisma.dataSourceStatus.findMany({ where: { id: { in: SOCIAL_SOURCES }, configured: true, lastSuccessAt: { gte: new Date(Date.now() - 6 * 3600000) } }, select: { id: true } });
  return rows.map((r) => r.id);
}

export async function socialConfigured(): Promise<boolean> {
  return (await activeSocialSources()).length > 0;
}

/** Median hourly volume from our own snapshots taken 1–24h ago. */
export async function ownVolumeBaselines(tokenIds: string[]) {
  if (!tokenIds.length) return new Map<string, { hourly: number; samples: number; spanHours: number }>();
  const rows = await prisma.$queryRaw<{ tokenId: string; med: number | null; n: bigint; span: number | null }[]>`
    SELECT "tokenId", percentile_cont(0.5) WITHIN GROUP (ORDER BY "volume1h") AS med, COUNT(*) AS n,
      EXTRACT(epoch FROM max(ts) - min(ts)) / 3600 AS span
    FROM (
      SELECT DISTINCT ON ("tokenId", date_trunc('hour', ts)) "tokenId", ts, "volume1h"
      FROM "TokenPricePoint"
      WHERE "tokenId" = ANY(${tokenIds}) AND ts BETWEEN now() - interval '24 hours' AND now() - interval '1 hour' AND "volume1h" IS NOT NULL
      ORDER BY "tokenId", date_trunc('hour', ts), ts DESC
    ) hourly
    GROUP BY "tokenId"`;
  return new Map(rows.filter((r) => r.med !== null).map((r) => [r.tokenId, { hourly: r.med!, samples: Number(r.n), spanHours: r.span ?? 0 }]));
}

/** Bot-pattern measurements per token: author concentration, bursts, new accounts. */
async function socialPatterns(tokenIds: string[]) {
  if (!tokenIds.length) return new Map<string, { topAuthorShare: number | null; burstShare: number | null; newAccountShare: number | null }>();
  const [top, burst, fresh] = await Promise.all([
    prisma.$queryRaw<{ tokenId: string; share: number }[]>`
      SELECT "tokenId", max(n)::float / sum(n) AS share FROM (
        SELECT "tokenId", "authorKey", COUNT(*) AS n FROM "SocialMention"
        WHERE "tokenId" = ANY(${tokenIds}) AND genuine AND "authorKey" IS NOT NULL AND "publishedAt" >= now() - interval '24 hours'
        GROUP BY 1, 2) a GROUP BY 1`,
    prisma.$queryRaw<{ tokenId: string; share: number }[]>`
      SELECT "tokenId", max(n)::float / sum(n) AS share FROM (
        SELECT "tokenId", date_bin('5 minutes', "publishedAt", timestamp '2000-01-01') AS b, COUNT(*) AS n FROM "SocialMention"
        WHERE "tokenId" = ANY(${tokenIds}) AND genuine AND "publishedAt" >= now() - interval '1 hour'
        GROUP BY 1, 2) a GROUP BY 1`,
    prisma.$queryRaw<{ tokenId: string; share: number }[]>`
      SELECT m."tokenId", AVG(CASE WHEN p."authorCreatedAt" > now() - interval '30 days' THEN 1.0 ELSE 0.0 END)::float AS share
      FROM "SocialMention" m JOIN "SocialPost" p ON p.id = m."postId"
      WHERE m."tokenId" = ANY(${tokenIds}) AND m."publishedAt" >= now() - interval '24 hours' AND p."authorCreatedAt" IS NOT NULL
      GROUP BY 1`,
  ]);
  const out = new Map<string, { topAuthorShare: number | null; burstShare: number | null; newAccountShare: number | null }>();
  const get = (id: string) => out.get(id) ?? out.set(id, { topAuthorShare: null, burstShare: null, newAccountShare: null }).get(id)!;
  for (const r of top) get(r.tokenId).topAuthorShare = r.share;
  for (const r of burst) get(r.tokenId).burstShare = r.share;
  for (const r of fresh) get(r.tokenId).newAccountShare = r.share;
  return out;
}

const VOLUME_CHECK_FAILED = (flags: string[]) => flags.some((f) => f.startsWith("Volume patterns:"));

export async function runTrendScores(limit = 600) {
  const since = new Date(Date.now() - 2 * 3600000);
  const mentioned = await prisma.socialMention.findMany({ where: { publishedAt: { gte: new Date(Date.now() - 86400000) }, tokenId: { not: null } }, select: { tokenId: true }, distinct: ["tokenId"], take: 2000 });
  const tokens = await prisma.token.findMany({
    where: { status: "ACTIVE", isMock: false, OR: [{ lastMarketUpdateAt: { gte: since }, volume24h: { gt: 0 } }, { id: { in: mentioned.map((m) => m.tokenId!) } }] },
    orderBy: { volume1h: { sort: "desc", nulls: "last" } },
    take: limit,
  });
  const ids = tokens.map((t) => t.id);
  const [social, liq6, hold24, active, baselines, patterns] = await Promise.all([socialAggregates(ids), liquidity6hAgo(ids), holders24hAgo(ids), activeSocialSources(), ownVolumeBaselines(ids), socialPatterns(ids)]);
  const now = Date.now();
  let scored = 0;
  for (const t of tokens) {
    const s = social.get(t.id);
    const n = (v: bigint | undefined) => (v === undefined ? 0 : Number(v));
    // A token with stored mentions has measured social data even if its source is now idle.
    const socialAvailable = active.length > 0 || !!s;
    const prevLiq = liq6.get(t.id);
    const prevHolders = hold24.get(t.id);
    const pat = patterns.get(t.id);
    const launched = t.launchedAt ?? t.discoveredAt;
    const input: TrendInput = {
      ageHours: launched ? (now - launched.getTime()) / 3600000 : null,
      liquidityUsd: t.liquidityUsd,
      volume1h: t.volume1h,
      volume6h: t.volume6h,
      volume24h: t.volume24h,
      ownBaseline: baselines.get(t.id) ?? null,
      buys1h: t.buys1h,
      sells1h: t.sells1h,
      traders1h: t.traders1h,
      organicScore: t.organicScore,
      priceChange1h: t.priceChange1h,
      liquidityChangePct6h: prevLiq && prevLiq > 0 && t.liquidityUsd !== null ? ((t.liquidityUsd - prevLiq) / prevLiq) * 100 : null,
      holderGrowthPct24h: prevHolders && prevHolders > 0 && t.holders !== null ? ((t.holders - prevHolders) / prevHolders) * 100 : null,
      qualityScore: t.qualityScore,
      suspiciousVolume: VOLUME_CHECK_FAILED(t.qualityFlags),
      socialAvailable,
      socialSourcesActive: active,
      mentions1h: socialAvailable ? n(s?.m1h) : null,
      mentions24h: socialAvailable ? n(s?.m24h) : null,
      uniqueAuthors1h: socialAvailable ? n(s?.a1h) : null,
      uniqueAuthors24h: socialAvailable ? n(s?.a24h) : null,
      uniqueSources24h: socialAvailable ? n(s?.sources) : null,
      totalMentions24hIncludingSpam: socialAvailable ? n(s?.total24h) : null,
      topAuthorShare24h: pat?.topAuthorShare ?? null,
      burstShare1h: pat?.burstShare ?? null,
      newAccountShare24h: pat?.newAccountShare ?? null,
    };
    const r = computeTrendScore(input);
    const delta = Math.abs(r.score - (t.trendScore ?? 0));
    if (r.score >= 10 || delta >= 3)
      await prisma.trendScore.create({
        data: {
          tokenId: t.id,
          score: r.score,
          coverage: r.coverage,
          marketScore: r.marketScore,
          socialScore: r.socialScore,
          confidence: r.confidence,
          components: r.components as unknown as Prisma.InputJsonValue,
          flags: r.flags,
          mentions1h: input.mentions1h ?? 0,
          mentions24h: input.mentions24h ?? 0,
          uniqueAuthors1h: input.uniqueAuthors1h ?? 0,
          uniqueSources24h: input.uniqueSources24h ?? 0,
        },
      });
    await prisma.token.update({ where: { id: t.id }, data: { trendScore: r.score, marketScore: r.marketScore, socialScore: r.socialScore, trendConfidence: r.confidence, trendUpdatedAt: new Date() } });
    scored++;
  }
  return { scored, socialSourcesActive: active };
}

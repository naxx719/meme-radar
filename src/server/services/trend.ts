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

export async function socialConfigured(): Promise<boolean> {
  const n = await prisma.dataSourceStatus.count({ where: { id: { in: ["x", "reddit", "youtube", "telegram", "discord"] }, configured: true, lastSuccessAt: { not: null } } });
  return n > 0;
}

export async function runTrendScores(limit = 600) {
  const since = new Date(Date.now() - 2 * 3600000);
  const mentioned = await prisma.socialMention.findMany({ where: { publishedAt: { gte: new Date(Date.now() - 86400000) }, tokenId: { not: null } }, select: { tokenId: true }, distinct: ["tokenId"], take: 2000 });
  const tokens = await prisma.token.findMany({
    where: { status: "ACTIVE", OR: [{ lastMarketUpdateAt: { gte: since }, volume24h: { gt: 0 } }, { id: { in: mentioned.map((m) => m.tokenId!) } }] },
    orderBy: { volume1h: { sort: "desc", nulls: "last" } },
    take: limit,
  });
  const ids = tokens.map((t) => t.id);
  const [social, liq6, hold24, hasSocial] = await Promise.all([socialAggregates(ids), liquidity6hAgo(ids), holders24hAgo(ids), socialConfigured()]);
  let scored = 0;
  for (const t of tokens) {
    const s = social.get(t.id);
    const n = (v: bigint | undefined) => (v === undefined ? 0 : Number(v));
    const socialAvailable = hasSocial || !!s;
    const prevLiq = liq6.get(t.id);
    const prevHolders = hold24.get(t.id);
    const input: TrendInput = {
      mentions1h: socialAvailable ? n(s?.m1h) : null,
      mentions24h: socialAvailable ? n(s?.m24h) : null,
      uniqueAuthors1h: socialAvailable ? n(s?.a1h) : null,
      uniqueAuthors24h: socialAvailable ? n(s?.a24h) : null,
      uniqueSources24h: socialAvailable ? n(s?.sources) : null,
      totalMentions24hIncludingSpam: socialAvailable ? n(s?.total24h) : null,
      volume1h: t.volume1h,
      volume24h: t.volume24h,
      liquidityUsd: t.liquidityUsd,
      liquidityChangePct6h: prevLiq && prevLiq > 0 && t.liquidityUsd !== null ? ((t.liquidityUsd - prevLiq) / prevLiq) * 100 : null,
      holderGrowthPct24h: prevHolders && prevHolders > 0 && t.holders !== null ? ((t.holders - prevHolders) / prevHolders) * 100 : null,
      priceChange1h: t.priceChange1h,
    };
    const r = computeTrendScore(input);
    // History is kept for meaningful scores and significant changes (keeps the table bounded)
    const delta = Math.abs(r.score - (t.trendScore ?? 0));
    if (r.score >= 10 || delta >= 3) await prisma.trendScore.create({
      data: {
        tokenId: t.id,
        score: r.score,
        coverage: r.coverage,
        components: r.components as unknown as Prisma.InputJsonValue,
        flags: r.flags,
        mentions1h: input.mentions1h ?? 0,
        mentions24h: input.mentions24h ?? 0,
        uniqueAuthors1h: input.uniqueAuthors1h ?? 0,
        uniqueSources24h: input.uniqueSources24h ?? 0,
      },
    });
    await prisma.token.update({ where: { id: t.id }, data: { trendScore: r.score, trendUpdatedAt: new Date() } });
    scored++;
  }
  return { scored };
}

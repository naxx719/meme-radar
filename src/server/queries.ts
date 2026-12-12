import "server-only";
import { prisma } from "./db";
import { env } from "@/lib/env";
import { Prisma, type Token } from "@/generated/prisma/client";
import { approachingMilestone } from "./analysis/milestones";
import { llmStatus } from "./ai/provider";

/** List-friendly token shape sent to the browser. */
export function toTokenDTO<E extends Record<string, unknown> = Record<string, never>>(t: Token, extra: E = {} as E) {
  return {
    id: t.id,
    chainId: t.chainId,
    address: t.address,
    name: t.name,
    symbol: t.symbol,
    logoUrl: t.logoUrl,
    priceUsd: t.priceUsd,
    marketCap: t.marketCap,
    fdv: t.fdv,
    liquidityUsd: t.liquidityUsd,
    volume1h: t.volume1h,
    volume24h: t.volume24h,
    priceChange1h: t.priceChange1h,
    priceChange6h: t.priceChange6h,
    priceChange24h: t.priceChange24h,
    priceChange7d: t.priceChange7d,
    buys24h: t.buys24h,
    sells24h: t.sells24h,
    holders: t.holders,
    launchedAt: t.launchedAt,
    discoveredAt: t.discoveredAt,
    discoverySource: t.discoverySource,
    websites: (t.websites as { label?: string; url: string }[] | null) ?? [],
    socials: (t.socials as { type: string; url: string }[] | null) ?? [],
    riskLevel: t.riskLevel,
    riskScore: t.riskScore,
    trendScore: t.trendScore,
    lastMarketUpdateAt: t.lastMarketUpdateAt,
    marketSource: t.marketSource,
    priceAtDiscovery: t.priceAtDiscovery,
    marketCapAtDiscovery: t.marketCapAtDiscovery,
    initialLiquidity: t.initialLiquidity,
    sinceDiscoveryPct: t.priceUsd != null && t.priceAtDiscovery ? ((t.priceUsd - t.priceAtDiscovery) / t.priceAtDiscovery) * 100 : null,
    isMock: t.isMock,
    status: t.status,
    ...extra,
  };
}
export type TokenDTO = ReturnType<typeof toTokenDTO<Record<string, never>>>;

export function baseWhere(chain?: string | null): Prisma.TokenWhereInput {
  const e = env();
  const chains = chain && e.enabledChains.includes(chain) ? [chain] : e.enabledChains;
  return { chainId: { in: chains }, ...(e.allowMock ? {} : { isMock: false }) };
}

const n = (v: bigint | number | null | undefined) => (v === null || v === undefined ? 0 : Number(v));

/** Hourly price sparkline for the last 24h. */
export async function sparklines(ids: string[]): Promise<Map<string, number[]>> {
  if (!ids.length) return new Map();
  const rows = await prisma.$queryRaw<{ tokenId: string; prices: number[] }[]>`
    SELECT "tokenId", array_agg(p ORDER BY h) AS prices FROM (
      SELECT "tokenId", date_trunc('hour', ts) AS h, AVG("priceUsd") AS p
      FROM "TokenPricePoint" WHERE "tokenId" = ANY(${ids}) AND ts >= now() - interval '24 hours'
      GROUP BY 1, 2) s GROUP BY "tokenId"`;
  return new Map(rows.map((r) => [r.tokenId, r.prices.map(Number)]));
}

async function withSparks(tokens: Token[]) {
  const sp = await sparklines(tokens.map((t) => t.id));
  return tokens.map((t) => toTokenDTO(t, { sparkline: sp.get(t.id) ?? [] }));
}

export async function socialRank(opts: { hours: number; limit: number; chain?: string | null; tokenIds?: string[] }) {
  const e = env();
  const chains = opts.chain && e.enabledChains.includes(opts.chain) ? [opts.chain] : e.enabledChains;
  return prisma.$queryRaw<{ tokenId: string; mentions: bigint; prev: bigint; m1h: bigint; authors: bigint; sources: bigint; sentiment: number | null }[]>`
    SELECT m."tokenId",
      COUNT(*) FILTER (WHERE m."publishedAt" >= now() - make_interval(hours => ${opts.hours})) AS mentions,
      COUNT(*) FILTER (WHERE m."publishedAt" < now() - make_interval(hours => ${opts.hours})) AS prev,
      COUNT(*) FILTER (WHERE m."publishedAt" >= now() - interval '1 hour') AS m1h,
      COUNT(DISTINCT m."authorKey") FILTER (WHERE m."publishedAt" >= now() - make_interval(hours => ${opts.hours})) AS authors,
      COUNT(DISTINCT m.source) FILTER (WHERE m."publishedAt" >= now() - make_interval(hours => ${opts.hours})) AS sources,
      AVG(p.sentiment) FILTER (WHERE m."publishedAt" >= now() - make_interval(hours => ${opts.hours})) AS sentiment
    FROM "SocialMention" m
    JOIN "Token" t ON t.id = m."tokenId"
    JOIN "SocialPost" p ON p.id = m."postId"
    WHERE m.genuine AND m."tokenId" IS NOT NULL AND t."chainId" = ANY(${chains})
      AND m."publishedAt" >= now() - make_interval(hours => ${opts.hours * 2})
      ${opts.tokenIds ? Prisma.sql`AND m."tokenId" = ANY(${opts.tokenIds})` : Prisma.empty}
    GROUP BY m."tokenId"
    HAVING COUNT(*) FILTER (WHERE m."publishedAt" >= now() - make_interval(hours => ${opts.hours})) > 0
    ORDER BY mentions DESC
    LIMIT ${opts.limit}`;
}

async function tokensByIds(ids: string[]) {
  const ts = await prisma.token.findMany({ where: { id: { in: ids } } });
  const m = new Map(ts.map((t) => [t.id, t]));
  return ids.map((id) => m.get(id)).filter((t): t is Token => !!t);
}

export async function getDashboard(chain?: string | null, limit = 10) {
  const where = baseWhere(chain);
  const dayAgo = new Date(Date.now() - 86400000);
  const quality: Prisma.TokenWhereInput = { liquidityUsd: { gte: 10000 }, volume24h: { gte: 10000 } };
  const fresh: Prisma.TokenWhereInput = { lastMarketUpdateAt: { gte: new Date(Date.now() - 2 * 3600000) } };

  const [trending, justDiscovered, recentlyCreated, gainers, losers, volume, liquidity, highRisk, socialRows, milestoneCandidates] = await Promise.all([
    prisma.token.findMany({ where: { ...where, ...fresh, trendScore: { gt: 0 }, liquidityUsd: { gte: 5000 } }, orderBy: { trendScore: "desc" }, take: limit }),
    prisma.token.findMany({ where: { ...where, discoveredAt: { gte: dayAgo } }, orderBy: { discoveredAt: "desc" }, take: limit }),
    prisma.token.findMany({ where: { ...where, launchedAt: { gte: dayAgo, lte: new Date() } }, orderBy: { launchedAt: "desc" }, take: limit }),
    prisma.token.findMany({ where: { ...where, ...quality, ...fresh, priceChange24h: { gt: 0 } }, orderBy: { priceChange24h: "desc" }, take: limit }),
    prisma.token.findMany({ where: { ...where, ...quality, ...fresh, priceChange24h: { lt: 0 } }, orderBy: { priceChange24h: "asc" }, take: limit }),
    prisma.token.findMany({ where: { ...where, ...fresh, volume24h: { not: null } }, orderBy: { volume24h: "desc" }, take: limit }),
    prisma.token.findMany({ where: { ...where, ...fresh, liquidityUsd: { not: null } }, orderBy: { liquidityUsd: "desc" }, take: limit }),
    prisma.token.findMany({ where: { ...where, ...fresh, riskLevel: "HIGH", volume24h: { gte: 1000 } }, orderBy: { volume24h: "desc" }, take: limit }),
    socialRank({ hours: 24, limit: 50, chain }),
    prisma.token.findMany({ where: { ...where, ...fresh, marketCap: { gte: 50000 }, liquidityUsd: { gte: 10000 } }, orderBy: { volume1h: { sort: "desc", nulls: "last" } }, take: 400 }),
  ]);

  const mostDiscussedRows = socialRows.slice(0, limit);
  const attentionRows = [...socialRows]
    .filter((r) => n(r.m1h) >= 3)
    .map((r) => ({ r, accel: (n(r.m1h) + 1) / ((n(r.mentions) - n(r.m1h)) / 23 + 1) }))
    .sort((a, b) => b.accel - a.accel)
    .slice(0, limit);
  const socialTokens = new Map((await tokensByIds([...new Set([...mostDiscussedRows, ...attentionRows.map((a) => a.r)].map((r) => r.tokenId))])).map((t) => [t.id, t]));

  const milestones = milestoneCandidates
    .map((t) => ({ t, m: approachingMilestone(t.marketCap, 15) }))
    .filter((x) => x.m)
    .sort((a, b) => a.m!.pctToGo - b.m!.pctToGo)
    .slice(0, limit);

  const all = [...trending, ...justDiscovered, ...recentlyCreated, ...gainers, ...losers, ...volume, ...liquidity, ...highRisk, ...socialTokens.values(), ...milestones.map((x) => x.t)];
  const sp = await sparklines([...new Set(all.map((t) => t.id))]);
  const dto = (t: Token, extra: Record<string, unknown> = {}) => toTokenDTO(t, { sparkline: sp.get(t.id) ?? [], ...extra });

  const [tracked, discovered24h, highRiskCount, sources, lastDiscovery] = await Promise.all([
    prisma.token.count({ where: { ...where, status: "ACTIVE" } }),
    prisma.token.count({ where: { ...where, discoveredAt: { gte: dayAgo } } }),
    prisma.token.count({ where: { ...where, riskLevel: "HIGH", status: "ACTIVE" } }),
    prisma.dataSourceStatus.findMany({ orderBy: { id: "asc" } }),
    prisma.discoveryEvent.findFirst({ orderBy: { discoveredAt: "desc" }, select: { discoveredAt: true } }),
  ]);

  return {
    generatedAt: new Date(),
    stats: { tracked, discovered24h, highRisk: highRiskCount, lastDiscoveryAt: lastDiscovery?.discoveredAt ?? null },
    sources: sources.map(sourceDTO),
    sections: {
      trending: trending.map((t) => dto(t)),
      justDiscovered: justDiscovered.map((t) => dto(t)),
      recentlyCreated: recentlyCreated.map((t) => dto(t)),
      gainers: gainers.map((t) => dto(t)),
      losers: losers.map((t) => dto(t)),
      volume: volume.map((t) => dto(t)),
      liquidity: liquidity.map((t) => dto(t)),
      highRisk: highRisk.map((t) => dto(t)),
      mostDiscussed: mostDiscussedRows.filter((r) => socialTokens.has(r.tokenId)).map((r) => dto(socialTokens.get(r.tokenId)!, { mentions24h: n(r.mentions), uniqueAuthors24h: n(r.authors), sources24h: n(r.sources) })),
      attention: attentionRows.filter((a) => socialTokens.has(a.r.tokenId)).map((a) => dto(socialTokens.get(a.r.tokenId)!, { mentions1h: n(a.r.m1h), mentions24h: n(a.r.mentions), attentionRatio: Math.round(a.accel * 10) / 10 })),
      milestones: milestones.map((x) => dto(x.t, { nextMilestone: x.m!.milestone, pctToMilestone: x.m!.pctToGo })),
    },
  };
}

export function sourceDTO(s: { id: string; label: string; configured: boolean; lastSuccessAt: Date | null; lastErrorAt: Date | null; lastError: string | null; consecutiveFailures: number; lastItemCount: number | null; lastAttemptAt: Date | null }) {
  const healthy = s.configured && !!s.lastSuccessAt && (!s.lastErrorAt || s.lastSuccessAt >= s.lastErrorAt);
  return {
    id: s.id,
    label: s.label,
    configured: s.configured,
    lastSuccessAt: s.lastSuccessAt,
    lastAttemptAt: s.lastAttemptAt,
    lastErrorAt: s.lastErrorAt,
    lastError: s.lastError,
    consecutiveFailures: s.consecutiveFailures,
    lastItemCount: s.lastItemCount,
    state: !s.configured ? "not_configured" : healthy ? "ok" : s.lastSuccessAt ? "degraded" : "failing",
  };
}

export interface LaunchFilters {
  chain?: string | null;
  maxAgeHours?: number;
  minLiquidity?: number;
  maxLiquidity?: number;
  minMcap?: number;
  maxMcap?: number;
  minVolume?: number;
  risk?: string[];
  sort?: string;
  page?: number;
  pageSize?: number;
}

export async function getNewLaunches(f: LaunchFilters) {
  const since = new Date(Date.now() - (f.maxAgeHours ?? 24) * 3600000);
  const where: Prisma.TokenWhereInput = {
    ...baseWhere(f.chain),
    OR: [{ launchedAt: { gte: since } }, { launchedAt: null, discoveredAt: { gte: since } }],
    ...(f.minLiquidity || f.maxLiquidity ? { liquidityUsd: { ...(f.minLiquidity ? { gte: f.minLiquidity } : {}), ...(f.maxLiquidity ? { lte: f.maxLiquidity } : {}) } } : {}),
    ...(f.minMcap || f.maxMcap ? { marketCap: { ...(f.minMcap ? { gte: f.minMcap } : {}), ...(f.maxMcap ? { lte: f.maxMcap } : {}) } } : {}),
    ...(f.minVolume ? { volume24h: { gte: f.minVolume } } : {}),
    ...(f.risk?.length ? { riskLevel: { in: f.risk as ("LOW" | "MODERATE" | "HIGH" | "INSUFFICIENT_DATA")[] } } : {}),
  };
  const sorts: Record<string, Prisma.TokenOrderByWithRelationInput> = {
    newest: { launchedAt: { sort: "desc", nulls: "last" } },
    discovered: { discoveredAt: "desc" },
    liquidity: { liquidityUsd: { sort: "desc", nulls: "last" } },
    volume: { volume24h: { sort: "desc", nulls: "last" } },
    mcap: { marketCap: { sort: "desc", nulls: "last" } },
    change: { priceChange24h: { sort: "desc", nulls: "last" } },
    trend: { trendScore: { sort: "desc", nulls: "last" } },
  };
  const pageSize = Math.min(100, f.pageSize ?? 50);
  const page = Math.max(1, f.page ?? 1);
  const [total, tokens] = await Promise.all([
    prisma.token.count({ where }),
    prisma.token.findMany({ where, orderBy: sorts[f.sort ?? "newest"] ?? sorts.newest, skip: (page - 1) * pageSize, take: pageSize, include: { discoveries: { select: { source: true, discoveredAt: true } } } }),
  ]);
  const sp = await sparklines(tokens.map((t) => t.id));
  return {
    total,
    page,
    pageSize,
    items: tokens.map((t) => toTokenDTO(t, { sparkline: sp.get(t.id) ?? [], discoveries: t.discoveries })),
  };
}

export async function getTrendingEarly(chain?: string | null, limit = 50) {
  const tokens = await prisma.token.findMany({
    where: { ...baseWhere(chain), trendScore: { gt: 0 }, trendUpdatedAt: { gte: new Date(Date.now() - 2 * 3600000) } },
    orderBy: { trendScore: "desc" },
    take: limit,
  });
  const ids = tokens.map((t) => t.id);
  const [latest, history, social] = await Promise.all([
    prisma.$queryRaw<{ tokenId: string; components: unknown; flags: string[]; coverage: number; mentions1h: number; mentions24h: number; uniqueAuthors1h: number; uniqueSources24h: number; ts: Date }[]>`
      SELECT DISTINCT ON ("tokenId") "tokenId", components, flags, coverage, "mentions1h", "mentions24h", "uniqueAuthors1h", "uniqueSources24h", ts
      FROM "TrendScore" WHERE "tokenId" = ANY(${ids}) ORDER BY "tokenId", ts DESC`,
    prisma.$queryRaw<{ tokenId: string; scores: number[] }[]>`
      SELECT "tokenId", array_agg(score ORDER BY ts) AS scores FROM "TrendScore"
      WHERE "tokenId" = ANY(${ids}) AND ts >= now() - interval '24 hours' GROUP BY "tokenId"`,
    prisma.dataSourceStatus.count({ where: { id: { in: ["x", "reddit", "youtube", "telegram", "discord"] }, configured: true, lastSuccessAt: { not: null } } }),
  ]);
  const lm = new Map(latest.map((l) => [l.tokenId, l]));
  const hm = new Map(history.map((h) => [h.tokenId, h.scores]));
  const sp = await sparklines(ids);
  return {
    socialSourcesActive: social,
    items: tokens.map((t) => {
      const l = lm.get(t.id);
      return toTokenDTO(t, {
        sparkline: sp.get(t.id) ?? [],
        trendHistory: hm.get(t.id) ?? [],
        trend: l ? { components: l.components, flags: l.flags, coverage: l.coverage, mentions1h: l.mentions1h, mentions24h: l.mentions24h, uniqueAuthors1h: l.uniqueAuthors1h, uniqueSources24h: l.uniqueSources24h, at: l.ts } : null,
      });
    }),
  };
}

export async function getSocial(opts: { chain?: string | null; source?: string | null; tokenId?: string | null }) {
  const [topRows, timeline, sentiment, emerging, sources, posts, news] = await Promise.all([
    socialRank({ hours: 24, limit: 30, chain: opts.chain }),
    prisma.$queryRaw<{ h: Date; source: string; n: bigint }[]>`
      SELECT date_trunc('hour', "publishedAt") AS h, source::text AS source, COUNT(*) AS n
      FROM "SocialMention" WHERE genuine AND "publishedAt" >= now() - interval '48 hours'
      ${opts.tokenId ? Prisma.sql`AND "tokenId" = ${opts.tokenId}` : Prisma.empty}
      GROUP BY 1, 2 ORDER BY 1`,
    prisma.$queryRaw<{ label: string; n: bigint }[]>`
      SELECT p."sentimentLabel" AS label, COUNT(*) AS n FROM "SocialPost" p
      WHERE p."publishedAt" >= now() - interval '24 hours' AND NOT p."isDuplicate" AND p."spamScore" < 0.6
      GROUP BY 1`,
    prisma.$queryRaw<{ symbol: string; mentions: bigint; authors: bigint; first: Date }[]>`
      SELECT symbol, COUNT(*) AS mentions, COUNT(DISTINCT "authorKey") AS authors, MIN("publishedAt") AS first
      FROM "SocialMention" WHERE "matchType" = 'UNRESOLVED' AND genuine AND "publishedAt" >= now() - interval '24 hours'
      GROUP BY symbol ORDER BY authors DESC, mentions DESC LIMIT 20`,
    prisma.dataSourceStatus.findMany({ where: { id: { in: ["x", "reddit", "youtube", "telegram", "discord"] } } }),
    prisma.socialPost.findMany({
      where: {
        publishedAt: { gte: new Date(Date.now() - 48 * 3600000) },
        ...(opts.source ? { source: opts.source as never } : {}),
        ...(opts.tokenId ? { mentions: { some: { tokenId: opts.tokenId } } } : {}),
      },
      orderBy: [{ publishedAt: "desc" }],
      take: 60,
      include: { mentions: { include: { token: { select: { id: true, symbol: true, chainId: true, address: true, logoUrl: true } } } } },
    }),
    prisma.newsArticle.findMany({ where: { duplicateOfId: null, publishedAt: { gte: new Date(Date.now() - 48 * 3600000) }, credibility: { gte: 0.5 } }, orderBy: [{ duplicateCount: "desc" }, { publishedAt: "desc" }], take: 8 }),
  ]);
  const tokens = new Map((await tokensByIds(topRows.map((r) => r.tokenId))).map((t) => [t.id, t]));
  const top = topRows
    .filter((r) => tokens.has(r.tokenId))
    .map((r) => {
      const prev = n(r.prev);
      const cur = n(r.mentions);
      return toTokenDTO(tokens.get(r.tokenId)!, {
        mentions24h: cur,
        mentionsPrev24h: prev,
        mentionGrowthPct: prev > 0 ? ((cur - prev) / prev) * 100 : null,
        mentions1h: n(r.m1h),
        uniqueAuthors24h: n(r.authors),
        sources24h: n(r.sources),
        avgSentiment: r.sentiment === null ? null : Math.round(Number(r.sentiment) * 100) / 100,
        attentionRatio: Math.round(((n(r.m1h) + 1) / ((cur - n(r.m1h)) / 23 + 1)) * 10) / 10,
      });
    });
  const fastest = [...top].filter((t) => (t.mentions1h as number) >= 3).sort((a, b) => (b.attentionRatio as number) - (a.attentionRatio as number)).slice(0, 10);
  return {
    sources: sources.map(sourceDTO),
    top,
    fastest,
    timeline: timeline.map((t) => ({ h: t.h, source: t.source, n: n(t.n) })),
    sentiment: Object.fromEntries(sentiment.map((s) => [s.label ?? "unknown", n(s.n)])),
    emerging: emerging.map((e) => ({ symbol: e.symbol, mentions: n(e.mentions), authors: n(e.authors), firstSeen: e.first })),
    posts: posts.map((p) => ({
      id: p.id,
      source: p.source,
      url: p.url,
      channel: p.channel,
      author: p.author,
      title: p.title,
      text: p.text.slice(0, 600),
      publishedAt: p.publishedAt,
      engagement: { likes: p.likes, comments: p.comments, shares: p.shares, views: p.views, score: p.engagementScore },
      sentiment: p.sentiment,
      sentimentLabel: p.sentimentLabel,
      sentimentMethod: p.sentimentMethod,
      isDuplicate: p.isDuplicate,
      spamScore: p.spamScore,
      spamReasons: p.spamReasons,
      tokens: p.mentions.filter((m) => m.token).map((m) => ({ ...m.token!, matchType: m.matchType, confidence: m.confidence })),
      unresolved: p.mentions.filter((m) => !m.token).map((m) => m.symbol),
    })),
    news,
  };
}

export async function getNews(opts: { category?: string | null; tokenId?: string | null; q?: string | null; includeDuplicates?: boolean; page?: number }) {
  const pageSize = 40;
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.NewsArticleWhereInput = {
    ...(opts.includeDuplicates ? {} : { duplicateOfId: null }),
    ...(opts.category ? { category: opts.category as never } : {}),
    ...(opts.tokenId ? { tokens: { some: { tokenId: opts.tokenId } } } : {}),
    ...(opts.q ? { OR: [{ title: { contains: opts.q, mode: "insensitive" } }, { summary: { contains: opts.q, mode: "insensitive" } }] } : {}),
  };
  const [total, items, counts, sources] = await Promise.all([
    prisma.newsArticle.count({ where }),
    prisma.newsArticle.findMany({ where, orderBy: { publishedAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { tokens: { include: { token: { select: { id: true, symbol: true, name: true, chainId: true, address: true, logoUrl: true } } } } } }),
    prisma.newsArticle.groupBy({ by: ["category"], where: { duplicateOfId: null, publishedAt: { gte: new Date(Date.now() - 7 * 86400000) } }, _count: { _all: true } }),
    prisma.dataSourceStatus.findMany({ where: { id: { in: ["rss", "cryptopanic", "anthropic"] } } }),
  ]);
  return {
    total,
    page,
    pageSize,
    categoryCounts: Object.fromEntries(counts.map((c) => [c.category, c._count._all])),
    sources: sources.map(sourceDTO),
    ai: llmStatus(),
    items: items.map((a) => ({ ...a, tokens: a.tokens.map((l) => ({ ...l.token, matchType: l.matchType })) })),
  };
}

export async function getRiskOverview(opts: { chain?: string | null; level?: string | null; page?: number }) {
  const where: Prisma.TokenWhereInput = { ...baseWhere(opts.chain), status: "ACTIVE", riskLevel: opts.level ? (opts.level as never) : { not: null } };
  const pageSize = 50;
  const page = Math.max(1, opts.page ?? 1);
  const [counts, tokens, total] = await Promise.all([
    prisma.token.groupBy({ by: ["riskLevel"], where: { ...baseWhere(opts.chain), status: "ACTIVE" }, _count: { _all: true } }),
    prisma.token.findMany({ where, orderBy: [{ riskScore: { sort: "desc", nulls: "last" } }, { volume24h: { sort: "desc", nulls: "last" } }], skip: (page - 1) * pageSize, take: pageSize }),
    prisma.token.count({ where }),
  ]);
  const ids = tokens.map((t) => t.id);
  const latest = await prisma.$queryRaw<{ tokenId: string; factors: { severity: string; title: string }[]; coverage: number }[]>`
    SELECT DISTINCT ON ("tokenId") "tokenId", factors, coverage FROM "RiskAssessment"
    WHERE "tokenId" = ANY(${ids}) ORDER BY "tokenId", "createdAt" DESC`;
  const lm = new Map(latest.map((l) => [l.tokenId, l]));
  return {
    counts: Object.fromEntries(counts.map((c) => [c.riskLevel ?? "UNASSESSED", c._count._all])),
    total,
    page,
    pageSize,
    items: tokens.map((t) => toTokenDTO(t, { topFactors: (lm.get(t.id)?.factors ?? []).slice(0, 3), riskCoverage: lm.get(t.id)?.coverage ?? null })),
  };
}

/** Stored as { groups, summary } (older rows may hold a bare array). */
function riskChecks(raw: unknown): { checks: unknown[]; summary: string | null } {
  if (Array.isArray(raw)) return { checks: raw, summary: null };
  const o = (raw ?? {}) as { groups?: unknown[]; summary?: string };
  return { checks: Array.isArray(o.groups) ? o.groups : [], summary: o.summary ?? null };
}

export async function getTokenDetail(chainId: string, address: string) {
  const token = await prisma.token.findUnique({ where: { chainId_address: { chainId, address } }, include: { pairs: { orderBy: { liquidityUsd: { sort: "desc", nulls: "last" } }, take: 10 }, discoveries: { orderBy: { discoveredAt: "asc" } } } });
  if (!token) return null;
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const [prices, liquidity, holders, risk, riskHistory, security, analysis, trend, trendHistory, posts, news, mentionTimeline] = await Promise.all([
    prisma.$queryRaw<{ t: Date; p: number; mc: number | null; v: number | null }[]>`
      SELECT date_trunc('minute', ts) - (EXTRACT(minute FROM ts)::int % 5) * interval '1 minute' AS t,
        AVG("priceUsd") AS p, AVG("marketCap") AS mc, MAX("volume1h") AS v
      FROM "TokenPricePoint" WHERE "tokenId" = ${token.id} AND ts >= ${weekAgo} GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<{ t: Date; l: number }[]>`
      SELECT date_trunc('hour', ts) AS t, AVG("liquidityUsd") AS l FROM "TokenLiquidityPoint"
      WHERE "tokenId" = ${token.id} AND ts >= ${weekAgo} GROUP BY 1 ORDER BY 1`,
    prisma.tokenHolderSnapshot.findMany({ where: { tokenId: token.id }, orderBy: { ts: "asc" }, take: 500, select: { ts: true, holderCount: true, top10Pct: true, topHolderPct: true, source: true } }),
    prisma.riskAssessment.findFirst({ where: { tokenId: token.id }, orderBy: { createdAt: "desc" } }),
    prisma.riskAssessment.findMany({ where: { tokenId: token.id }, orderBy: { createdAt: "desc" }, take: 30, select: { createdAt: true, level: true, score: true } }),
    prisma.$queryRaw<{ provider: string; fetchedAt: Date; ok: boolean; error: string | null }[]>`
      SELECT DISTINCT ON (provider) provider, "fetchedAt", ok, error FROM "SecurityReport"
      WHERE "tokenId" = ${token.id} ORDER BY provider, "fetchedAt" DESC`,
    prisma.aiAnalysis.findFirst({ where: { tokenId: token.id }, orderBy: { createdAt: "desc" }, select: { id: true, createdAt: true, provider: true, model: true, status: true, error: true, sections: true, trigger: true } }),
    prisma.trendScore.findFirst({ where: { tokenId: token.id }, orderBy: { ts: "desc" } }),
    prisma.trendScore.findMany({ where: { tokenId: token.id, ts: { gte: weekAgo } }, orderBy: { ts: "asc" }, select: { ts: true, score: true } }),
    prisma.socialMention.findMany({ where: { tokenId: token.id }, orderBy: { publishedAt: "desc" }, take: 30, include: { post: true } }),
    prisma.newsTokenLink.findMany({ where: { tokenId: token.id }, include: { article: true }, orderBy: { article: { publishedAt: "desc" } }, take: 15 }),
    prisma.$queryRaw<{ h: Date; genuine: bigint; filtered: bigint }[]>`
      SELECT date_trunc('hour', "publishedAt") AS h, COUNT(*) FILTER (WHERE genuine) AS genuine, COUNT(*) FILTER (WHERE NOT genuine) AS filtered
      FROM "SocialMention" WHERE "tokenId" = ${token.id} AND "publishedAt" >= now() - interval '72 hours' GROUP BY 1 ORDER BY 1`,
  ]);
  const staleMinutes = token.lastMarketUpdateAt ? (Date.now() - token.lastMarketUpdateAt.getTime()) / 60000 : null;
  return {
    token: toTokenDTO(token, { description: token.description, coingeckoId: token.coingeckoId, primaryPairAddress: token.primaryPairAddress, dexId: token.dexId, verified: token.verified, holdersCheckedAt: token.holdersCheckedAt, securityCheckedAt: token.securityCheckedAt, riskUpdatedAt: token.riskUpdatedAt, trendUpdatedAt: token.trendUpdatedAt, lastAnalyzedAt: token.lastAnalyzedAt, buys1h: token.buys1h, sells1h: token.sells1h, volume6h: token.volume6h }),
    stale: staleMinutes === null ? "no_data" : staleMinutes > 30 ? "stale" : "fresh",
    milestone: approachingMilestone(token.marketCap, 100),
    pairs: token.pairs,
    discoveries: token.discoveries,
    history: {
      price: prices.map((p) => ({ t: p.t, p: Number(p.p), mc: p.mc === null ? null : Number(p.mc), v: p.v === null ? null : Number(p.v) })),
      liquidity: liquidity.map((l) => ({ t: l.t, l: Number(l.l) })),
      holders,
      trend: trendHistory,
      risk: riskHistory,
      mentions: mentionTimeline.map((m) => ({ h: m.h, genuine: n(m.genuine), filtered: n(m.filtered) })),
    },
    risk: risk ? { level: risk.level, score: risk.score, coverage: risk.coverage, factors: risk.factors, ...riskChecks(risk.checks), createdAt: risk.createdAt, engineVersion: risk.engineVersion } : null,
    security,
    analysis,
    ai: llmStatus(),
    trend: trend ? { score: trend.score, coverage: trend.coverage, components: trend.components, flags: trend.flags, ts: trend.ts } : null,
    posts: posts.map((m) => ({ id: m.post.id, source: m.post.source, url: m.post.url, author: m.post.author, channel: m.post.channel, text: m.post.text.slice(0, 500), publishedAt: m.post.publishedAt, sentimentLabel: m.post.sentimentLabel, sentimentMethod: m.post.sentimentMethod, genuine: m.genuine, spamReasons: m.post.spamReasons, matchType: m.matchType, confidence: m.confidence, engagement: m.post.engagementScore })),
    news: news.map((l) => ({ ...l.article, matchType: l.matchType })),
  };
}

export async function searchTokens(q: string, limit = 12) {
  const term = q.trim().replace(/^\$/, "");
  if (!term) return [];
  const where = baseWhere();
  const tokens = await prisma.token.findMany({
    where: {
      ...where,
      OR: [{ address: term }, { address: term.toLowerCase() }, { symbol: { equals: term, mode: "insensitive" } }, { symbol: { startsWith: term, mode: "insensitive" } }, { name: { contains: term, mode: "insensitive" } }],
    },
    orderBy: [{ liquidityUsd: { sort: "desc", nulls: "last" } }],
    take: limit,
  });
  return tokens.map((t) => toTokenDTO(t));
}

export async function exploreTokens(opts: { q?: string | null; chain?: string | null; sort?: string; dir?: "asc" | "desc"; page?: number; minLiquidity?: number; risk?: string | null }) {
  const pageSize = 50;
  const page = Math.max(1, opts.page ?? 1);
  const term = opts.q?.trim().replace(/^\$/, "");
  const where: Prisma.TokenWhereInput = {
    ...baseWhere(opts.chain),
    ...(term ? { OR: [{ address: term }, { address: term.toLowerCase() }, { symbol: { contains: term, mode: "insensitive" } }, { name: { contains: term, mode: "insensitive" } }] } : {}),
    ...(opts.minLiquidity ? { liquidityUsd: { gte: opts.minLiquidity } } : {}),
    ...(opts.risk ? { riskLevel: opts.risk as never } : {}),
  };
  const allowed = ["volume24h", "liquidityUsd", "marketCap", "fdv", "priceChange1h", "priceChange24h", "priceChange7d", "trendScore", "discoveredAt", "launchedAt", "holders", "riskScore"];
  const sort = allowed.includes(opts.sort ?? "") ? opts.sort! : "volume24h";
  const [total, tokens] = await Promise.all([
    prisma.token.count({ where }),
    prisma.token.findMany({ where, orderBy: { [sort]: { sort: opts.dir ?? "desc", nulls: "last" } }, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  return { total, page, pageSize, items: await withSparks(tokens) };
}

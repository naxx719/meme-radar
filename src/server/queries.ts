import "server-only";
import { prisma } from "./db";
import { integrationStatus } from "./services/integrations";
import { env } from "@/lib/env";
import { Prisma, type Token } from "@/generated/prisma/client";
import { approachingMilestone } from "./analysis/milestones";
import { llmStatus } from "./ai/provider";
import { aggregateNarratives, negativeTerms, type NarrativeInput } from "./analysis/narratives";

const NEG_QUERY_TERMS = ["rug", "scam", "exploit", "hack", "drain", "phishing", "honeypot", "fraud", "stolen"];

/** Short-window figures (5m/15m) are only meaningful while market data is fresh. */
const SHORT_WINDOW_MAX_AGE_MS = 20 * 60000;

/** Last hour's volume vs. the average hour of the preceding 23h (null when not computable). */
export function volumeAcceleration(volume1h: number | null, volume24h: number | null): number | null {
  if (volume1h === null || volume24h === null) return null;
  const base = (volume24h - volume1h) / 23;
  if (base <= 0) return null;
  return Math.round((volume1h / base) * 10) / 10;
}

/** List-friendly token shape sent to the browser. */
export function toTokenDTO<E extends Record<string, unknown> = Record<string, never>>(t: Token, extra: E = {} as E) {
  const shortFresh = !!t.lastMarketUpdateAt && Date.now() - t.lastMarketUpdateAt.getTime() <= SHORT_WINDOW_MAX_AGE_MS;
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
    priceChange5m: shortFresh ? t.priceChange5m : null,
    priceChange15m: shortFresh ? t.priceChange15m : null,
    volume5m: shortFresh ? t.volume5m : null,
    buys5m: shortFresh ? t.buys5m : null,
    sells5m: shortFresh ? t.sells5m : null,
    buys1h: t.buys1h,
    sells1h: t.sells1h,
    buys24h: t.buys24h,
    sells24h: t.sells24h,
    volumeAccel: volumeAcceleration(t.volume1h, t.volume24h),
    holders: t.holders,
    top10HolderPct: t.top10HolderPct,
    contractVerified: t.contractVerified,
    mintRevoked: t.mintRevoked,
    freezeRevoked: t.freezeRevoked,
    honeypot: t.honeypot,
    lpLockedPct: t.lpLockedPct,
    riskFlags: t.riskFlags,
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
    launchpad: t.launchpad,
    organicScore: t.organicScore,
    bondingCurvePct: t.bondingCurvePct,
    traders1h: t.traders1h,
    pairConfirmedAt: t.pairConfirmedAt,
    qualityScore: t.qualityScore,
    qualityFlags: t.qualityFlags,
    marketScore: t.marketScore,
    socialScore: t.socialScore,
    trendConfidence: t.trendConfidence,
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

/** 15-minute price sparkline for the last 24h, from our own recorded price points. */
export async function sparklines(ids: string[]): Promise<Map<string, number[]>> {
  if (!ids.length) return new Map();
  const rows = await prisma.$queryRaw<{ tokenId: string; prices: number[] }[]>`
    SELECT "tokenId", array_agg(p ORDER BY h) AS prices FROM (
      SELECT "tokenId", date_bin('15 minutes', ts, TIMESTAMP '2000-01-01') AS h, AVG("priceUsd") AS p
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

  const [overviewRow, aiFeed, riskAlerts, paperStrats, lastDecision] = await Promise.all([
    prisma.token.aggregate({ where: { ...where, ...fresh, status: "ACTIVE" }, _sum: { volume24h: true, liquidityUsd: true, volume1h: true }, _count: { _all: true } }),
    prisma.aiAnalysis.findMany({
      where: { status: "OK", token: where },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, createdAt: true, provider: true, model: true, sections: true, token: { select: { id: true, symbol: true, name: true, chainId: true, address: true, logoUrl: true, riskLevel: true } } },
    }),
    prisma.$queryRaw<{ id: string; tokenId: string; createdAt: Date; score: number; factors: { title: string; severity: string; source: string }[] }[]>`
      SELECT r.id, r."tokenId", r."createdAt", r.score, r.factors FROM (
        SELECT ra.*, LAG(ra.level) OVER (PARTITION BY ra."tokenId" ORDER BY ra."createdAt") AS prev
        FROM "RiskAssessment" ra JOIN "Token" t ON t.id = ra."tokenId"
        WHERE ra."createdAt" >= now() - interval '48 hours' AND t."chainId" = ANY(${(where.chainId as { in: string[] }).in}) AND t."isMock" = false
      ) r WHERE r.level = 'HIGH' AND (r.prev IS NULL OR r.prev <> 'HIGH') AND r."createdAt" >= now() - interval '24 hours'
      ORDER BY r."createdAt" DESC LIMIT 12`,
    prisma.paperStrategy.findMany({ select: { id: true, name: true, startingBalance: true, cash: true, positions: { where: { status: "OPEN" }, select: { quantity: true, lastPrice: true } } } }),
    prisma.paperDecision.findFirst({ where: { action: { in: ["BUY", "SELL"] } }, orderBy: { ts: "desc" }, select: { ts: true, action: true, summary: true, strategy: { select: { name: true } } } }),
  ]);
  const breadth = await prisma.token.groupBy({
    by: ["chainId"],
    where: { ...where, ...quality, ...fresh, priceChange24h: { not: null } },
    _count: { _all: true },
    _avg: { priceChange24h: true },
  });
  const [up, down] = await Promise.all([
    prisma.token.count({ where: { ...where, ...quality, ...fresh, priceChange24h: { gt: 0 } } }),
    prisma.token.count({ where: { ...where, ...quality, ...fresh, priceChange24h: { lt: 0 } } }),
  ]);
  const riskTokens = new Map((await prisma.token.findMany({ where: { id: { in: riskAlerts.map((r) => r.tokenId) } }, select: { id: true, symbol: true, name: true, chainId: true, address: true, logoUrl: true, liquidityUsd: true } })).map((t) => [t.id, t]));
  const paperStart = paperStrats.reduce((a, x) => a + x.startingBalance, 0);
  const paperEquity = paperStrats.reduce((a, x) => a + x.cash + x.positions.reduce((b, p) => b + p.quantity * p.lastPrice, 0), 0);

  return {
    generatedAt: new Date(),
    overview: {
      activeTokens: overviewRow._count._all,
      volume24h: overviewRow._sum.volume24h,
      volume1h: overviewRow._sum.volume1h,
      liquidity: overviewRow._sum.liquidityUsd,
      gainers24h: up,
      losers24h: down,
      byChain: breadth.map((b) => ({ chainId: b.chainId, tokens: b._count._all, avgChange24h: b._avg.priceChange24h })),
    },
    aiFeed: aiFeed.map((a) => ({ id: a.id, createdAt: a.createdAt, provider: a.provider, model: a.model, headline: (a.sections as { headline?: string } | null)?.headline ?? null, warning: ((a.sections as { warningSigns?: { text: string }[] } | null)?.warningSigns ?? [])[0]?.text ?? null, token: a.token })),
    riskAlerts: riskAlerts.filter((r) => riskTokens.has(r.tokenId)).map((r) => ({ id: r.id, createdAt: r.createdAt, score: r.score, factors: (r.factors ?? []).filter((f) => ["critical", "high"].includes(f.severity)).slice(0, 2), token: riskTokens.get(r.tokenId)! })),
    paper: paperStrats.length ? { equity: paperEquity, startingBalance: paperStart, openPositions: paperStrats.reduce((a, x) => a + x.positions.length, 0), lastDecision } : null,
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

/**
 * Discovery overview: per-chain launch counts for the last 24h, and established tokens
 * (launched ≥7 days ago) that are trending — kept separate from new launches.
 */
export async function getDiscoveryOverview(chain?: string | null) {
  const where = baseWhere(chain);
  const dayAgo = new Date(Date.now() - 86400000);
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const fresh = { lastMarketUpdateAt: { gte: new Date(Date.now() - 3 * 3600000) } };
  const [perChain, established, lastRuns] = await Promise.all([
    prisma.token.groupBy({ by: ["chainId"], where: { ...where, OR: [{ launchedAt: { gte: dayAgo } }, { launchedAt: null, discoveredAt: { gte: dayAgo } }] }, _count: { _all: true }, _sum: { volume24h: true, liquidityUsd: true } }),
    prisma.token.findMany({
      where: { ...where, ...fresh, launchedAt: { lt: weekAgo }, liquidityUsd: { gte: 50000 }, volume24h: { gte: 25000 }, OR: [{ trendScore: { gt: 0 } }, { priceChange24h: { not: null } }] },
      orderBy: [{ trendScore: { sort: "desc", nulls: "last" } }, { volume24h: { sort: "desc", nulls: "last" } }],
      take: 12,
    }),
    prisma.$queryRaw<{ job: string; finished: Date }[]>`
      SELECT job, MAX("finishedAt") AS finished FROM "JobRun" WHERE status = 'ok' AND job LIKE 'discovery.%' GROUP BY job`,
  ]);
  const sp = await sparklines(established.map((t) => t.id));
  return {
    chains: env().enabledChains.filter((c) => !chain || c === chain).map((c) => {
      const r = perChain.find((x) => x.chainId === c);
      return { chainId: c, launched24h: r?._count._all ?? 0, volume24h: r?._sum.volume24h ?? null, liquidity: r?._sum.liquidityUsd ?? null };
    }),
    established: established.map((t) => toTokenDTO(t, { sparkline: sp.get(t.id) ?? [] })),
    discoveryRuns: lastRuns.map((r) => ({ job: r.job, finishedAt: r.finished })),
  };
}

export async function getTrendingEarly(chain?: string | null, limit = 50) {
  const fresh = new Date(Date.now() - 2 * 3600000);
  const where: Prisma.TokenWhereInput = {
    ...baseWhere(chain),
    trendScore: { gt: 0 },
    trendUpdatedAt: { gte: fresh },
    // Tokens whose data failed quality checks are not ranked (null = not checked yet).
    OR: [{ qualityScore: { gte: 0.6 } }, { qualityScore: null }],
  };
  const [tokens, excluded] = await Promise.all([
    prisma.token.findMany({ where, orderBy: { trendScore: "desc" }, take: limit }),
    prisma.token.count({ where: { ...baseWhere(chain), trendScore: { gt: 0 }, trendUpdatedAt: { gte: fresh }, qualityScore: { lt: 0.6 } } }),
  ]);
  const ids = tokens.map((t) => t.id);
  const [latest, history, integrations] = await Promise.all([
    prisma.$queryRaw<{ tokenId: string; components: unknown; flags: string[]; coverage: number; marketScore: number | null; socialScore: number | null; confidence: number | null; mentions1h: number; mentions24h: number; uniqueAuthors1h: number; uniqueSources24h: number; ts: Date }[]>`
      SELECT DISTINCT ON ("tokenId") "tokenId", components, flags, coverage, "marketScore", "socialScore", confidence, "mentions1h", "mentions24h", "uniqueAuthors1h", "uniqueSources24h", ts
      FROM "TrendScore" WHERE "tokenId" = ANY(${ids}) ORDER BY "tokenId", ts DESC`,
    prisma.$queryRaw<{ tokenId: string; scores: number[] }[]>`
      SELECT "tokenId", array_agg(score ORDER BY ts) AS scores FROM "TrendScore"
      WHERE "tokenId" = ANY(${ids}) AND ts >= now() - interval '24 hours' GROUP BY "tokenId"`,
    integrationStatus(),
  ]);
  const lm = new Map(latest.map((l) => [l.tokenId, l]));
  const hm = new Map(history.map((h) => [h.tokenId, h.scores]));
  const sp = await sparklines(ids);
  const socialIds = new Set(["x", "reddit", "youtube", "telegram", "discord"]);
  return {
    socialSourcesActive: integrations.filter((i) => socialIds.has(i.id) && i.state === "collecting").length,
    integrations,
    excludedUnreliable: excluded,
    items: tokens.map((t) => {
      const l = lm.get(t.id);
      return toTokenDTO(t, {
        sparkline: sp.get(t.id) ?? [],
        trendHistory: hm.get(t.id) ?? [],
        trend: l ? { components: l.components, flags: l.flags, coverage: l.coverage, marketScore: l.marketScore, socialScore: l.socialScore, confidence: l.confidence, mentions1h: l.mentions1h, mentions24h: l.mentions24h, uniqueAuthors1h: l.uniqueAuthors1h, uniqueSources24h: l.uniqueSources24h, at: l.ts } : null,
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
  const integrations = opts.tokenId ? [] : await integrationStatus();
  return {
    sources: sources.map(sourceDTO),
    integrations,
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
  const [volumeHistory, holderDist, sentimentRows] = await Promise.all([
    prisma.$queryRaw<{ t: Date; v: number | null }[]>`
      SELECT date_trunc('hour', ts) AS t, (ARRAY_AGG("volume1h" ORDER BY ts DESC) FILTER (WHERE "volume1h" IS NOT NULL))[1] AS v
      FROM "TokenPricePoint" WHERE "tokenId" = ${token.id} AND ts >= ${weekAgo} GROUP BY 1 ORDER BY 1`,
    prisma.tokenHolderSnapshot.findFirst({ where: { tokenId: token.id, raw: { not: Prisma.AnyNull } }, orderBy: { ts: "desc" }, select: { ts: true, raw: true, source: true, top10Pct: true, holderCount: true } }),
    prisma.$queryRaw<{ label: string | null; n: bigint }[]>`
      SELECT p."sentimentLabel" AS label, COUNT(*) AS n FROM "SocialMention" m JOIN "SocialPost" p ON p.id = m."postId"
      WHERE m."tokenId" = ${token.id} AND m.genuine AND m."publishedAt" >= ${weekAgo} GROUP BY 1`,
  ]);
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
    token: toTokenDTO(token, { description: token.description, coingeckoId: token.coingeckoId, primaryPairAddress: token.primaryPairAddress, dexId: token.dexId, verified: token.verified, holdersCheckedAt: token.holdersCheckedAt, securityCheckedAt: token.securityCheckedAt, riskUpdatedAt: token.riskUpdatedAt, trendUpdatedAt: token.trendUpdatedAt, lastAnalyzedAt: token.lastAnalyzedAt, volume6h: token.volume6h }),
    stale: staleMinutes === null ? "no_data" : staleMinutes > 30 ? "stale" : "fresh",
    milestone: approachingMilestone(token.marketCap, 100),
    pairs: token.pairs,
    discoveries: token.discoveries,
    history: {
      price: prices.map((p) => ({ t: p.t, p: Number(p.p), mc: p.mc === null ? null : Number(p.mc), v: p.v === null ? null : Number(p.v) })),
      liquidity: liquidity.map((l) => ({ t: l.t, l: Number(l.l) })),
      volume: volumeHistory.filter((v) => v.v !== null).map((v) => ({ t: v.t, v: Number(v.v) })),
      holders,
      trend: trendHistory,
      risk: riskHistory,
      mentions: mentionTimeline.map((m) => ({ h: m.h, genuine: n(m.genuine), filtered: n(m.filtered) })),
    },
    holderDistribution: holderDist ? { ts: holderDist.ts, source: holderDist.source, holderCount: holderDist.holderCount, top10Pct: holderDist.top10Pct, buckets: holderDist.raw as Record<string, number> } : null,
    sentiment7d: Object.fromEntries(sentimentRows.map((r) => [r.label ?? "unknown", n(r.n)])),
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
  const allowed = ["volume24h", "liquidityUsd", "marketCap", "fdv", "priceChange5m", "priceChange15m", "top10HolderPct", "priceChange1h", "priceChange24h", "priceChange7d", "trendScore", "discoveredAt", "launchedAt", "holders", "riskScore"];
  const sort = allowed.includes(opts.sort ?? "") ? opts.sort! : "volume24h";
  const [total, tokens] = await Promise.all([
    prisma.token.count({ where }),
    prisma.token.findMany({ where, orderBy: { [sort]: { sort: opts.dir ?? "desc", nulls: "last" } }, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  return { total, page, pageSize, items: await withSparks(tokens) };
}

/** "verified" here means only that the item came from a news publisher's feed, not that its claims are true. */
export function sourceClass(a: { sourceType: string; credibility: number; misleadingFlags: string[] }): "published" | "unverified" {
  if (["reddit", "x", "youtube", "telegram", "discord"].includes(a.sourceType)) return "unverified";
  if (a.misleadingFlags.length || a.credibility < 0.5) return "unverified";
  return "published";
}

/**
 * Social radar: narratives, influential accounts and negative-news / scam signals.
 * Built only from collected tokens, posts and articles; nothing is inferred without a source.
 */
export async function getSocialRadar(chain?: string | null) {
  const where = baseWhere(chain);
  const since = new Date(Date.now() - 48 * 3600000);
  const daySince = new Date(Date.now() - 86400000);
  const [tokens, posts, news, influencers, negPosts] = await Promise.all([
    prisma.token.findMany({ where: { ...where, OR: [{ launchedAt: { gte: since } }, { launchedAt: null, discoveredAt: { gte: since } }] }, select: { id: true, name: true, symbol: true, launchedAt: true, discoveredAt: true }, take: 5000 }),
    prisma.socialPost.findMany({ where: { publishedAt: { gte: since }, isDuplicate: false, spamScore: { lt: 0.6 } }, select: { id: true, title: true, text: true, publishedAt: true }, take: 5000 }),
    prisma.newsArticle.findMany({ where: { publishedAt: { gte: since }, duplicateOfId: null }, select: { id: true, title: true, summary: true, publishedAt: true, url: true, source: true, sourceType: true, credibility: true, misleadingFlags: true, category: true, tokens: { select: { token: { select: { id: true, symbol: true, chainId: true, address: true } } } } }, orderBy: { publishedAt: "desc" }, take: 2000 }),
    prisma.$queryRaw<{ source: string; author: string; followers: number | null; posts: bigint; tokens: bigint; engagement: number; lastAt: Date; url: string | null }[]>`
      SELECT p.source::text AS source, p.author, MAX(p."authorFollowers") AS followers, COUNT(DISTINCT p.id) AS posts,
        COUNT(DISTINCT m."tokenId") AS tokens, SUM(p."engagementScore") AS engagement, MAX(p."publishedAt") AS "lastAt",
        (ARRAY_AGG(p.url ORDER BY p."publishedAt" DESC))[1] AS url
      FROM "SocialPost" p JOIN "SocialMention" m ON m."postId" = p.id
      WHERE p."publishedAt" >= ${daySince} AND m.genuine AND m."tokenId" IS NOT NULL AND p.author IS NOT NULL
      GROUP BY p.source, p.author
      ORDER BY COALESCE(MAX(p."authorFollowers"), 0) * 0.001 + SUM(p."engagementScore") DESC
      LIMIT 15`,
    prisma.socialPost.findMany({
      where: { publishedAt: { gte: daySince }, isDuplicate: false, spamScore: { lt: 0.6 }, OR: NEG_QUERY_TERMS.map((t) => ({ text: { contains: t, mode: "insensitive" as const } })) },
      orderBy: { engagementScore: "desc" },
      take: 30,
      include: { mentions: { where: { tokenId: { not: null } }, include: { token: { select: { id: true, symbol: true, chainId: true, address: true } } } } },
    }),
  ]);
  const items: NarrativeInput[] = [
    ...tokens.map((t) => ({ id: t.id, text: `${t.name} ${t.symbol}`, at: t.launchedAt ?? t.discoveredAt, kind: "tokens" as const })),
    ...posts.map((p) => ({ id: p.id, text: `${p.title ?? ""} ${p.text}`, at: p.publishedAt, kind: "posts" as const })),
    ...news.map((a) => ({ id: a.id, text: `${a.title} ${a.summary ?? ""}`, at: a.publishedAt, kind: "news" as const })),
  ];
  const narratives = aggregateNarratives(items).slice(0, 12);
  const exampleIds = [...new Set(narratives.flatMap((n) => n.examples.tokenIds.slice(0, 4)))];
  const exampleTokens = new Map((await prisma.token.findMany({ where: { id: { in: exampleIds } }, select: { id: true, symbol: true, chainId: true, address: true, logoUrl: true } })).map((t) => [t.id, t]));

  const warnings = [
    ...news
      .filter((a) => a.publishedAt >= daySince)
      .map((a) => ({ a, terms: negativeTerms(`${a.title} ${a.summary ?? ""}`) }))
      .filter((x) => x.terms.length || x.a.category === "SECURITY_INCIDENT")
      .map(({ a, terms }) => ({
        id: `news:${a.id}`,
        kind: "news" as const,
        sourceClass: sourceClass(a),
        title: a.title,
        url: a.url,
        source: a.source,
        publishedAt: a.publishedAt,
        terms,
        flags: a.misleadingFlags,
        tokens: a.tokens.map((l) => l.token),
      })),
    ...negPosts
      .map((p) => ({ p, terms: negativeTerms(`${p.title ?? ""} ${p.text}`) }))
      .filter((x) => x.terms.length)
      .map(({ p, terms }) => ({
        id: `post:${p.id}`,
        kind: "social" as const,
        sourceClass: "unverified" as const,
        title: (p.title ?? p.text).slice(0, 220),
        url: p.url,
        source: `${p.source.toLowerCase()}${p.channel ? ` · ${p.channel}` : ""}${p.author ? ` · ${p.author}` : ""}`,
        publishedAt: p.publishedAt,
        terms,
        flags: p.spamReasons,
        tokens: p.mentions.map((m) => m.token!).filter(Boolean),
      })),
  ].sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt)).slice(0, 25);

  return {
    narratives: narratives.map((nr) => ({ ...nr, exampleTokens: nr.examples.tokenIds.map((id) => exampleTokens.get(id)).filter(Boolean) })),
    influencers: influencers.map((i) => ({ source: i.source, author: i.author, followers: i.followers, posts: n(i.posts), tokens: n(i.tokens), engagement: Math.round(Number(i.engagement ?? 0)), lastAt: i.lastAt, url: i.url })),
    warnings,
    counts: { tokens: tokens.length, posts: posts.length, news: news.length },
  };
}

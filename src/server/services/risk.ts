import "server-only";
import { prisma } from "../db";
import { assessRisk, contractFacts, RISK_ENGINE_VERSION, type RiskResult } from "../analysis/risk";
import { checkImpersonation } from "../analysis/impersonation";
import { latestSecuritySignals } from "./security";
import type { Prisma, Token } from "@/generated/prisma/client";

export async function socialCounts24h(tokenIds: string[]) {
  if (!tokenIds.length) return new Map<string, { genuine: number; spam: number }>();
  const since = new Date(Date.now() - 86400000);
  const rows = await prisma.socialMention.groupBy({
    by: ["tokenId", "genuine"],
    where: { tokenId: { in: tokenIds }, publishedAt: { gte: since } },
    _count: { _all: true },
  });
  const m = new Map<string, { genuine: number; spam: number }>();
  for (const r of rows) {
    if (!r.tokenId) continue;
    const e = m.get(r.tokenId) ?? { genuine: 0, spam: 0 };
    if (r.genuine) e.genuine += r._count._all;
    else e.spam += r._count._all;
    m.set(r.tokenId, e);
  }
  return m;
}

export async function assessToken(token: Token, social?: { genuine: number; spam: number }): Promise<RiskResult> {
  const [security, liq, holder] = await Promise.all([
    latestSecuritySignals(token.id, token.chainId),
    prisma.tokenLiquidityPoint.findMany({ where: { tokenId: token.id, ts: { gte: new Date(Date.now() - 7 * 3600000) } }, orderBy: { ts: "asc" }, select: { ts: true, liquidityUsd: true } }),
    prisma.tokenHolderSnapshot.findFirst({ where: { tokenId: token.id }, orderBy: { ts: "desc" } }),
  ]);
  const socials = (token.socials as unknown[] | null) ?? [];
  const websites = (token.websites as unknown[] | null) ?? [];
  const result = assessRisk({
    symbol: token.symbol,
    name: token.name,
    launchedAt: token.launchedAt,
    priceUsd: token.priceUsd,
    liquidityUsd: token.liquidityUsd,
    marketCap: token.marketCap,
    fdv: token.fdv,
    volume24h: token.volume24h,
    priceChange1h: token.priceChange1h,
    buys24h: token.buys24h,
    sells24h: token.sells24h,
    hasSocialLinks: token.lastMarketUpdateAt ? socials.length + websites.length > 0 : undefined,
    liquidityHistory: liq,
    holderData: holder ? { holderCount: holder.holderCount, top10Pct: holder.top10Pct, topHolderPct: holder.topHolderPct, source: holder.source } : null,
    security,
    social: social ? { mentions24h: social.genuine, spamMentions24h: social.spam } : null,
    impersonation: checkImpersonation(token),
  });
  result.contract = contractFacts(security, result.factors, holder?.top10Pct);
  return result;
}

/** Persist an assessment. New rows are written when the result changes or every 6h (history). */
export async function saveAssessment(token: Token, r: RiskResult) {
  const last = await prisma.riskAssessment.findFirst({ where: { tokenId: token.id }, orderBy: { createdAt: "desc" }, select: { level: true, score: true, createdAt: true } });
  const changed = !last || last.level !== r.level || last.score !== r.score || Date.now() - last.createdAt.getTime() > 6 * 3600000;
  if (changed) {
    await prisma.riskAssessment.create({
      data: { tokenId: token.id, level: r.level, score: r.score, coverage: r.coverage, factors: r.factors as unknown as Prisma.InputJsonValue, checks: { groups: r.checks, summary: r.summary } as unknown as Prisma.InputJsonValue, engineVersion: RISK_ENGINE_VERSION },
    });
  }
  const c = r.contract;
  await prisma.token.update({
    where: { id: token.id },
    data: {
      riskLevel: r.level,
      riskScore: r.score,
      riskUpdatedAt: new Date(),
      ...(c
        ? { contractVerified: c.contractVerified, mintRevoked: c.mintRevoked, freezeRevoked: c.freezeRevoked, honeypot: c.honeypot, lpLockedPct: c.lpLockedPct, riskFlags: c.riskFlags, ...(c.top10HolderPct !== null ? { top10HolderPct: c.top10HolderPct } : {}) }
        : {}),
    },
  });
  return { changed, previousLevel: last?.level ?? null };
}

export async function runRiskAssessments(limit = 300) {
  const tokens = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Token"
    WHERE status = 'ACTIVE' AND "isMock" = false AND (
      "riskUpdatedAt" IS NULL
      OR "riskUpdatedAt" < GREATEST(COALESCE("lastMarketUpdateAt", 'epoch'), COALESCE("securityCheckedAt", 'epoch'), COALESCE("holdersCheckedAt", 'epoch')) - interval '30 seconds'
      OR "riskUpdatedAt" < now() - interval '6 hours')
    ORDER BY "riskUpdatedAt" ASC NULLS FIRST
    LIMIT ${limit}`;
  if (!tokens.length) return { assessed: 0 };
  const full = await prisma.token.findMany({ where: { id: { in: tokens.map((t) => t.id) } } });
  const social = await socialCounts24h(full.map((t) => t.id));
  let changed = 0;
  for (const t of full) {
    const r = await assessToken(t, social.get(t.id));
    if ((await saveAssessment(t, r)).changed) changed++;
  }
  return { assessed: full.length, changed };
}

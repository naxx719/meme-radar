import "server-only";
import { prisma } from "../db";
import { env } from "@/lib/env";
import type { Prisma } from "@/generated/prisma/client";
import { assessQuality, QUALITY_VERSION } from "../analysis/quality";

/**
 * Data-quality job: runs the checks in analysis/quality.ts for active tokens (least recently
 * checked first) and stores score, flags and the full check list on the token.
 */
export async function runQualityChecks(limit = 600) {
  const now = new Date();
  const tokens = await prisma.token.findMany({
    where: { status: "ACTIVE", isMock: false, chainId: { in: env().enabledChains } },
    orderBy: [{ qualityCheckedAt: { sort: "asc", nulls: "first" } }],
    take: limit,
  });
  if (!tokens.length) return { checked: 0 };
  const ids = tokens.map((t) => t.id);

  const [pairs, liqPoints, prices, dups] = await Promise.all([
    prisma.$queryRaw<{ tokenId: string; same: bigint; other: bigint }[]>`
      SELECT p."tokenId",
        COUNT(*) FILTER (WHERE p."chainId" = t."chainId") AS same,
        COUNT(*) FILTER (WHERE p."chainId" <> t."chainId") AS other
      FROM "Pair" p JOIN "Token" t ON t.id = p."tokenId"
      WHERE p."tokenId" = ANY(${ids}) GROUP BY p."tokenId"`,
    prisma.$queryRaw<{ tokenId: string; n: bigint }[]>`
      SELECT "tokenId", COUNT(*) AS n FROM "TokenLiquidityPoint"
      WHERE "tokenId" = ANY(${ids}) AND ts >= now() - interval '24 hours' GROUP BY "tokenId"`,
    prisma.$queryRaw<{ tokenId: string; ts: Date; priceUsd: number }[]>`
      SELECT "tokenId", ts, "priceUsd" FROM (
        SELECT "tokenId", ts, "priceUsd", row_number() OVER (PARTITION BY "tokenId" ORDER BY ts DESC) AS rn
        FROM "TokenPricePoint" WHERE "tokenId" = ANY(${ids}) AND ts >= now() - interval '30 minutes'
      ) x WHERE rn <= 2`,
    prisma.$queryRaw<{ chainId: string; addr: string; n: bigint }[]>`
      SELECT "chainId", lower(address) AS addr, COUNT(*) AS n FROM "Token"
      GROUP BY 1, 2 HAVING COUNT(*) > 1`,
  ]);
  const pairMap = new Map(pairs.map((p) => [p.tokenId, p]));
  const liqMap = new Map(liqPoints.map((p) => [p.tokenId, Number(p.n)]));
  const priceMap = new Map<string, { ts: Date; price: number }[]>();
  for (const p of prices) {
    const arr = priceMap.get(p.tokenId) ?? [];
    arr.push({ ts: p.ts, price: p.priceUsd });
    priceMap.set(p.tokenId, arr);
  }
  for (const arr of priceMap.values()) arr.sort((a, b) => b.ts.getTime() - a.ts.getTime());
  const dupMap = new Map(dups.map((d) => [`${d.chainId}:${d.addr}`, Number(d.n) - 1]));

  let reliable = 0;
  let unreliable = 0;
  const flagCounts: Record<string, number> = {};
  for (const t of tokens) {
    const detail = (t.qualityDetail as Record<string, unknown> | null) ?? {};
    const jupDetail = detail.jupiter as { suspicious?: boolean | null; priceUsd?: number | null; at?: string } | undefined;
    const p = pairMap.get(t.id);
    const r = assessQuality({
      chainId: t.chainId,
      address: t.address,
      priceUsd: t.priceUsd,
      liquidityUsd: t.liquidityUsd,
      volume1h: t.volume1h,
      volume24h: t.volume24h,
      buys1h: t.buys1h,
      sells1h: t.sells1h,
      buys24h: t.buys24h,
      sells24h: t.sells24h,
      priceChange1h: t.priceChange1h,
      launchedAt: t.launchedAt,
      lastMarketUpdateAt: t.lastMarketUpdateAt,
      pairConfirmedAt: t.pairConfirmedAt,
      pairsOnChain: p ? Number(p.same) : 0,
      pairsOtherChains: p ? Number(p.other) : 0,
      liquidityPoints24h: liqMap.get(t.id) ?? 0,
      recentPrices: priceMap.get(t.id) ?? [],
      // Jupiter's price is independent of DexScreener (the usual market source)
      altPrice: jupDetail?.priceUsd && jupDetail.at && t.marketSource !== "jupiter" ? { source: "Jupiter", price: jupDetail.priceUsd, at: new Date(jupDetail.at) } : null,
      duplicateRows: dupMap.get(`${t.chainId}:${t.address.toLowerCase()}`) ?? 0,
      organicScore: t.organicScore,
      providerSuspicious: jupDetail?.suspicious ?? null,
      now,
    });
    if (r.reliable) reliable++;
    else unreliable++;
    for (const ch of r.checks) if (ch.status === "fail" || ch.status === "warn") flagCounts[ch.key] = (flagCounts[ch.key] ?? 0) + 1;
    await prisma.token.update({
      where: { id: t.id },
      data: {
        qualityScore: r.score,
        qualityFlags: r.flags.slice(0, 8),
        qualityDetail: { ...detail, version: QUALITY_VERSION, checks: r.checks } as unknown as Prisma.InputJsonValue,
        qualityCheckedAt: now,
      },
    });
  }
  return { checked: tokens.length, reliable, unreliable, issues: flagCounts };
}

/** Summary for the status page: how many active tokens pass each check. */
export async function qualitySummary() {
  const rows = await prisma.$queryRaw<{ total: bigint; checked: bigint; reliable: bigint; stale: bigint; unconfirmed: bigint }[]>`
    SELECT COUNT(*) AS total,
      COUNT(*) FILTER (WHERE "qualityCheckedAt" IS NOT NULL) AS checked,
      COUNT(*) FILTER (WHERE "qualityScore" >= 0.6) AS reliable,
      COUNT(*) FILTER (WHERE "lastMarketUpdateAt" IS NULL OR "lastMarketUpdateAt" < now() - interval '15 minutes') AS stale,
      COUNT(*) FILTER (WHERE "pairConfirmedAt" IS NULL) AS unconfirmed
    FROM "Token" WHERE status = 'ACTIVE' AND "isMock" = false`;
  const issues = await prisma.$queryRaw<{ flag: string; n: bigint }[]>`
    SELECT split_part(f, ':', 1) AS flag, COUNT(*) AS n
    FROM "Token", unnest("qualityFlags") AS f
    WHERE status = 'ACTIVE' AND "isMock" = false GROUP BY 1 ORDER BY 2 DESC LIMIT 12`;
  const r = rows[0];
  return {
    total: Number(r?.total ?? 0),
    checked: Number(r?.checked ?? 0),
    reliable: Number(r?.reliable ?? 0),
    stale: Number(r?.stale ?? 0),
    unconfirmedPair: Number(r?.unconfirmed ?? 0),
    issues: issues.map((i) => ({ check: i.flag, tokens: Number(i.n) })),
  };
}

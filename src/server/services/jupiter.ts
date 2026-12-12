import "server-only";
import { prisma } from "../db";
import { env } from "@/lib/env";
import type { Prisma } from "@/generated/prisma/client";
import * as jup from "../providers/jupiter";
import type { JupFacts } from "../providers/jupiter";
import { withSource } from "./sourceStatus";

/**
 * Store Jupiter-only facts on a token. Holder count and top-10 share are current values, so
 * they replace older ones; authority flags only fill gaps (security providers stay primary).
 * Jupiter's own "suspicious" audit flag and dev balance go to qualityDetail.jupiter, which
 * the data-quality job reads and preserves.
 */
export async function applyJupFacts(tokenId: string, f: JupFacts, priceUsd: number | undefined, now = new Date()) {
  const t = await prisma.token.findUnique({ where: { id: tokenId }, select: { mintRevoked: true, freezeRevoked: true, qualityDetail: true } });
  if (!t) return;
  const detail = (t.qualityDetail as Record<string, unknown> | null) ?? {};
  const data: Prisma.TokenUpdateInput = {
    launchpad: f.launchpad ?? undefined,
    organicScore: f.organicScore ?? undefined,
    organicScoreLabel: f.organicScoreLabel ?? undefined,
    bondingCurvePct: f.graduated ? null : f.bondingCurvePct ?? undefined,
    traders1h: f.traders1h ?? undefined,
    organicBuyers1h: f.organicBuyers1h ?? undefined,
    jupiterVerified: f.jupiterVerified ?? undefined,
    jupiterCheckedAt: now,
    qualityDetail: { ...detail, jupiter: { suspicious: f.suspicious ?? null, devBalancePct: f.devBalancePct ?? null, priceUsd: priceUsd ?? null, at: now.toISOString() } } as Prisma.InputJsonValue,
  };
  if (f.holders !== undefined) {
    data.holders = f.holders;
    data.holdersCheckedAt = now;
  }
  if (f.top10HolderPct !== undefined) data.top10HolderPct = f.top10HolderPct;
  if (t.mintRevoked === null && f.mintRevoked !== undefined) data.mintRevoked = f.mintRevoked;
  if (t.freezeRevoked === null && f.freezeRevoked !== undefined) data.freezeRevoked = f.freezeRevoked;
  await prisma.token.update({ where: { id: tokenId }, data });
}

/** Job: refresh Jupiter facts (organic score, traders, holders, audit, price) for active Solana tokens. */
export async function refreshJupiterFacts(limit = 300) {
  if (!env().enabledChains.includes("solana")) return { skipped: "solana not enabled" };
  const tokens = await prisma.token.findMany({
    where: { chainId: "solana", status: "ACTIVE", isMock: false },
    orderBy: [{ jupiterCheckedAt: { sort: "asc", nulls: "first" } }],
    take: limit,
    select: { id: true, address: true },
  });
  const byAddr = new Map(tokens.map((t) => [t.address, t.id]));
  let updated = 0;
  let missing = 0;
  for (let i = 0; i < tokens.length; i += 100) {
    const batch = tokens.slice(i, i + 100).map((t) => t.address);
    const res = await withSource("jupiter", () => jup.searchTokens(batch.join(",")));
    if (!res) break;
    const seen = new Set<string>();
    for (const jt of res) {
      const id = byAddr.get(jt.id);
      if (!id) continue;
      seen.add(jt.id);
      await applyJupFacts(id, jup.jupFacts(jt), jt.usdPrice);
      updated++;
    }
    missing += batch.filter((a) => !seen.has(a)).length;
  }
  // Tokens Jupiter does not return still get a check timestamp so the rotation moves on.
  const now = new Date();
  await prisma.token.updateMany({ where: { id: { in: tokens.map((t) => t.id) }, jupiterCheckedAt: null }, data: { jupiterCheckedAt: now } });
  return { selected: tokens.length, updated, notListed: missing };
}

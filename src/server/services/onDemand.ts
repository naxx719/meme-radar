import "server-only";
import { prisma } from "../db";
import * as ds from "../providers/dexscreener";
import type { Token } from "@/generated/prisma/client";
import { withSource } from "./sourceStatus";
import { upsertTokenFromSnapshot } from "./tokens";
import { resolveCandidates } from "./discovery";
import { scanTokens } from "./security";
import { assessToken, saveAssessment, socialCounts24h } from "./risk";
import { getTokenDetail } from "../queries";

/** Refresh one token now: market data, security (if older than 1h) and risk. */
export async function refreshToken(token: Token) {
  const pairs = await withSource("dexscreener", () => ds.pairsForTokens(token.chainId, [token.address]));
  let marketUpdated = false;
  if (pairs) {
    const entry = ds.aggregateDsPairs(pairs).get(`${token.chainId}:${token.address}`);
    if (entry) {
      await upsertTokenFromSnapshot(entry.snapshot, { allowCreate: false, pairs: entry.pairs });
      marketUpdated = true;
    }
  }
  const fresh = (await prisma.token.findUnique({ where: { id: token.id } }))!;
  if (!fresh.securityCheckedAt || Date.now() - fresh.securityCheckedAt.getTime() > 3600000) await scanTokens([fresh]);
  const social = (await socialCounts24h([fresh.id])).get(fresh.id);
  const risk = await assessToken(fresh, social);
  await saveAssessment(fresh, risk);
  return { ok: true, marketUpdated, marketSourceAvailable: pairs !== null, risk: { level: risk.level, score: risk.score } };
}

/** Risk scanner: track the token if needed (verified via DexScreener), then refresh and return details. */
export async function scanAddress(chainId: string, address: string) {
  let token = await prisma.token.findUnique({ where: { chainId_address: { chainId, address } } });
  if (!token) {
    const stats = await resolveCandidates([{ chainId, address, source: "manual-scan" }], { anyChain: true });
    if (stats.unavailable) return { unavailable: true as const };
    if (!stats.created && !stats.updated) return null;
    token = await prisma.token.findUnique({ where: { chainId_address: { chainId, address } } });
    if (!token) return null;
  }
  await refreshToken(token);
  return getTokenDetail(chainId, address);
}

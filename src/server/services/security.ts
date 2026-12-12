import "server-only";
import { prisma } from "../db";
import { env } from "@/lib/env";
import { getChain } from "@/lib/chains";
import * as sec from "../providers/security";
import { withSource } from "./sourceStatus";
import type { Prisma, Token } from "@/generated/prisma/client";
import type { SecuritySignals } from "../analysis/risk";
import { normalizeGtTokenInfo, type GtTokenInfo } from "../providers/geckoterminal";

/** Fetch security data for the given tokens from every applicable provider. */
export async function scanTokens(tokens: Token[]) {
  const stats = { goplus: 0, rugcheck: 0, honeypot: 0, errors: 0 };
  const store = async (tokenId: string, provider: string, ok: boolean, data?: unknown, error?: string) => {
    await prisma.securityReport.create({ data: { tokenId, provider, ok, data: (data ?? undefined) as Prisma.InputJsonValue | undefined, error } });
  };

  const byChain = new Map<string, Token[]>();
  for (const t of tokens) byChain.set(t.chainId, [...(byChain.get(t.chainId) ?? []), t]);

  for (const [chainId, list] of byChain) {
    const chain = getChain(chainId);
    if (!chain) continue;
    if (chain.isEvm && chain.goplusSupported) {
      const res = await withSource("goplus", () => sec.goplusEvm(chainId, list.map((t) => t.address)), (r) => Object.keys(r).length);
      for (const t of list) {
        if (res === null) continue;
        const r = res[t.address];
        if (r) {
          await store(t.id, "goplus", true, r);
          stats.goplus++;
        } else await store(t.id, "goplus", false, undefined, "token not indexed by GoPlus yet");
      }
      if (chain.honeypotIsSupported) {
        for (const t of list.slice(0, 10)) {
          const r = await withSource("honeypot_is", () => sec.honeypotIs(chainId, t.address), (x) => (x ? 1 : 0));
          if (r) {
            await store(t.id, "honeypot_is", true, r);
            stats.honeypot++;
          }
        }
      }
    } else if (chainId === "solana") {
      const res = await withSource("goplus", () => sec.goplusSolana(list.map((t) => t.address)), (r) => Object.keys(r).length);
      for (const t of list) {
        if (res === null) continue;
        const r = res[t.address];
        if (r) {
          await store(t.id, "goplus", true, r);
          stats.goplus++;
        }
      }
      for (const t of list.slice(0, 15)) {
        const r = await withSource("rugcheck", () => sec.rugcheck(t.address), (x) => (x ? 1 : 0));
        if (r) {
          await store(t.id, "rugcheck", true, r);
          stats.rugcheck++;
        }
      }
    }
    await prisma.token.updateMany({ where: { id: { in: list.map((t) => t.id) } }, data: { securityCheckedAt: new Date() } });
  }
  return stats;
}

export async function runSecurityScan(limit = 30) {
  const now = Date.now();
  const tokens = await prisma.token.findMany({
    where: {
      chainId: { in: env().enabledChains },
      isMock: false,
      status: "ACTIVE",
      OR: [
        { securityCheckedAt: null },
        { securityCheckedAt: { lt: new Date(now - 6 * 3600000) }, discoveredAt: { gte: new Date(now - 3 * 86400000) } },
        { securityCheckedAt: { lt: new Date(now - 48 * 3600000) } },
      ],
    },
    orderBy: [{ securityCheckedAt: { sort: "asc", nulls: "first" } }, { volume24h: { sort: "desc", nulls: "last" } }],
    take: limit,
  });
  if (!tokens.length) return { scanned: 0 };
  const stats = await scanTokens(tokens);
  return { scanned: tokens.length, ...stats };
}

/** Latest successful report per provider (≤ 7 days old), normalised to SecuritySignals. */
export async function latestSecuritySignals(tokenId: string, chainId: string): Promise<SecuritySignals[]> {
  const since = new Date(Date.now() - 7 * 86400000);
  const reports = await prisma.securityReport.findMany({
    where: { tokenId, ok: true, fetchedAt: { gte: since } },
    orderBy: { fetchedAt: "desc" },
  });
  const latest = new Map<string, (typeof reports)[number]>();
  for (const r of reports) if (!latest.has(r.provider)) latest.set(r.provider, r);
  const out: SecuritySignals[] = [];
  for (const r of latest.values()) {
    const at = r.fetchedAt.toISOString();
    const data = r.data as Record<string, unknown> | null;
    if (!data) continue;
    if (r.provider === "goplus") out.push(chainId === "solana" ? sec.normalizeGoPlusSolana(data, at) : sec.normalizeGoPlusEvm(data as sec.GoPlusEvmResult, at));
    else if (r.provider === "rugcheck") out.push(sec.normalizeRugcheck(data as sec.RugcheckSummary, at));
    else if (r.provider === "honeypot_is") out.push(sec.normalizeHoneypotIs(data as sec.HoneypotIsResult, at));
    else if (r.provider === "geckoterminal") {
      const g = data as unknown as GtTokenInfo;
      out.push({ provider: "geckoterminal", fetchedAt: at, mintAuthority: g.mintAuthority, freezeAuthority: g.freezeAuthority, isHoneypot: g.isHoneypot, externalScore: g.gtScore !== undefined ? { name: "GT Score", value: g.gtScore, scale: "0–100, provider-defined (higher = more complete info)" } : undefined });
    }
  }
  return out;
}

export { normalizeGtTokenInfo };

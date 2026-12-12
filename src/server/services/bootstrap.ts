import "server-only";
import { prisma } from "../db";
import { CHAINS } from "@/lib/chains";
import { env } from "@/lib/env";

/** Idempotent reference data: chains (enabled flag follows ENABLED_CHAINS). */
export async function ensureChains() {
  const enabled = new Set(env().enabledChains);
  for (const c of CHAINS) {
    const data = { name: c.name, shortName: c.shortName, isEvm: c.isEvm, evmChainId: c.evmChainId ?? null, dexscreenerId: c.dexscreenerId, geckoterminalId: c.geckoterminalId, coingeckoId: c.coingeckoId ?? null, explorerUrl: c.explorerUrl, nativeSymbol: c.nativeSymbol, enabled: enabled.has(c.id) };
    await prisma.chain.upsert({ where: { id: c.id }, create: { id: c.id, ...data }, update: data });
  }
}

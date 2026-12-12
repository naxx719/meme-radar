import "server-only";
import { prisma } from "../db";
import { log } from "../log";
import { ProviderNotConfigured } from "../providers/types";
import type { Prisma } from "@/generated/prisma/client";

export const SOURCE_LABELS: Record<string, string> = {
  dexscreener: "DexScreener",
  geckoterminal: "GeckoTerminal",
  jupiter: "Jupiter (Solana)",
  coingecko: "CoinGecko",
  birdeye: "Birdeye",
  goplus: "GoPlus Security",
  rugcheck: "RugCheck",
  honeypot_is: "Honeypot.is",
  reddit: "Reddit",
  x: "X / Twitter",
  youtube: "YouTube",
  telegram: "Telegram",
  discord: "Discord",
  rss: "RSS news feeds",
  cryptopanic: "CryptoPanic",
  anthropic: "Anthropic (AI)",
};

/**
 * Run a provider call and record the outcome in DataSourceStatus so the UI can show
 * last-success times and mark data stale instead of silently showing old numbers.
 * Returns null when the call failed or the provider is not configured.
 */
export async function withSource<T>(id: string, fn: () => Promise<T>, count?: (r: T) => number): Promise<T | null> {
  const label = SOURCE_LABELS[id] ?? id;
  const started = Date.now();
  try {
    const result = await fn();
    const n = count ? count(result) : Array.isArray(result) ? result.length : undefined;
    await prisma.dataSourceStatus.upsert({
      where: { id },
      create: { id, label, configured: true, lastAttemptAt: new Date(), lastSuccessAt: new Date(), consecutiveFailures: 0, lastItemCount: n, lastDurationMs: Date.now() - started },
      update: { configured: true, lastAttemptAt: new Date(), lastSuccessAt: new Date(), consecutiveFailures: 0, lastItemCount: n, lastDurationMs: Date.now() - started },
    });
    return result;
  } catch (err) {
    if (err instanceof ProviderNotConfigured) {
      await prisma.dataSourceStatus.upsert({
        where: { id },
        create: { id, label, configured: false, lastAttemptAt: new Date(), lastError: err.message },
        update: { configured: false, lastAttemptAt: new Date(), lastError: err.message },
      });
      return null;
    }
    const msg = (err as Error).message?.slice(0, 500) ?? String(err);
    log.warn(`[source:${id}] ${msg}`);
    await prisma.dataSourceStatus.upsert({
      where: { id },
      create: { id, label, configured: true, lastAttemptAt: new Date(), lastErrorAt: new Date(), lastError: msg, consecutiveFailures: 1, lastDurationMs: Date.now() - started },
      update: { configured: true, lastAttemptAt: new Date(), lastErrorAt: new Date(), lastError: msg, consecutiveFailures: { increment: 1 }, lastDurationMs: Date.now() - started },
    });
    return null;
  }
}

export async function markNotConfigured(id: string, reason: string) {
  const label = SOURCE_LABELS[id] ?? id;
  await prisma.dataSourceStatus.upsert({
    where: { id },
    create: { id, label, configured: false, lastError: reason },
    update: { configured: false, lastError: reason },
  });
}

export async function getSourceMeta<T>(id: string): Promise<T | null> {
  const s = await prisma.dataSourceStatus.findUnique({ where: { id }, select: { meta: true } });
  return (s?.meta as T) ?? null;
}

export async function setSourceMeta(id: string, meta: Prisma.InputJsonValue) {
  await prisma.dataSourceStatus.upsert({
    where: { id },
    create: { id, label: SOURCE_LABELS[id] ?? id, meta },
    update: { meta },
  });
}

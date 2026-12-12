import "server-only";
import { prisma } from "../db";
import { crossedMilestones, fmtMilestone } from "../analysis/milestones";
import { deliver, type UserChannels } from "./notifiers";
import type { AlertRule, AlertType, Prisma } from "@/generated/prisma/client";
import { fmtPct, fmtUsd } from "@/lib/format";

interface Trigger {
  tokenId?: string;
  title: string;
  body: string;
  key: string; // dedupe key suffix
  data?: Record<string, unknown>;
}

/** Defaults per alert type (merged with rule.params). */
export const ALERT_DEFAULTS: Record<AlertType, Record<string, unknown>> = {
  NEW_TOKEN: { minLiquidity: 10000 },
  VOLUME_SPIKE: { multiplier: 5, minVolume1h: 10000 },
  LIQUIDITY_DROP: { dropPct: 30, direction: "drop" },
  MCAP_MILESTONE: {},
  PRICE_CHANGE: { pct: 25, window: "1h", direction: "both" },
  SOCIAL_SPIKE: { minMentions1h: 10 },
  NEWS: { categories: [] },
  RISK_WARNING: {},
  WHALE_MOVEMENT: { top10ChangePts: 5 },
};

async function scopeTokenIds(rule: AlertRule): Promise<string[] | null> {
  if (rule.scope === "token") return rule.tokenId ? [rule.tokenId] : [];
  if (rule.scope === "watchlist") {
    const items = await prisma.watchlistItem.findMany({ where: { watchlist: { userId: rule.userId } }, select: { tokenId: true }, distinct: ["tokenId"] });
    return items.map((i) => i.tokenId);
  }
  return null; // all tokens
}

const tokenLabel = (t: { symbol: string; name: string }) => `$${t.symbol}`;

async function evaluate(rule: AlertRule, since: Date): Promise<Trigger[]> {
  const p = { ...ALERT_DEFAULTS[rule.type], ...((rule.params as Record<string, unknown>) ?? {}) } as Record<string, number & string & string[]>;
  const ids = await scopeTokenIds(rule);
  if (ids && !ids.length) return [];
  const where: Prisma.TokenWhereInput = { ...(ids ? { id: { in: ids } } : {}), ...(rule.chainId ? { chainId: rule.chainId } : {}), isMock: false };
  const out: Trigger[] = [];

  switch (rule.type) {
    case "NEW_TOKEN": {
      const tokens = await prisma.token.findMany({ where: { ...where, discoveredAt: { gt: since }, liquidityUsd: { gte: Number(p.minLiquidity ?? 0) } }, orderBy: { liquidityUsd: "desc" }, take: 20 });
      if (tokens.length) {
        const top = tokens.slice(0, 5).map((t) => `${tokenLabel(t)} (${fmtUsd(t.liquidityUsd)} liq)`).join(", ");
        out.push({ title: `${tokens.length} new token${tokens.length > 1 ? "s" : ""} discovered`, body: top, key: `new:${tokens[0].id}`, tokenId: tokens.length === 1 ? tokens[0].id : undefined, data: { tokenIds: tokens.map((t) => t.id) } });
      }
      break;
    }
    case "VOLUME_SPIKE": {
      const tokens = await prisma.token.findMany({ where: { ...where, volume1h: { gte: Number(p.minVolume1h) }, lastMarketUpdateAt: { gt: since } }, take: 200 });
      for (const t of tokens) {
        const base = ((t.volume24h ?? 0) - (t.volume1h ?? 0)) / 23;
        if (base > 0 && (t.volume1h ?? 0) / base >= Number(p.multiplier))
          out.push({ tokenId: t.id, title: `Volume spike: ${tokenLabel(t)}`, body: `${fmtUsd(t.volume1h)} traded in the last hour, ${((t.volume1h ?? 0) / base).toFixed(1)}× the hourly average.`, key: `vol:${t.id}:${hourBucket()}` });
      }
      break;
    }
    case "LIQUIDITY_DROP": {
      // "Liquidity change": a drop from the 6h peak and/or a rise from the 6h low.
      const dir = String(p.direction ?? "drop");
      const thr = Number(p.dropPct);
      const tokens = await prisma.token.findMany({ where: { ...where, lastMarketUpdateAt: { gt: since }, liquidityUsd: { not: null } }, select: { id: true, symbol: true, name: true, liquidityUsd: true }, take: ids ? 500 : 300, orderBy: { volume24h: { sort: "desc", nulls: "last" } } });
      if (!tokens.length) break;
      const range = await prisma.$queryRaw<{ tokenId: string; peak: number; low: number }[]>`
        SELECT "tokenId", MAX("liquidityUsd") AS peak, MIN("liquidityUsd") AS low FROM "TokenLiquidityPoint"
        WHERE "tokenId" = ANY(${tokens.map((t) => t.id)}) AND ts >= now() - interval '6 hours' GROUP BY "tokenId"`;
      const rangeMap = new Map(range.map((x) => [x.tokenId, x]));
      for (const t of tokens) {
        const r = rangeMap.get(t.id);
        if (!r || t.liquidityUsd === null) continue;
        if (dir !== "rise" && r.peak >= 5000) {
          const drop = ((r.peak - t.liquidityUsd) / r.peak) * 100;
          if (drop >= thr) out.push({ tokenId: t.id, title: `Liquidity drop: ${tokenLabel(t)}`, body: `Liquidity fell ${drop.toFixed(0)}% from ${fmtUsd(r.peak)} to ${fmtUsd(t.liquidityUsd)} within 6h.`, key: `liq:${t.id}:${hourBucket()}` });
        }
        if (dir !== "drop" && r.low >= 1000) {
          const rise = ((t.liquidityUsd - r.low) / r.low) * 100;
          if (rise >= thr) out.push({ tokenId: t.id, title: `Liquidity increase: ${tokenLabel(t)}`, body: `Liquidity rose ${rise.toFixed(0)}% from ${fmtUsd(r.low)} to ${fmtUsd(t.liquidityUsd)} within 6h.`, key: `liqup:${t.id}:${hourBucket()}` });
        }
      }
      break;
    }
    case "MCAP_MILESTONE": {
      const tokens = await prisma.token.findMany({ where: { ...where, lastMarketUpdateAt: { gt: since }, marketCap: { not: null } }, take: 300, orderBy: { volume1h: { sort: "desc", nulls: "last" } } });
      for (const t of tokens) {
        const prev = await prisma.tokenPricePoint.findFirst({ where: { tokenId: t.id, ts: { lte: since }, marketCap: { not: null } }, orderBy: { ts: "desc" }, select: { marketCap: true } });
        const wanted = (p.milestones as unknown as number[] | undefined)?.length ? (p.milestones as unknown as number[]) : null;
        for (const m of crossedMilestones(prev?.marketCap, t.marketCap)) {
          if (wanted && !wanted.includes(m)) continue;
          out.push({ tokenId: t.id, title: `${tokenLabel(t)} crossed ${fmtMilestone(m)} market cap`, body: `Market cap is now ${fmtUsd(t.marketCap)}.`, key: `mcap:${t.id}:${m}` });
        }
      }
      break;
    }
    case "PRICE_CHANGE": {
      const field = ({ "5m": "priceChange5m", "15m": "priceChange15m", "24h": "priceChange24h" } as const)[String(p.window) as "5m" | "15m" | "24h"] ?? "priceChange1h";
      const thr = Number(p.pct);
      const dir = String(p.direction);
      const cond: Prisma.TokenWhereInput = dir === "up" ? { [field]: { gte: thr } } : dir === "down" ? { [field]: { lte: -thr } } : { OR: [{ [field]: { gte: thr } }, { [field]: { lte: -thr } }] };
      const tokens = await prisma.token.findMany({ where: { ...where, ...cond, lastMarketUpdateAt: { gt: since } }, take: 30 });
      for (const t of tokens) out.push({ tokenId: t.id, title: `${tokenLabel(t)} ${fmtPct(t[field])} (${p.window})`, body: `Price ${fmtUsd(t.priceUsd)}.`, key: `px:${t.id}:${hourBucket()}` });
      break;
    }
    case "SOCIAL_SPIKE": {
      const rows = await prisma.$queryRaw<{ tokenId: string; n: bigint; authors: bigint }[]>`
        SELECT "tokenId", COUNT(*) AS n, COUNT(DISTINCT "authorKey") AS authors FROM "SocialMention"
        WHERE genuine AND "tokenId" IS NOT NULL AND "publishedAt" >= now() - interval '1 hour'
        ${ids ? prismaIn(ids) : prismaEmpty()}
        GROUP BY "tokenId" HAVING COUNT(*) >= ${Number(p.minMentions1h)} ORDER BY n DESC LIMIT 20`;
      for (const r of rows) {
        const t = await prisma.token.findUnique({ where: { id: r.tokenId }, select: { symbol: true, name: true, chainId: true } });
        if (!t || (rule.chainId && t.chainId !== rule.chainId)) continue;
        out.push({ tokenId: r.tokenId, title: `Social spike: ${tokenLabel(t)}`, body: `${r.n} genuine mentions by ${r.authors} unique authors in the last hour.`, key: `soc:${r.tokenId}:${hourBucket()}` });
      }
      break;
    }
    case "NEWS": {
      const cats = (p.categories as unknown as string[]) ?? [];
      const links = await prisma.newsTokenLink.findMany({
        where: { ...(ids ? { tokenId: { in: ids } } : {}), article: { collectedAt: { gt: since }, duplicateOfId: null, ...(cats.length ? { category: { in: cats as never } } : {}) } },
        include: { article: true, token: { select: { symbol: true, name: true } } },
        take: 20,
      });
      for (const l of links) out.push({ tokenId: l.tokenId, title: `News: ${tokenLabel(l.token)}`, body: `${l.article.source}: ${l.article.title}`, key: `news:${l.articleId}:${l.tokenId}`, data: { url: l.article.url } });
      if (!ids && cats.includes("SECURITY_INCIDENT")) {
        const arts = await prisma.newsArticle.findMany({ where: { collectedAt: { gt: since }, category: "SECURITY_INCIDENT", duplicateOfId: null }, take: 10 });
        for (const a of arts) out.push({ title: "Security incident reported", body: `${a.source}: ${a.title}`, key: `news:${a.id}`, data: { url: a.url } });
      }
      break;
    }
    case "RISK_WARNING": {
      const assessments = await prisma.riskAssessment.findMany({
        where: { createdAt: { gt: since }, level: "HIGH", ...(ids ? { tokenId: { in: ids } } : {}), token: rule.chainId ? { chainId: rule.chainId } : undefined },
        include: { token: { select: { symbol: true, name: true } } },
        orderBy: { createdAt: "desc" },
        take: 30,
      });
      for (const a of assessments) {
        const prev = await prisma.riskAssessment.findFirst({ where: { tokenId: a.tokenId, createdAt: { lt: a.createdAt } }, orderBy: { createdAt: "desc" }, select: { level: true } });
        if (prev?.level === "HIGH") continue;
        const top = (a.factors as { title: string }[])[0]?.title ?? "multiple warnings";
        out.push({ tokenId: a.tokenId, title: `High detected risk: ${tokenLabel(a.token)}`, body: `${top}. Open the token for the full explanation.`, key: `risk:${a.id}` });
      }
      break;
    }
    case "WHALE_MOVEMENT": {
      // Approximation: change in top-10 holder share between consecutive holder snapshots
      const snaps = await prisma.tokenHolderSnapshot.findMany({ where: { ts: { gt: since }, top10Pct: { not: null }, ...(ids ? { tokenId: { in: ids } } : {}) }, include: { token: { select: { symbol: true, name: true } } }, take: 200 });
      for (const s of snaps) {
        const prev = await prisma.tokenHolderSnapshot.findFirst({ where: { tokenId: s.tokenId, ts: { lt: s.ts }, top10Pct: { not: null } }, orderBy: { ts: "desc" } });
        if (!prev || prev.top10Pct === null || s.top10Pct === null) continue;
        const d = s.top10Pct - prev.top10Pct;
        if (Math.abs(d) >= Number(p.top10ChangePts))
          out.push({ tokenId: s.tokenId, title: `Large holder movement: ${tokenLabel(s.token)}`, body: `Top-10 holder share ${d > 0 ? "rose" : "fell"} ${Math.abs(d).toFixed(1)} pts to ${s.top10Pct.toFixed(1)}% (${s.source} snapshots).`, key: `whale:${s.id}` });
      }
      break;
    }
  }
  return out;
}

import { Prisma as P } from "@/generated/prisma/client";
const prismaIn = (ids: string[]) => P.sql`AND "tokenId" = ANY(${ids})`;
const prismaEmpty = () => P.empty;
const hourBucket = () => new Date().toISOString().slice(0, 13);

export async function evaluateAlerts() {
  const rules = await prisma.alertRule.findMany({ where: { enabled: true }, include: { user: { include: { preference: true } } } });
  let fired = 0;
  for (const rule of rules) {
    const since = rule.lastCheckedAt ?? new Date(Date.now() - 10 * 60000);
    const checkedAt = new Date();
    let triggers: Trigger[] = [];
    try {
      triggers = await evaluate(rule, since);
    } catch (e) {
      console.warn(`[alerts] rule ${rule.id} failed:`, (e as Error).message);
    }
    const prefs = (rule.user.preference?.data as UserChannels | undefined) ?? {};
    for (const t of triggers.slice(0, 20)) {
      if (t.tokenId && rule.lastTriggeredAt && rule.cooldownMinutes > 0) {
        const recent = await prisma.notification.findFirst({ where: { ruleId: rule.id, tokenId: t.tokenId, createdAt: { gt: new Date(Date.now() - rule.cooldownMinutes * 60000) } } });
        if (recent) continue;
      }
      const dedupeKey = `${rule.id}:${t.key}`;
      const exists = await prisma.notification.findUnique({ where: { userId_dedupeKey: { userId: rule.userId, dedupeKey } } });
      if (exists) continue;
      const deliveries = await deliver(rule.channels, { title: t.title, body: t.body }, prefs);
      await prisma.notification.create({
        data: { userId: rule.userId, ruleId: rule.id, tokenId: t.tokenId, type: rule.type, title: t.title, body: t.body, data: (t.data ?? undefined) as Prisma.InputJsonValue | undefined, dedupeKey, deliveries },
      });
      fired++;
      await prisma.alertRule.update({ where: { id: rule.id }, data: { lastTriggeredAt: new Date() } });
    }
    await prisma.alertRule.update({ where: { id: rule.id }, data: { lastCheckedAt: checkedAt } });
  }
  return { rules: rules.length, fired };
}

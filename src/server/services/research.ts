import "server-only";
import { prisma } from "../db";
import { negativeTerms } from "../analysis/narratives";
import type { TokenAnalysis } from "../ai/schemas";
import type { TrendComponent } from "@/lib/types";

/**
 * Research brief for one token: why it is trending, what changed, social attention, market
 * activity, liquidity, security and negative signals. Every item is labelled:
 *  - fact: measured or reported by a named provider (with timestamp)
 *  - rumor: an unverified claim made by a person (social post, headline claim)
 *  - interpretation: MemeRadar's or the AI's reading of the facts
 * Missing data is stated as missing, never filled in.
 */
export type ResearchKind = "fact" | "rumor" | "interpretation";
export interface ResearchItem {
  kind: ResearchKind;
  text: string;
  source: string;
  url?: string | null;
  at?: Date | string | null;
}
export interface ResearchBrief {
  tokenId: string;
  symbol: string;
  generatedAt: Date;
  sections: { key: string; title: string; items: ResearchItem[] }[];
  ai: { model: string | null; provider: string; at: Date; headline: string } | null;
}

const fmtUsd = (v: number) => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : Math.abs(v) >= 1e3 ? `$${(v / 1e3).toFixed(1)}k` : `$${v.toFixed(0)}`);
const pct = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;

export async function researchBrief(tokenId: string): Promise<ResearchBrief | null> {
  const t = await prisma.token.findUnique({ where: { id: tokenId } });
  if (!t) return null;
  const day = new Date(Date.now() - 86400000);
  const [trend, liq, risk, posts, news, ai] = await Promise.all([
    prisma.trendScore.findFirst({ where: { tokenId }, orderBy: { ts: "desc" } }),
    prisma.tokenLiquidityPoint.findMany({ where: { tokenId, ts: { gte: day } }, orderBy: { ts: "asc" }, select: { ts: true, liquidityUsd: true, source: true } }),
    prisma.riskAssessment.findFirst({ where: { tokenId }, orderBy: { createdAt: "desc" } }),
    prisma.socialPost.findMany({
      where: { mentions: { some: { tokenId, genuine: true } }, publishedAt: { gte: day } },
      orderBy: { engagementScore: "desc" },
      take: 4,
      select: { source: true, url: true, author: true, title: true, text: true, publishedAt: true, sentimentLabel: true },
    }),
    prisma.newsArticle.findMany({ where: { tokens: { some: { tokenId } }, duplicateOfId: null }, orderBy: { publishedAt: "desc" }, take: 6, select: { title: true, url: true, source: true, publishedAt: true, summary: true } }),
    prisma.aiAnalysis.findFirst({ where: { tokenId, status: "OK", provider: { not: "rules" } }, orderBy: { createdAt: "desc" } }),
  ]);
  const mkt = t.marketSource ?? "market data provider";
  const mAt = t.lastMarketUpdateAt;
  const sections: ResearchBrief["sections"] = [];

  // Why it is trending: the largest score contributions.
  const why: ResearchItem[] = [];
  if (trend) {
    const comps = (trend.components as unknown as TrendComponent[]).filter((c) => c.hasData && c.points > 0).sort((a, b) => b.points / b.maxPoints - a.points / a.maxPoints);
    for (const c of comps.slice(0, 3)) why.push({ kind: "interpretation", text: `${c.label} contributes ${c.points}/${c.maxPoints}: ${c.detail}`, source: "MemeRadar trend engine", at: trend.ts });
    if (trend.socialScore === null) why.push({ kind: "fact", text: "No social source was collecting for this score, so social momentum is unknown; the score is market-only and capped.", source: "MemeRadar trend engine", at: trend.ts });
    if (trend.confidence !== null && trend.confidence < 0.5) why.push({ kind: "interpretation", text: `Low confidence (${Math.round(trend.confidence * 100)}%): important inputs are missing or unreliable, so treat the ranking with caution.`, source: "MemeRadar trend engine", at: trend.ts });
  } else why.push({ kind: "fact", text: "No trend score has been computed for this token yet.", source: "MemeRadar" });
  sections.push({ key: "whyTrending", title: "Why it is trending", items: why });

  // What changed recently.
  const changed: ResearchItem[] = [];
  if (t.priceChange1h !== null) changed.push({ kind: "fact", text: `Price ${pct(t.priceChange1h)} in 1h${t.priceChange24h !== null ? `, ${pct(t.priceChange24h)} in 24h` : ""}.`, source: mkt, at: mAt });
  if (t.volume1h !== null && t.volume24h !== null && t.volume24h > 0) changed.push({ kind: "fact", text: `1h volume ${fmtUsd(t.volume1h)} versus a 24h hourly average of ${fmtUsd(t.volume24h / 24)}.`, source: mkt, at: mAt });
  if (t.launchedAt) {
    const h = (Date.now() - t.launchedAt.getTime()) / 3600000;
    if (h < 48) changed.push({ kind: "fact", text: `Trading pair created ${h < 1 ? `${Math.round(h * 60)} minutes` : `${h.toFixed(1)} hours`} ago${t.launchpad ? ` (launchpad: ${t.launchpad})` : ""}.`, source: mkt, at: t.launchedAt });
  }
  if (!changed.length) changed.push({ kind: "fact", text: "No recent market changes are available.", source: "MemeRadar" });
  sections.push({ key: "recentChanges", title: "What changed", items: changed });

  // Social attention.
  const social: ResearchItem[] = [];
  if (trend && trend.socialScore !== null) {
    social.push({ kind: "fact", text: `${trend.mentions1h} genuine mentions in the last hour, ${trend.mentions24h} in 24h, from ${trend.uniqueAuthors1h} authors (1h) across ${trend.uniqueSources24h} platforms.`, source: "MemeRadar social index", at: trend.ts });
    for (const f of trend.flags.filter((x) => /author|burst|30 days|spam/i.test(x))) social.push({ kind: "interpretation", text: f, source: "MemeRadar bot-pattern check", at: trend.ts });
  } else social.push({ kind: "fact", text: "Social activity is unknown: no social integration was collecting when this was computed.", source: "MemeRadar" });
  for (const p of posts) social.push({ kind: "rumor", text: `${p.author ? `${p.author}: ` : ""}“${(p.title ?? p.text).slice(0, 180)}”`, source: p.source.toLowerCase(), url: p.url, at: p.publishedAt });
  sections.push({ key: "socialAttention", title: "Social attention", items: social });

  // Market activity.
  const market: ResearchItem[] = [];
  if (t.buys1h !== null && t.sells1h !== null) market.push({ kind: "fact", text: `${t.buys1h} buys and ${t.sells1h} sells in 1h${t.buys1h + t.sells1h > 0 ? ` (${Math.round((t.buys1h / (t.buys1h + t.sells1h)) * 100)}% buys)` : ""}.`, source: mkt, at: mAt });
  if (t.traders1h !== null) market.push({ kind: "fact", text: `${t.traders1h} unique traders in 1h${t.organicBuyers1h !== null ? `, ${t.organicBuyers1h} organic buyers` : ""}.`, source: "Jupiter", at: t.jupiterCheckedAt });
  if (t.organicScore !== null) market.push({ kind: "fact", text: `Jupiter organic score ${Math.round(t.organicScore)}/100${t.organicScoreLabel ? ` (${t.organicScoreLabel})` : ""}. Low scores suggest bot or wash trading.`, source: "Jupiter", at: t.jupiterCheckedAt });
  if (t.marketCap !== null || t.fdv !== null) market.push({ kind: "fact", text: `${t.marketCap !== null ? `Market cap ${fmtUsd(t.marketCap)}` : `FDV ${fmtUsd(t.fdv!)}`}.`, source: mkt, at: mAt });
  if (!market.length) market.push({ kind: "fact", text: "Transaction data is not available from the providers.", source: "MemeRadar" });
  sections.push({ key: "marketActivity", title: "Market activity", items: market });

  // Liquidity.
  const liquidity: ResearchItem[] = [];
  if (t.liquidityUsd !== null) liquidity.push({ kind: "fact", text: `Pool liquidity ${fmtUsd(t.liquidityUsd)}.`, source: mkt, at: mAt });
  else liquidity.push({ kind: "fact", text: "Liquidity is not reported.", source: mkt });
  if (liq.length >= 2) {
    const first = liq[0].liquidityUsd;
    const last = liq[liq.length - 1].liquidityUsd;
    if (first > 0) liquidity.push({ kind: "fact", text: `Liquidity changed ${pct(((last - first) / first) * 100)} over ${((liq[liq.length - 1].ts.getTime() - liq[0].ts.getTime()) / 3600000).toFixed(1)}h (${liq.length} recorded points).`, source: `MemeRadar history (${liq[0].source})`, at: liq[liq.length - 1].ts });
  } else liquidity.push({ kind: "fact", text: "Not enough liquidity history recorded yet to show a trend.", source: "MemeRadar" });
  sections.push({ key: "liquidity", title: "Liquidity", items: liquidity });

  // Security.
  const security: ResearchItem[] = [];
  if (t.riskLevel) security.push({ kind: "interpretation", text: `MemeRadar risk label: ${t.riskLevel.replace("_", " ").toLowerCase()}${risk ? ` (check coverage ${Math.round(risk.coverage * 100)}%)` : ""}. No detected problem does not mean a token is safe.`, source: "MemeRadar risk engine", at: risk?.createdAt });
  if (t.honeypot === true) security.push({ kind: "fact", text: "A security provider reports this token as a honeypot (cannot be sold).", source: "security providers", at: risk?.createdAt });
  if (t.mintRevoked === false) security.push({ kind: "fact", text: "Mint authority is active: more tokens can be created.", source: "security providers", at: risk?.createdAt });
  if (t.freezeRevoked === false) security.push({ kind: "fact", text: "Freeze authority is active: holder accounts can be frozen.", source: "security providers", at: risk?.createdAt });
  if (t.top10HolderPct !== null) security.push({ kind: "fact", text: `Top 10 holders own ${t.top10HolderPct.toFixed(1)}% of supply${t.holders !== null ? ` (${t.holders.toLocaleString("en-US")} holders)` : ""}.`, source: t.jupiterCheckedAt ? "Jupiter / holder providers" : "holder providers", at: t.jupiterCheckedAt ?? risk?.createdAt });
  if (risk) {
    for (const f of (risk.factors as unknown as { severity: string; title: string; detail: string; source: string }[]).filter((f) => f.severity === "high" || f.severity === "critical").slice(0, 4))
      security.push({ kind: "fact", text: `${f.title}: ${f.detail}`, source: f.source, at: risk.createdAt });
  }
  if (!security.length) security.push({ kind: "fact", text: "No security assessment yet. Unknown is not the same as safe.", source: "MemeRadar" });
  sections.push({ key: "security", title: "Security", items: security });

  // Negative news and suspicious signals.
  const negative: ResearchItem[] = [];
  for (const n of news) {
    const terms = negativeTerms(`${n.title} ${n.summary ?? ""}`);
    if (terms.length) negative.push({ kind: "rumor", text: `Headline mentions ${terms.join(", ")}: “${n.title}”. The claim is the publisher's and has not been verified by MemeRadar.`, source: n.source, url: n.url, at: n.publishedAt });
  }
  for (const f of t.qualityFlags) negative.push({ kind: "fact", text: `Data-quality check: ${f}`, source: "MemeRadar data-quality checks", at: t.qualityCheckedAt });
  if (t.qualityScore !== null && t.qualityScore < 0.6) negative.push({ kind: "interpretation", text: `Data quality ${Math.round(t.qualityScore * 100)}% is below the reliability threshold; figures for this token may be wrong.`, source: "MemeRadar data-quality checks", at: t.qualityCheckedAt });
  if (!negative.length) negative.push({ kind: "fact", text: "No negative news or suspicious data signals were found in the collected sources. This does not rule them out.", source: "MemeRadar" });
  sections.push({ key: "negativeSignals", title: "Negative news & suspicious signals", items: negative });

  // Related news (neutral).
  const related = news.filter((n) => !negativeTerms(`${n.title} ${n.summary ?? ""}`).length).slice(0, 3);
  if (related.length) sections.push({ key: "news", title: "Related news", items: related.map((n) => ({ kind: "rumor" as const, text: n.title, source: n.source, url: n.url, at: n.publishedAt })) });

  // Optional AI interpretation (only when an LLM produced it; the rules fallback is already covered above).
  let aiOut: ResearchBrief["ai"] = null;
  if (ai?.sections) {
    const s = ai.sections as unknown as TokenAnalysis;
    aiOut = { model: ai.model, provider: ai.provider, at: ai.createdAt, headline: s.headline };
    const items: ResearchItem[] = [...(s.whyDiscussed ?? []), ...(s.warningSigns ?? [])].slice(0, 5).map((x) => ({ kind: x.kind === "FACT" ? "fact" : "interpretation", text: x.text, source: `AI analysis (${ai.model ?? ai.provider})${x.kind === "FACT" ? ", from collected data" : ""}`, at: ai.createdAt }));
    if (items.length) sections.push({ key: "ai", title: "AI interpretation", items });
  }
  return { tokenId, symbol: t.symbol, generatedAt: new Date(), sections, ai: aiOut };
}

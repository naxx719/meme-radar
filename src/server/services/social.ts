import "server-only";
import { prisma } from "../db";
import { env } from "@/lib/env";
import * as social from "../providers/social";
import type { SocialItem } from "../providers/social";
import { extractMentions, resolveMentions, type TokenRef } from "../analysis/mentions";
import { contentHash, findNearDuplicate, spamScore, SPAM_THRESHOLD } from "../analysis/spam";
import { lexiconSentiment } from "../analysis/sentiment";
import { getSourceMeta, markNotConfigured, setSourceMeta, withSource } from "./sourceStatus";

/** Lookup tables of tracked tokens for mention resolution (most liquid first per symbol). */
export async function loadTokenLookup() {
  const tokens = await prisma.token.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, symbol: true, address: true, chainId: true, liquidityUsd: true },
    orderBy: { liquidityUsd: { sort: "desc", nulls: "last" } },
  });
  const byAddress = new Map<string, TokenRef>();
  const bySymbol = new Map<string, TokenRef[]>();
  for (const t of tokens) {
    byAddress.set(t.address, t);
    const s = t.symbol.toUpperCase();
    const arr = bySymbol.get(s) ?? [];
    arr.push(t);
    bySymbol.set(s, arr);
  }
  return { byAddress, bySymbol };
}

export function engagementScore(i: Pick<SocialItem, "likes" | "comments" | "shares" | "views">): number {
  const raw = (i.likes ?? 0) + 2 * (i.comments ?? 0) + 3 * (i.shares ?? 0) + (i.views ?? 0) / 100;
  return Math.round(Math.log1p(Math.max(0, raw)) * 100) / 100;
}

/**
 * Store new posts that mention at least one token, with duplicate/spam classification,
 * lexicon sentiment and resolved token mentions.
 */
export async function ingestSocialItems(items: SocialItem[]) {
  const stats = { received: items.length, stored: 0, duplicates: 0, spam: 0, mentions: 0, irrelevant: 0 };
  if (!items.length) return stats;
  const existing = await prisma.socialPost.findMany({
    where: { OR: items.map((i) => ({ source: i.source, externalId: i.externalId })) },
    select: { source: true, externalId: true },
  });
  const seen = new Set(existing.map((e) => `${e.source}:${e.externalId}`));
  const fresh = items.filter((i) => !seen.has(`${i.source}:${i.externalId}`) && (seen.add(`${i.source}:${i.externalId}`), true));
  if (!fresh.length) return stats;

  const lookup = await loadTokenLookup();
  const dayAgo = new Date(Date.now() - 86400000);
  const hourAgo = new Date(Date.now() - 3600000);
  const recentPosts = await prisma.socialPost.findMany({ where: { publishedAt: { gte: dayAgo } }, select: { id: true, text: true, contentHash: true, author: true, source: true, publishedAt: true }, orderBy: { publishedAt: "desc" }, take: 3000 });
  const hashes = new Map(recentPosts.map((p) => [p.contentHash, p.id]));
  const authorCounts = new Map<string, number>();
  for (const p of recentPosts) if (p.author && p.publishedAt >= hourAgo) authorCounts.set(`${p.source}:${p.author}`, (authorCounts.get(`${p.source}:${p.author}`) ?? 0) + 1);

  // Oldest first so the original post is kept as non-duplicate
  fresh.sort((a, b) => a.publishedAt.getTime() - b.publishedAt.getTime());
  for (const item of fresh) {
    const ex = extractMentions(item.text);
    const resolved = resolveMentions(ex, lookup.byAddress, lookup.bySymbol);
    if (!resolved.length) {
      stats.irrelevant++;
      continue;
    }
    const hash = contentHash(item.text);
    let duplicateOfId = hashes.get(hash) ?? null;
    if (!duplicateOfId) duplicateOfId = findNearDuplicate(item.text, recentPosts.slice(0, 1500));
    const authorKey = item.author ? `${item.source}:${item.author}` : null;
    const authorPosts = authorKey ? authorCounts.get(authorKey) ?? 0 : 0;
    const spam = spamScore({
      text: item.text,
      cashtagCount: ex.cashtags.length,
      authorFollowers: item.authorFollowers,
      authorCreatedAt: item.authorCreatedAt,
      authorPostsLastHour: authorPosts,
      isDuplicate: !!duplicateOfId,
    });
    const sentiment = lexiconSentiment(item.text);
    const genuine = !duplicateOfId && spam.score < SPAM_THRESHOLD;
    const post = await prisma.socialPost.create({
      data: {
        source: item.source,
        externalId: item.externalId,
        url: item.url,
        channel: item.channel,
        author: item.author,
        authorId: item.authorId,
        authorFollowers: item.authorFollowers,
        authorCreatedAt: item.authorCreatedAt,
        title: item.title,
        text: item.text.slice(0, 5000),
        publishedAt: item.publishedAt,
        likes: item.likes,
        comments: item.comments,
        shares: item.shares,
        views: item.views,
        engagementScore: engagementScore(item),
        sentiment: sentiment.score,
        sentimentLabel: sentiment.label,
        sentimentMethod: "lexicon",
        contentHash: hash,
        isDuplicate: !!duplicateOfId,
        duplicateOfId,
        spamScore: spam.score,
        spamReasons: spam.reasons,
        cashtags: ex.cashtags,
        addresses: [...ex.evmAddresses, ...ex.solanaAddresses],
      },
    });
    await prisma.socialMention.createMany({
      data: resolved.map((r) => ({ postId: post.id, tokenId: r.tokenId, symbol: r.symbol, matchType: r.matchType, confidence: r.confidence, publishedAt: item.publishedAt, source: item.source, authorKey, genuine })),
      skipDuplicates: true,
    });
    hashes.set(hash, post.id);
    recentPosts.unshift({ id: post.id, text: item.text, contentHash: hash, author: item.author ?? null, source: item.source, publishedAt: item.publishedAt });
    if (authorKey) authorCounts.set(authorKey, authorPosts + 1);
    stats.stored++;
    stats.mentions += resolved.length;
    if (duplicateOfId) stats.duplicates++;
    else if (!genuine) stats.spam++;
  }
  return stats;
}

/** Reddit: official OAuth API when an app is configured, otherwise Reddit's public RSS feeds. */
export async function collectReddit() {
  const e = env();
  if (e.REDDIT_CLIENT_ID && e.REDDIT_CLIENT_SECRET) {
    const items = await withSource("reddit", () => social.fetchReddit());
    return items ? { mode: "oauth", ...(await ingestSocialItems(items)) } : { mode: "oauth", failed: true };
  }
  if (!e.redditRss) {
    await markNotConfigured("reddit", "Reddit is off (set REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET, or REDDIT_RSS_ENABLED=true)");
    return { skipped: true };
  }
  const items = await withSource("reddit", () => social.fetchRedditRss());
  return items ? { mode: "rss", ...(await ingestSocialItems(items)) } : { mode: "rss", failed: true };
}

/** X recent search: rotates queries across a general memecoin query, watched accounts and hot tickers. */
export async function collectX() {
  const e = env();
  if (!e.X_BEARER_TOKEN) {
    await markNotConfigured("x", "X is not configured (set X_BEARER_TOKEN)");
    return { skipped: true };
  }
  const meta = (await getSourceMeta<{ sinceIds?: Record<string, string>; rotation?: number }>("x")) ?? {};
  const hot = await prisma.token.findMany({ where: { status: "ACTIVE", trendScore: { gte: 20 } }, orderBy: { trendScore: "desc" }, take: 12, select: { symbol: true } });
  const queries = [
    '(memecoin OR "meme coin" OR pumpfun OR "pump.fun") (solana OR base OR eth OR bnb) -is:retweet lang:en',
    ...(e.xWatchAccounts.length ? [`(${e.xWatchAccounts.slice(0, 20).map((h) => `from:${h}`).join(" OR ")}) -is:retweet`] : []),
    ...chunkSymbols(hot.map((h) => h.symbol)).map((syms) => `(${syms.map((s) => `$${s}`).join(" OR ")}) -is:retweet`),
  ];
  const rotation = meta.rotation ?? 0;
  const selected = Array.from({ length: Math.min(e.X_MAX_QUERIES_PER_RUN, queries.length) }, (_, i) => queries[(rotation + i) % queries.length]);
  const sinceIds = meta.sinceIds ?? {};
  const all: SocialItem[] = [];
  for (const q of selected) {
    const res = await withSource("x", () => social.searchX(q, sinceIds[q]), (r) => r.items.length);
    if (!res) break;
    all.push(...res.items);
    if (res.newestId) sinceIds[q] = res.newestId;
  }
  await setSourceMeta("x", { sinceIds, rotation: rotation + selected.length });
  return ingestSocialItems(all);
}

function chunkSymbols(symbols: string[]): string[][] {
  const clean = symbols.filter((s) => /^[A-Za-z][A-Za-z0-9]{1,10}$/.test(s));
  const out: string[][] = [];
  for (let i = 0; i < clean.length; i += 6) out.push(clean.slice(i, i + 6));
  return out;
}

export async function collectYouTube() {
  const e = env();
  if (!e.YOUTUBE_API_KEY && e.youtubeChannelIds.length) {
    const items = await withSource("youtube", () => social.fetchYouTubeChannels(e.youtubeChannelIds));
    return items ? { mode: "channel-rss", ...(await ingestSocialItems(items)) } : { mode: "channel-rss", failed: true };
  }
  if (!e.YOUTUBE_API_KEY) {
    await markNotConfigured("youtube", "YouTube is not configured (set YOUTUBE_API_KEY, or YOUTUBE_CHANNEL_IDS for channel feeds)");
    return { skipped: true };
  }
  const meta = (await getSourceMeta<{ rotation?: number }>("youtube")) ?? {};
  const q = e.youtubeQueries[(meta.rotation ?? 0) % Math.max(1, e.youtubeQueries.length)];
  const items = await withSource("youtube", () => social.searchYouTube(q, new Date(Date.now() - 24 * 3600000)));
  await setSourceMeta("youtube", { rotation: (meta.rotation ?? 0) + 1 });
  return items ? ingestSocialItems(items) : { skipped: true };
}

export async function collectTelegram() {
  if (!env().TELEGRAM_BOT_TOKEN) {
    await markNotConfigured("telegram", "Telegram is not configured (set TELEGRAM_BOT_TOKEN)");
    return { skipped: true };
  }
  const meta = (await getSourceMeta<{ offset?: number }>("telegram")) ?? {};
  const res = await withSource("telegram", () => social.fetchTelegram(meta.offset), (r) => r.items.length);
  if (!res) return { skipped: true };
  await setSourceMeta("telegram", { offset: res.nextOffset });
  return ingestSocialItems(res.items);
}

export async function collectDiscord() {
  const e = env();
  if (!e.DISCORD_BOT_TOKEN || !e.discordChannelIds.length) {
    await markNotConfigured("discord", "Discord is not configured (set DISCORD_BOT_TOKEN and DISCORD_CHANNEL_IDS)");
    return { skipped: true };
  }
  const meta = (await getSourceMeta<{ after?: Record<string, string> }>("discord")) ?? {};
  const after = meta.after ?? {};
  const all: SocialItem[] = [];
  for (const ch of e.discordChannelIds) {
    const items = await withSource("discord", () => social.fetchDiscordChannel(ch, after[ch]));
    if (!items) continue;
    all.push(...items);
    const newest = items.reduce<string | undefined>((m, i) => (!m || BigInt(i.externalId) > BigInt(m) ? i.externalId : m), after[ch]);
    if (newest) after[ch] = newest;
  }
  await setSourceMeta("discord", { after });
  return ingestSocialItems(all);
}

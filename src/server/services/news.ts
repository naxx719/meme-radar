import "server-only";
import { prisma } from "../db";
import * as news from "../providers/news";
import type { NewsItem } from "../providers/news";
import { categorizeNews, findDuplicateStory, misleadingFlags, sourceCredibility, titleHash } from "../analysis/news";
import { extractMentions } from "../analysis/mentions";
import { withSource } from "./sourceStatus";
import { loadTokenLookup } from "./social";

/** Established tokens whose names are distinctive enough to match as words in headlines. */
async function nameIndex() {
  const tokens = await prisma.token.findMany({
    where: { status: "ACTIVE", liquidityUsd: { gte: 500_000 } },
    select: { id: true, name: true, symbol: true },
    orderBy: { liquidityUsd: "desc" },
    take: 500,
  });
  return tokens
    .filter((t) => t.name.length >= 4 && !/^(the|coin|token|meme|cat|dog|moon)$/i.test(t.name))
    .map((t) => ({ id: t.id, re: new RegExp(`\\b(${escape(t.name)}|\\$${escape(t.symbol)})\\b`, "i") }));
}
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function ingestNews(items: NewsItem[]) {
  const stats = { received: items.length, stored: 0, duplicates: 0, linked: 0 };
  if (!items.length) return stats;
  const urls = [...new Set(items.map((i) => i.url))];
  const existing = new Set((await prisma.newsArticle.findMany({ where: { url: { in: urls } }, select: { url: true } })).map((a) => a.url));
  const fresh = items.filter((i) => !existing.has(i.url) && (existing.add(i.url), true)).sort((a, b) => a.publishedAt.getTime() - b.publishedAt.getTime());
  if (!fresh.length) return stats;
  const recent = await prisma.newsArticle.findMany({ where: { publishedAt: { gte: new Date(Date.now() - 48 * 3600000) }, duplicateOfId: null }, select: { id: true, title: true }, orderBy: { publishedAt: "desc" }, take: 1500 });
  const lookup = await loadTokenLookup();
  const names = await nameIndex();

  for (const it of fresh) {
    const dupOf = findDuplicateStory(it.title, recent);
    const text = `${it.title} ${it.summary ?? ""}`;
    const article = await prisma.newsArticle.create({
      data: {
        url: it.url,
        source: it.source,
        sourceType: it.sourceType,
        title: it.title.slice(0, 500),
        summary: it.summary?.slice(0, 1000),
        category: categorizeNews(it.title, it.summary),
        imageUrl: it.imageUrl,
        author: it.author,
        publishedAt: it.publishedAt,
        titleHash: titleHash(it.title),
        duplicateOfId: dupOf,
        misleadingFlags: misleadingFlags(it.title, it.summary ?? "", it.source),
        credibility: sourceCredibility(it.source, it.sourceType),
      },
    });
    if (dupOf) {
      await prisma.newsArticle.update({ where: { id: dupOf }, data: { duplicateCount: { increment: 1 } } });
      stats.duplicates++;
    } else recent.unshift({ id: article.id, title: it.title });

    // Token links: contract addresses > provider tags/cashtags > distinctive names
    const links = new Map<string, string>();
    const ex = extractMentions(text);
    for (const a of [...ex.evmAddresses, ...ex.solanaAddresses]) {
      const t = lookup.byAddress.get(a);
      if (t) links.set(t.id, "address");
    }
    for (const sym of [...ex.cashtags, ...(it.currencies ?? [])]) {
      const t = lookup.bySymbol.get(sym.toUpperCase())?.[0];
      if (t && !links.has(t.id)) links.set(t.id, "cashtag");
    }
    for (const n of names) if (!links.has(n.id) && n.re.test(it.title)) links.set(n.id, "name");
    if (links.size) {
      await prisma.newsTokenLink.createMany({ data: [...links].slice(0, 10).map(([tokenId, matchType]) => ({ articleId: article.id, tokenId, matchType })), skipDuplicates: true });
      stats.linked += links.size;
    }
    stats.stored++;
  }
  return stats;
}

export async function collectRss() {
  const all: NewsItem[] = [];
  let failed = 0;
  for (const feed of news.feedList()) {
    try {
      all.push(...(await news.fetchFeed(feed)));
    } catch {
      failed++;
    }
  }
  const feeds = news.feedList().length;
  // Report the RSS source healthy if at least one feed worked
  const res = await withSource(
    "rss",
    async () => {
      if (failed === feeds) throw new Error(`All ${feeds} feeds failed`);
      return all;
    },
    (r) => r.length,
  );
  if (!res) return { skipped: true, failed };
  return { ...(await ingestNews(res)), feedsFailed: failed };
}

export async function collectCryptoPanic() {
  const items = await withSource("cryptopanic", () => news.fetchCryptoPanic());
  return items ? ingestNews(items) : { skipped: true };
}

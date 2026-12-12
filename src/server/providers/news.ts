import "server-only";
import { XMLParser } from "fast-xml-parser";
import { fetchJson, fetchText } from "../http";
import { env } from "@/lib/env";
import { ProviderNotConfigured } from "./types";

export interface NewsItem {
  url: string;
  title: string;
  summary?: string;
  source: string;
  sourceType: "rss" | "cryptopanic" | "official";
  publishedAt: Date;
  imageUrl?: string;
  author?: string;
  currencies?: string[]; // symbols the provider tagged
}

export const DEFAULT_FEEDS: { name: string; url: string; type?: "official" }[] = [
  { name: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/" },
  { name: "Cointelegraph", url: "https://cointelegraph.com/rss" },
  { name: "Decrypt", url: "https://decrypt.co/feed" },
  { name: "The Block", url: "https://www.theblock.co/rss.xml" },
  { name: "Blockworks", url: "https://blockworks.co/feed" },
  { name: "Bitcoin Magazine", url: "https://bitcoinmagazine.com/feed" },
  { name: "CryptoSlate", url: "https://cryptoslate.com/feed/" },
  { name: "The Defiant", url: "https://thedefiant.io/feed" },
  { name: "Solana News", url: "https://solana.com/news/rss.xml", type: "official" },
];

export function feedList(): { name: string; url: string; type?: "official" }[] {
  const raw = env().RSS_FEEDS;
  if (!raw) return DEFAULT_FEEDS;
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [name, url] = s.includes("|") ? s.split("|") : [new URL(s).hostname, s];
      return { name: name.trim(), url: url.trim() };
    });
}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", textNodeName: "#text", cdataPropName: "#cdata" });

function text(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) return text(v[0]);
  const o = v as Record<string, unknown>;
  return text(o["#cdata"] ?? o["#text"] ?? "");
}

export function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#8217;|&rsquo;/g, "'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

/** Parse RSS 2.0 or Atom XML into news items. */
export function parseFeed(xml: string, sourceName: string, type: "rss" | "official" = "rss"): NewsItem[] {
  const doc = parser.parse(xml);
  const items: NewsItem[] = [];
  const rssItems = doc?.rss?.channel?.item;
  const atomEntries = doc?.feed?.entry;
  const list = rssItems ? (Array.isArray(rssItems) ? rssItems : [rssItems]) : atomEntries ? (Array.isArray(atomEntries) ? atomEntries : [atomEntries]) : [];
  for (const it of list) {
    let url = text(it.link);
    if (!url && it.link) {
      const links = Array.isArray(it.link) ? it.link : [it.link];
      url = links.find((l: Record<string, string>) => !l["@_rel"] || l["@_rel"] === "alternate")?.["@_href"] ?? links[0]?.["@_href"] ?? "";
    }
    if (!url) url = text(it.guid);
    const title = stripHtml(text(it.title));
    if (!url || !title || !/^https?:\/\//.test(url)) continue;
    const date = text(it.pubDate) || text(it.published) || text(it.updated) || text(it["dc:date"]);
    const publishedAt = date ? new Date(date) : new Date();
    const summary = stripHtml(text(it.description) || text(it.summary) || text(it["content:encoded"]) || text(it.content)).slice(0, 600);
    const media = it["media:content"] ?? it["media:thumbnail"] ?? it.enclosure;
    const imageUrl = (Array.isArray(media) ? media[0] : media)?.["@_url"];
    items.push({
      url: url.trim(),
      title,
      summary: summary || undefined,
      source: sourceName,
      sourceType: type,
      publishedAt: Number.isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
      imageUrl,
      author: stripHtml(text(it["dc:creator"]) || text(it.author?.name ?? it.author)) || undefined,
    });
  }
  return items;
}

export async function fetchFeed(feed: { name: string; url: string; type?: "official" }): Promise<NewsItem[]> {
  const xml = await fetchText(feed.url, { headers: { accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" }, retries: 1 });
  return parseFeed(xml, feed.name, feed.type ?? "rss");
}

// ── CryptoPanic ──────────────────────────────────────────────────────────
interface CpPost {
  title: string;
  published_at: string;
  url?: string;
  original_url?: string;
  slug?: string;
  id?: number;
  source?: { title?: string; domain?: string };
  currencies?: { code: string }[];
  description?: string;
  kind?: string;
}

export async function fetchCryptoPanic(): Promise<NewsItem[]> {
  const e = env();
  if (!e.CRYPTOPANIC_API_KEY) throw new ProviderNotConfigured("CryptoPanic", "CRYPTOPANIC_API_KEY");
  const res = await fetchJson<{ results?: CpPost[] }>(`${e.CRYPTOPANIC_API_URL}/posts/?auth_token=${e.CRYPTOPANIC_API_KEY}&public=true&kind=news`);
  return (res?.results ?? [])
    .map((p) => ({
      url: p.original_url || p.url || (p.id ? `https://cryptopanic.com/news/${p.id}/${p.slug ?? ""}` : ""),
      title: p.title,
      summary: p.description,
      source: p.source?.title ?? "CryptoPanic",
      sourceType: "cryptopanic" as const,
      publishedAt: new Date(p.published_at),
      currencies: p.currencies?.map((c) => c.code.toUpperCase()),
    }))
    .filter((n) => n.url && n.title);
}

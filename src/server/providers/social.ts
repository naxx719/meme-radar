import "server-only";
import { fetchJson, fetchText } from "../http";
import { XMLParser } from "fast-xml-parser";
import { stripHtml } from "./news";
import { env } from "@/lib/env";
import { cached } from "../cache";
import { ProviderNotConfigured } from "./types";

/**
 * Social sources. Only official APIs with the user's own credentials are used, and only
 * public content the credentials are permitted to read. No scraping, no login bypass,
 * no private communities.
 */
export type SocialSourceId = "X" | "REDDIT" | "YOUTUBE" | "TELEGRAM" | "DISCORD";

export interface SocialItem {
  source: SocialSourceId;
  externalId: string;
  url?: string;
  channel?: string;
  author?: string;
  authorId?: string;
  authorFollowers?: number;
  authorCreatedAt?: Date;
  title?: string;
  text: string;
  publishedAt: Date;
  likes?: number;
  comments?: number;
  shares?: number;
  views?: number;
}

// ── Reddit (OAuth application-only) ─────────────────────────────────────
// https://github.com/reddit-archive/reddit/wiki/OAuth2 — "Application Only OAuth"
async function redditToken(): Promise<string> {
  const e = env();
  if (!e.REDDIT_CLIENT_ID || !e.REDDIT_CLIENT_SECRET) throw new ProviderNotConfigured("Reddit", "REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET");
  return cached("reddit:token", 3000, async () => {
    const res = await fetchJson<{ access_token?: string; error?: string }>("https://www.reddit.com/api/v1/access_token", {
      method: "POST",
      headers: {
        authorization: "Basic " + Buffer.from(`${e.REDDIT_CLIENT_ID}:${e.REDDIT_CLIENT_SECRET}`).toString("base64"),
        "content-type": "application/x-www-form-urlencoded",
        "user-agent": e.REDDIT_USER_AGENT,
      },
      body: "grant_type=client_credentials",
    });
    if (!res?.access_token) throw new Error(`Reddit OAuth failed: ${res?.error ?? "no token"}`);
    return res.access_token;
  });
}

interface RedditThing {
  kind: string;
  data: {
    id: string;
    name: string;
    title?: string;
    selftext?: string;
    body?: string;
    author?: string;
    author_fullname?: string;
    permalink?: string;
    created_utc: number;
    score?: number;
    num_comments?: number;
    subreddit?: string;
    stickied?: boolean;
  };
}

export function normalizeReddit(things: RedditThing[]): SocialItem[] {
  return things
    .filter((t) => (t.kind === "t3" || t.kind === "t1") && !t.data.stickied && t.data.author !== "AutoModerator")
    .map((t) => ({
      source: "REDDIT" as const,
      externalId: t.data.name,
      url: t.data.permalink ? `https://www.reddit.com${t.data.permalink}` : undefined,
      channel: t.data.subreddit ? `r/${t.data.subreddit}` : undefined,
      author: t.data.author,
      authorId: t.data.author_fullname,
      title: t.data.title,
      text: [t.data.title, t.data.selftext ?? t.data.body].filter(Boolean).join("\n\n").slice(0, 5000),
      publishedAt: new Date(t.data.created_utc * 1000),
      likes: t.data.score,
      comments: t.data.num_comments,
    }));
}

export async function fetchReddit(): Promise<SocialItem[]> {
  const e = env();
  const token = await redditToken();
  const headers = { authorization: `Bearer ${token}`, "user-agent": e.REDDIT_USER_AGENT };
  const items: SocialItem[] = [];
  for (const sub of e.redditSubreddits) {
    for (const path of [`/r/${sub}/new?limit=100`, `/r/${sub}/hot?limit=50`, `/r/${sub}/comments?limit=100`]) {
      const res = await fetchJson<{ data?: { children?: RedditThing[] } }>(`https://oauth.reddit.com${path}&raw_json=1`, { headers });
      items.push(...normalizeReddit(res?.data?.children ?? []));
    }
  }
  return items;
}

// ── X API v2 recent search ───────────────────────────────────────────────
// https://docs.x.com/x-api/posts/search-recent-posts
interface XSearchResponse {
  data?: { id: string; text: string; author_id?: string; created_at?: string; public_metrics?: { like_count?: number; reply_count?: number; retweet_count?: number; quote_count?: number; impression_count?: number } }[];
  includes?: { users?: { id: string; username: string; created_at?: string; public_metrics?: { followers_count?: number } }[] };
}

export function normalizeX(res: XSearchResponse): SocialItem[] {
  const users = new Map((res.includes?.users ?? []).map((u) => [u.id, u]));
  return (res.data ?? []).map((t) => {
    const u = t.author_id ? users.get(t.author_id) : undefined;
    return {
      source: "X" as const,
      externalId: t.id,
      url: u ? `https://x.com/${u.username}/status/${t.id}` : `https://x.com/i/web/status/${t.id}`,
      author: u?.username,
      authorId: t.author_id,
      authorFollowers: u?.public_metrics?.followers_count,
      authorCreatedAt: u?.created_at ? new Date(u.created_at) : undefined,
      text: t.text,
      publishedAt: t.created_at ? new Date(t.created_at) : new Date(),
      likes: t.public_metrics?.like_count,
      comments: t.public_metrics?.reply_count,
      shares: (t.public_metrics?.retweet_count ?? 0) + (t.public_metrics?.quote_count ?? 0),
      views: t.public_metrics?.impression_count,
    };
  });
}

export async function searchX(query: string, sinceId?: string): Promise<{ items: SocialItem[]; newestId?: string }> {
  const token = env().X_BEARER_TOKEN;
  if (!token) throw new ProviderNotConfigured("X", "X_BEARER_TOKEN");
  const params = new URLSearchParams({
    query,
    max_results: "100",
    "tweet.fields": "created_at,public_metrics,author_id,lang",
    expansions: "author_id",
    "user.fields": "username,public_metrics,created_at",
  });
  if (sinceId) params.set("since_id", sinceId);
  const res = await fetchJson<XSearchResponse & { meta?: { newest_id?: string } }>(`https://api.x.com/2/tweets/search/recent?${params}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  return { items: res ? normalizeX(res) : [], newestId: res?.meta?.newest_id };
}

// ── YouTube Data API v3 ──────────────────────────────────────────────────
interface YtSearch {
  items?: { id?: { videoId?: string }; snippet?: { title?: string; description?: string; channelTitle?: string; channelId?: string; publishedAt?: string } }[];
}
interface YtVideos {
  items?: { id: string; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } }[];
}

export async function searchYouTube(query: string, publishedAfter: Date): Promise<SocialItem[]> {
  const key = env().YOUTUBE_API_KEY;
  if (!key) throw new ProviderNotConfigured("YouTube", "YOUTUBE_API_KEY");
  const p = new URLSearchParams({ part: "snippet", q: query, type: "video", order: "date", maxResults: "50", publishedAfter: publishedAfter.toISOString(), key });
  const res = await fetchJson<YtSearch>(`https://www.googleapis.com/youtube/v3/search?${p}`);
  const vids = (res?.items ?? []).filter((i) => i.id?.videoId);
  if (!vids.length) return [];
  const stats = await fetchJson<YtVideos>(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${vids.map((v) => v.id!.videoId).join(",")}&key=${key}`);
  const s = new Map((stats?.items ?? []).map((i) => [i.id, i.statistics]));
  return vids.map((v) => {
    const st = s.get(v.id!.videoId!);
    return {
      source: "YOUTUBE" as const,
      externalId: v.id!.videoId!,
      url: `https://www.youtube.com/watch?v=${v.id!.videoId}`,
      channel: v.snippet?.channelTitle,
      author: v.snippet?.channelTitle,
      authorId: v.snippet?.channelId,
      title: v.snippet?.title,
      text: [v.snippet?.title, v.snippet?.description].filter(Boolean).join("\n"),
      publishedAt: v.snippet?.publishedAt ? new Date(v.snippet.publishedAt) : new Date(),
      views: st?.viewCount ? Number(st.viewCount) : undefined,
      likes: st?.likeCount ? Number(st.likeCount) : undefined,
      comments: st?.commentCount ? Number(st.commentCount) : undefined,
    };
  });
}

// ── Telegram Bot API (only chats the bot was added to) ───────────────────
interface TgUpdate {
  update_id: number;
  channel_post?: TgMessage;
  message?: TgMessage;
}
interface TgMessage {
  message_id: number;
  date: number;
  text?: string;
  caption?: string;
  chat: { id: number; title?: string; username?: string; type: string };
  from?: { id: number; username?: string };
  views?: number;
}

export function normalizeTelegram(updates: TgUpdate[]): SocialItem[] {
  const out: SocialItem[] = [];
  for (const u of updates) {
    const m = u.channel_post ?? u.message;
    if (!m) continue;
    const text = m.text ?? m.caption;
    if (!text) continue;
    // Only public chats (with a username) produce linkable, citable posts
    const isPublic = !!m.chat.username;
    if (!isPublic) continue;
    out.push({
      source: "TELEGRAM",
      externalId: `${m.chat.id}:${m.message_id}`,
      url: `https://t.me/${m.chat.username}/${m.message_id}`,
      channel: m.chat.title ?? m.chat.username,
      author: m.from?.username ?? m.chat.username,
      authorId: String(m.from?.id ?? m.chat.id),
      text,
      publishedAt: new Date(m.date * 1000),
      views: m.views,
    });
  }
  return out;
}

export async function fetchTelegram(offset?: number): Promise<{ items: SocialItem[]; nextOffset?: number }> {
  const token = env().TELEGRAM_BOT_TOKEN;
  if (!token) throw new ProviderNotConfigured("Telegram", "TELEGRAM_BOT_TOKEN");
  const p = new URLSearchParams({ timeout: "0", allowed_updates: JSON.stringify(["channel_post", "message"]) });
  if (offset) p.set("offset", String(offset));
  const res = await fetchJson<{ ok: boolean; result?: TgUpdate[] }>(`https://api.telegram.org/bot${token}/getUpdates?${p}`);
  const updates = res?.result ?? [];
  const last = updates.length ? updates[updates.length - 1].update_id + 1 : offset;
  return { items: normalizeTelegram(updates), nextOffset: last };
}

// ── Discord (bot, only channels it was invited to) ───────────────────────
interface DiscordMessage {
  id: string;
  content: string;
  timestamp: string;
  author: { id: string; username: string; bot?: boolean };
  guild_id?: string;
}

export async function fetchDiscordChannel(channelId: string, after?: string): Promise<SocialItem[]> {
  const token = env().DISCORD_BOT_TOKEN;
  if (!token) throw new ProviderNotConfigured("Discord", "DISCORD_BOT_TOKEN");
  const p = new URLSearchParams({ limit: "100" });
  if (after) p.set("after", after);
  const msgs = (await fetchJson<DiscordMessage[]>(`https://discord.com/api/v10/channels/${channelId}/messages?${p}`, { headers: { authorization: `Bot ${token}` } })) ?? [];
  return msgs
    .filter((m) => m.content && !m.author.bot)
    .map((m) => ({
      source: "DISCORD" as const,
      externalId: m.id,
      url: m.guild_id ? `https://discord.com/channels/${m.guild_id}/${channelId}/${m.id}` : undefined,
      channel: channelId,
      author: m.author.username,
      authorId: m.author.id,
      text: m.content,
      publishedAt: new Date(m.timestamp),
    }));
}

// ── Keyless public feeds (Atom) ──────────────────────────────────────────
// Reddit publishes an RSS/Atom feed for every public subreddit, and YouTube one for every
// channel. These are official, public feed endpoints meant for feed readers; we poll a few
// of them at feed-reader frequency and never log in or bypass anything.

const atom = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", textNodeName: "#text" });
const txt = (v: unknown): string => (v === null || v === undefined ? "" : typeof v === "object" ? txt((v as Record<string, unknown>)["#text"]) : String(v));
const entries = (xml: string): Record<string, unknown>[] => {
  const e = atom.parse(xml)?.feed?.entry;
  return e ? (Array.isArray(e) ? e : [e]) : [];
};

export function parseRedditAtom(xml: string, sub: string): SocialItem[] {
  const out: SocialItem[] = [];
  for (const e of entries(xml)) {
    const id = txt(e.id); // "t3_abc123"
    const link = (e.link as Record<string, string> | undefined)?.["@_href"];
    const author = txt((e.author as Record<string, unknown> | undefined)?.name).replace(/^\/u\//, "");
    const title = stripHtml(txt(e.title));
    if (!id || !title) continue;
    const date = txt(e.published) || txt(e.updated);
    const body = stripHtml(txt(e.content))
      .replace(/submitted by\s+\/u\/\S+.*$/i, "")
      .trim();
    out.push({
      source: "REDDIT",
      externalId: id,
      url: link,
      channel: `r/${sub}`,
      author: author || undefined,
      title,
      text: [title, body].filter(Boolean).join("\n\n").slice(0, 5000),
      publishedAt: date ? new Date(date) : new Date(),
    });
  }
  return out;
}

export async function fetchRedditRss(): Promise<SocialItem[]> {
  const e = env();
  const items: SocialItem[] = [];
  let ok = 0;
  let lastErr: unknown;
  for (const sub of e.redditSubreddits) {
    try {
      const xml = await fetchText(`https://www.reddit.com/r/${encodeURIComponent(sub)}/new/.rss?limit=50`, { headers: { "user-agent": e.REDDIT_USER_AGENT, accept: "application/atom+xml" }, retries: 1 });
      items.push(...parseRedditAtom(xml, sub));
      ok++;
    } catch (err) {
      lastErr = err;
    }
  }
  if (!ok && lastErr) throw lastErr;
  return items;
}

export function parseYouTubeAtom(xml: string): SocialItem[] {
  const out: SocialItem[] = [];
  for (const e of entries(xml)) {
    const vid = txt(e["yt:videoId"]);
    if (!vid) continue;
    const group = (e["media:group"] ?? {}) as Record<string, unknown>;
    const author = e.author as Record<string, unknown> | undefined;
    const title = txt(e.title);
    const stats = (group["media:community"] as Record<string, unknown> | undefined)?.["media:statistics"] as Record<string, string> | undefined;
    out.push({
      source: "YOUTUBE",
      externalId: vid,
      url: `https://www.youtube.com/watch?v=${vid}`,
      channel: txt(author?.name),
      author: txt(author?.name),
      authorId: txt(e["yt:channelId"]) || undefined,
      title,
      text: [title, txt(group["media:description"])].filter(Boolean).join("\n").slice(0, 5000),
      publishedAt: new Date(txt(e.published) || Date.now()),
      views: stats?.["@_views"] ? Number(stats["@_views"]) : undefined,
    });
  }
  return out;
}

export async function fetchYouTubeChannels(channelIds: string[]): Promise<SocialItem[]> {
  const items: SocialItem[] = [];
  for (const id of channelIds.slice(0, 30)) {
    const xml = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(id)}`, { headers: { accept: "application/atom+xml" }, retries: 1, allow404: true }).catch(() => "");
    if (xml) items.push(...parseYouTubeAtom(xml));
  }
  return items;
}

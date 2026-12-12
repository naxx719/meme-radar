import "server-only";
import { prisma } from "../db";
import { env } from "@/lib/env";

/**
 * Status of every social / news integration, combining configuration (which credentials are
 * present — never their values) with what actually happened on the last runs. "collecting"
 * is only reported when a run succeeded recently, never just because a key exists.
 */
export type IntegrationState = "collecting" | "configured_idle" | "error" | "needs_config" | "disabled";

export interface IntegrationStatus {
  id: string;
  label: string;
  state: IntegrationState;
  mode: string; // how it collects, e.g. "Official API (OAuth)" or "Public RSS feeds (no key)"
  needs: string[]; // env vars still missing for full functionality
  howTo: string;
  lastSuccessAt: string | null;
  lastItemCount: number | null;
  lastError: string | null;
  consecutiveFailures: number;
}

const RECENT_MS = 6 * 3600000;

export async function integrationStatus(): Promise<IntegrationStatus[]> {
  const e = env();
  const rows = await prisma.dataSourceStatus.findMany({ where: { id: { in: ["x", "reddit", "youtube", "telegram", "discord", "rss", "cryptopanic"] } } });
  const by = new Map(rows.map((r) => [r.id, r]));
  const defs: { id: string; label: string; configured: boolean; mode: string; needs: string[]; howTo: string; disabled?: boolean }[] = [
    {
      id: "x", label: "X / Twitter", configured: !!e.X_BEARER_TOKEN, mode: "Official X API v2 recent search", needs: e.X_BEARER_TOKEN ? [] : ["X_BEARER_TOKEN"],
      howTo: "X's API has no free read access: a paid plan (Basic or higher) is required. Create an app at developer.x.com and set its bearer token.",
    },
    {
      id: "reddit", label: "Reddit", configured: !!(e.REDDIT_CLIENT_ID && e.REDDIT_CLIENT_SECRET) || e.redditRss,
      mode: e.REDDIT_CLIENT_ID && e.REDDIT_CLIENT_SECRET ? "Official API (application-only OAuth)" : e.redditRss ? "Reddit's public RSS feeds (no key, posts only)" : "Off",
      needs: e.REDDIT_CLIENT_ID && e.REDDIT_CLIENT_SECRET ? [] : ["REDDIT_CLIENT_ID", "REDDIT_CLIENT_SECRET"],
      howTo: "Works without a key through Reddit's public RSS feeds (new posts only). For comments, scores and higher limits create a 'script' app at reddit.com/prefs/apps.",
      disabled: !(e.REDDIT_CLIENT_ID && e.REDDIT_CLIENT_SECRET) && !e.redditRss,
    },
    {
      id: "youtube", label: "YouTube", configured: !!e.YOUTUBE_API_KEY || e.youtubeChannelIds.length > 0,
      mode: e.YOUTUBE_API_KEY ? "YouTube Data API v3 search" : e.youtubeChannelIds.length ? "Channel RSS feeds (no key)" : "Not configured",
      needs: e.YOUTUBE_API_KEY ? [] : ["YOUTUBE_API_KEY", "or YOUTUBE_CHANNEL_IDS"],
      howTo: "Set YOUTUBE_API_KEY (free quota, Google Cloud console) for keyword search, or list channel IDs in YOUTUBE_CHANNEL_IDS to follow specific channels without a key.",
    },
    {
      id: "telegram", label: "Telegram", configured: !!e.TELEGRAM_BOT_TOKEN, mode: "Official Bot API (channels the bot was added to)", needs: e.TELEGRAM_BOT_TOKEN ? [] : ["TELEGRAM_BOT_TOKEN"],
      howTo: "Create a bot with @BotFather and add it to public channels or groups whose admins allow it. Telegram bots cannot read channels they are not members of.",
    },
    {
      id: "discord", label: "Discord", configured: !!(e.DISCORD_BOT_TOKEN && e.discordChannelIds.length), mode: "Official Bot API (invited channels only)",
      needs: [...(e.DISCORD_BOT_TOKEN ? [] : ["DISCORD_BOT_TOKEN"]), ...(e.discordChannelIds.length ? [] : ["DISCORD_CHANNEL_IDS"])],
      howTo: "Create a bot at discord.com/developers, enable the Message Content intent, have a server admin invite it, then list the channel IDs.",
    },
    { id: "rss", label: "Crypto news (RSS)", configured: true, mode: "Public RSS feeds (no key)", needs: [], howTo: "Default feeds are built in; add more with RSS_FEEDS." },
    { id: "cryptopanic", label: "CryptoPanic news", configured: !!e.CRYPTOPANIC_API_KEY, mode: "CryptoPanic API", needs: e.CRYPTOPANIC_API_KEY ? [] : ["CRYPTOPANIC_API_KEY"], howTo: "Optional news aggregator; free developer key at cryptopanic.com." },
  ];
  const now = Date.now();
  return defs.map((d) => {
    const r = by.get(d.id);
    const recentOk = !!r?.lastSuccessAt && now - r.lastSuccessAt.getTime() < RECENT_MS;
    let state: IntegrationState;
    if (d.disabled) state = "disabled";
    else if (!d.configured) state = "needs_config";
    else if (recentOk) state = "collecting";
    else if (r?.consecutiveFailures) state = "error";
    else state = "configured_idle";
    return {
      id: d.id,
      label: d.label,
      state,
      mode: d.mode,
      needs: d.needs,
      howTo: d.howTo,
      lastSuccessAt: r?.lastSuccessAt?.toISOString() ?? null,
      lastItemCount: r?.lastItemCount ?? null,
      lastError: state === "error" ? r?.lastError ?? null : null,
      consecutiveFailures: r?.consecutiveFailures ?? 0,
    };
  });
}

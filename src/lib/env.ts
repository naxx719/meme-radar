import "server-only";
import { z } from "zod";

/**
 * Server-side configuration. Never import this from client components:
 * the "server-only" import makes the build fail if that happens.
 */
const csv = (v: string | undefined) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().optional().default(""),
  ENABLED_CHAINS: z.string().optional().default("solana,ethereum,base,bsc"),
  ADMIN_TOKEN: z.string().optional().default(""),
  CRON_SECRET: z.string().optional().default(""),
  ALLOW_MOCK_DATA: z.string().optional().default("false"),
  COINGECKO_API_KEY: z.string().optional().default(""),
  COINGECKO_PLAN: z.enum(["demo", "pro"]).optional().default("demo"),
  BIRDEYE_API_KEY: z.string().optional().default(""),
  GOPLUS_ACCESS_TOKEN: z.string().optional().default(""),
  HONEYPOT_IS_API_KEY: z.string().optional().default(""),
  REDDIT_CLIENT_ID: z.string().optional().default(""),
  REDDIT_CLIENT_SECRET: z.string().optional().default(""),
  REDDIT_USER_AGENT: z.string().optional().default("memeradar/0.1 (research dashboard)"),
  REDDIT_SUBREDDITS: z.string().optional().default("memecoins,CryptoMoonShots,SatoshiStreetBets,solana,CryptoCurrency"),
  X_BEARER_TOKEN: z.string().optional().default(""),
  X_WATCH_ACCOUNTS: z.string().optional().default(""),
  X_MAX_QUERIES_PER_RUN: z.coerce.number().int().min(1).max(20).optional().default(3),
  YOUTUBE_API_KEY: z.string().optional().default(""),
  YOUTUBE_QUERIES: z.string().optional().default("memecoin,new meme coin solana"),
  TELEGRAM_BOT_TOKEN: z.string().optional().default(""),
  DISCORD_BOT_TOKEN: z.string().optional().default(""),
  DISCORD_CHANNEL_IDS: z.string().optional().default(""),
  RSS_FEEDS: z.string().optional().default(""),
  CRYPTOPANIC_API_KEY: z.string().optional().default(""),
  CRYPTOPANIC_API_URL: z.string().optional().default("https://cryptopanic.com/api/developer/v2"),
  LLM_PROVIDER: z.enum(["anthropic", "none"]).optional().default("anthropic"),
  ANTHROPIC_API_KEY: z.string().optional().default(""),
  LLM_MODEL: z.string().optional().default("claude-opus-5-5"),
  LLM_EFFORT: z.enum(["low", "medium", "high"]).optional().default("medium"),
  AI_ANALYSES_PER_RUN: z.coerce.number().int().min(0).max(100).optional().default(8),
  AI_NEWS_PER_RUN: z.coerce.number().int().min(0).max(100).optional().default(20),
  SMTP_URL: z.string().optional().default(""),
  ALERT_EMAIL_FROM: z.string().optional().default(""),
  // Solana launch data (Jupiter). Optional: the keyless host is used when unset.
  JUPITER_API_KEY: z.string().optional().default(""),
  // Keyless social sources: Reddit's public RSS feeds and YouTube channel RSS feeds.
  REDDIT_RSS_ENABLED: z.string().optional().default("true"),
  YOUTUBE_CHANNEL_IDS: z.string().optional().default(""),
  // Operational alerts when background jobs keep failing or the scheduler stops.
  OPS_WEBHOOK_URL: z.string().optional().default(""), // Discord or Slack incoming webhook
  OPS_TELEGRAM_CHAT_ID: z.string().optional().default(""), // uses TELEGRAM_BOT_TOKEN
  CRON_BUDGET_SECONDS: z.coerce.number().int().min(20).max(280).optional().default(200),
});

export type ServerEnv = z.infer<typeof schema> & {
  enabledChains: string[];
  redditSubreddits: string[];
  xWatchAccounts: string[];
  youtubeQueries: string[];
  discordChannelIds: string[];
  youtubeChannelIds: string[];
  redditRss: boolean;
  allowMock: boolean;
};

let cached: ServerEnv | null = null;

export function env(): ServerEnv {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      "Invalid server configuration: " +
        parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    );
  }
  const e = parsed.data;
  cached = {
    ...e,
    enabledChains: csv(e.ENABLED_CHAINS),
    redditSubreddits: csv(e.REDDIT_SUBREDDITS),
    xWatchAccounts: csv(e.X_WATCH_ACCOUNTS).map((h) => h.replace(/^@/, "")),
    youtubeQueries: csv(e.YOUTUBE_QUERIES),
    discordChannelIds: csv(e.DISCORD_CHANNEL_IDS),
    youtubeChannelIds: csv(e.YOUTUBE_CHANNEL_IDS),
    redditRss: e.REDDIT_RSS_ENABLED !== "false",
    allowMock: e.ALLOW_MOCK_DATA === "true",
  };
  return cached;
}

/** Reset cached env (tests only). */
export function __resetEnvCache() {
  cached = null;
}

export function jobIntervalOverride(job: string): number | undefined {
  const key = "JOB_INTERVAL_" + job.toUpperCase().replace(/[^A-Z0-9]/g, "_");
  const raw = process.env[key];
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n >= 10 ? n : undefined;
}

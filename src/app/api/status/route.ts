import { json, route } from "@/server/api";
import { prisma } from "@/server/db";
import { sourceDTO } from "@/server/queries";
import { JOBS } from "@/server/jobs/registry";
import { env } from "@/lib/env";
import { llmStatus } from "@/server/ai/provider";
import { SOURCE_LABELS } from "@/server/services/sourceStatus";
import { healthSummary } from "@/server/ops";
import { qualitySummary } from "@/server/services/quality";
import { integrationStatus } from "@/server/services/integrations";

export const dynamic = "force-dynamic";

/** Which keys are present (never their values). */
function configPresence() {
  const e = env();
  const has = (v: string) => !!v;
  return {
    coingecko: has(e.COINGECKO_API_KEY) ? "key" : "public (no key)",
    birdeye: has(e.BIRDEYE_API_KEY),
    goplus: has(e.GOPLUS_ACCESS_TOKEN) ? "token" : "public (no key)",
    reddit: has(e.REDDIT_CLIENT_ID) && has(e.REDDIT_CLIENT_SECRET),
    x: has(e.X_BEARER_TOKEN),
    youtube: has(e.YOUTUBE_API_KEY),
    telegram: has(e.TELEGRAM_BOT_TOKEN),
    discord: has(e.DISCORD_BOT_TOKEN) && e.discordChannelIds.length > 0,
    cryptopanic: has(e.CRYPTOPANIC_API_KEY),
    anthropic: has(e.ANTHROPIC_API_KEY),
    redis: has(e.REDIS_URL),
    adminToken: has(e.ADMIN_TOKEN),
    cronSecret: has(e.CRON_SECRET),
    jupiter: has(e.JUPITER_API_KEY) ? "key" : "keyless (lite-api)",
    opsNotifications: has(e.OPS_WEBHOOK_URL) || (has(e.OPS_TELEGRAM_CHAT_ID) && has(e.TELEGRAM_BOT_TOKEN)),
  };
}

export const GET = route(async () => {
  const [sources, configs, lastRuns, counts] = await Promise.all([
    prisma.dataSourceStatus.findMany(),
    prisma.jobConfig.findMany(),
    prisma.$queryRaw<{ job: string; status: string; startedAt: Date; finishedAt: Date | null; error: string | null; stats: unknown }[]>`
      SELECT DISTINCT ON (job) job, status, "startedAt", "finishedAt", error, stats FROM "JobRun" ORDER BY job, "startedAt" DESC`,
    prisma.$queryRaw<{ tokens: bigint; posts: bigint; articles: bigint; points: bigint }[]>`
      SELECT (SELECT COUNT(*) FROM "Token") AS tokens, (SELECT COUNT(*) FROM "SocialPost") AS posts,
             (SELECT COUNT(*) FROM "NewsArticle") AS articles, (SELECT COUNT(*) FROM "TokenPricePoint") AS points`,
  ]);
  const [health, quality, integrations] = await Promise.all([healthSummary(), qualitySummary(), integrationStatus()]);
  const lastOk = await prisma.$queryRaw<{ job: string; at: Date }[]>`SELECT job, MAX("finishedAt") AS at FROM "JobRun" WHERE status = 'ok' GROUP BY job`;
  const cfg = new Map(configs.map((c) => [c.id, c]));
  const run = new Map(lastRuns.map((r) => [r.job, r]));
  const ok = new Map(lastOk.map((r) => [r.job, r.at]));
  const srcMap = new Map(sources.map((s) => [s.id, s]));
  const workerSeen = lastRuns.reduce<Date | null>((m, r) => (!m || r.startedAt > m ? r.startedAt : m), null);
  return json({
    chains: env().enabledChains,
    mockDataAllowed: env().allowMock,
    workerLastActivity: workerSeen,
    workerIdleSeconds: workerSeen ? Math.round((Date.now() - workerSeen.getTime()) / 1000) : null,
    ai: llmStatus(),
    config: configPresence(),
    health,
    quality,
    integrations,
    counts: counts[0],
    sources: Object.keys(SOURCE_LABELS).map((id) => (srcMap.get(id) ? sourceDTO(srcMap.get(id)!) : { id, label: SOURCE_LABELS[id], configured: true, state: "never_run", lastSuccessAt: null, lastAttemptAt: null, lastErrorAt: null, lastError: null, consecutiveFailures: 0, lastItemCount: null })),
    jobs: JOBS.map((j) => ({
      name: j.name,
      label: j.label,
      description: j.description,
      defaultInterval: j.defaultInterval,
      intervalSeconds: cfg.get(j.name)?.intervalSeconds ?? j.defaultInterval,
      enabled: cfg.get(j.name)?.enabled ?? true,
      lastRun: run.get(j.name) ?? null,
      lastSuccessAt: ok.get(j.name) ?? null,
    })),
  });
});

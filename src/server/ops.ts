import "server-only";
import { prisma } from "./db";
import { env } from "@/lib/env";
import { log } from "./log";
import { fetchJson } from "./http";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Operational monitoring: detects failing jobs and scheduler gaps, records them as OpsEvent
 * rows (shown in Settings and /api/health) and sends a notification to the operator channel
 * (OPS_WEBHOOK_URL for Discord/Slack, OPS_TELEGRAM_CHAT_ID via the Telegram bot), once per
 * incident plus a recovery message.
 */

/** Jobs whose failure makes the product wrong or stale. */
export const CRITICAL_JOBS = ["market.update", "discovery.dexscreener", "discovery.geckoterminal", "discovery.jupiter", "quality.check", "risk.assess", "trend.compute", "paper.trade"];
const FAIL_STREAK = 3;
const STALE_MINUTES = 30;

export function opsChannels() {
  const e = env();
  return { webhook: !!e.OPS_WEBHOOK_URL, telegram: !!e.OPS_TELEGRAM_CHAT_ID && !!e.TELEGRAM_BOT_TOKEN };
}

async function notify(text: string): Promise<Record<string, string>> {
  const e = env();
  const out: Record<string, string> = {};
  if (e.OPS_WEBHOOK_URL) {
    try {
      // "content" for Discord, "text" for Slack: both are accepted and the other is ignored.
      await fetchJson(e.OPS_WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ content: text, text }), retries: 1 });
      out.webhook = "ok";
    } catch (err) {
      out.webhook = `error: ${(err as Error).message.slice(0, 200)}`;
    }
  }
  if (e.OPS_TELEGRAM_CHAT_ID && e.TELEGRAM_BOT_TOKEN) {
    try {
      await fetchJson(`https://api.telegram.org/bot${e.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: e.OPS_TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }), retries: 1 });
      out.telegram = "ok";
    } catch (err) {
      out.telegram = `error: ${(err as Error).message.slice(0, 200)}`;
    }
  }
  if (!Object.keys(out).length) out.none = "no operator channel configured (OPS_WEBHOOK_URL / OPS_TELEGRAM_CHAT_ID)";
  return out;
}

async function openIncident(kind: string, subject: string, message: string) {
  const existing = await prisma.opsEvent.findFirst({ where: { subject, resolvedAt: null, kind: { in: ["JOB_FAILING", "SCHEDULER_STALE"] } } });
  if (existing) return false;
  const deliveries = await notify(`⚠️ MemeRadar: ${message}`);
  await prisma.opsEvent.create({ data: { kind, subject, message, deliveries: deliveries as Prisma.InputJsonValue } });
  log.warn(`[ops] ${kind} ${subject}: ${message}`);
  return true;
}

async function resolveIncident(subject: string, kind: string, message: string) {
  const open = await prisma.opsEvent.findMany({ where: { subject, resolvedAt: null, kind: { in: ["JOB_FAILING", "SCHEDULER_STALE"] } } });
  if (!open.length) return false;
  await prisma.opsEvent.updateMany({ where: { id: { in: open.map((o) => o.id) } }, data: { resolvedAt: new Date() } });
  const deliveries = await notify(`✅ MemeRadar: ${message}`);
  await prisma.opsEvent.create({ data: { kind, subject, message, deliveries: deliveries as Prisma.InputJsonValue, resolvedAt: new Date() } });
  return true;
}

/**
 * Called at the start of each scheduler pass (before jobs run). A gap since the previous
 * pass means nothing ran in between — e.g. no visitors and no cron — and is recorded.
 */
export async function noteSchedulerPass(trigger: string) {
  const last = await prisma.jobRun.findFirst({ orderBy: { startedAt: "desc" }, select: { startedAt: true } });
  if (!last) return;
  const gapMin = (Date.now() - last.startedAt.getTime()) / 60000;
  if (gapMin > STALE_MINUTES) {
    await openIncident("SCHEDULER_STALE", "scheduler", `no background job ran for ${Math.round(gapMin)} minutes (resumed by ${trigger}). Configure a reliable scheduler: see Settings → Background jobs.`);
    await resolveIncident("scheduler", "SCHEDULER_RECOVERED", `background jobs resumed after a ${Math.round(gapMin)}-minute gap (trigger: ${trigger}).`);
  }
}

/** Called at the end of each scheduler pass: open/resolve incidents for critical jobs. */
export async function checkJobHealth() {
  const rows = await prisma.$queryRaw<{ job: string; status: string; error: string | null }[]>`
    SELECT job, status, error FROM (
      SELECT job, status, error, row_number() OVER (PARTITION BY job ORDER BY "startedAt" DESC) AS rn
      FROM "JobRun" WHERE job = ANY(${CRITICAL_JOBS}) AND status IN ('ok', 'error') AND "startedAt" > now() - interval '1 day'
    ) r WHERE rn <= ${FAIL_STREAK} ORDER BY job, rn`;
  const byJob = new Map<string, { status: string; error: string | null }[]>();
  for (const r of rows) byJob.set(r.job, [...(byJob.get(r.job) ?? []), r]);
  const opened: string[] = [];
  const resolved: string[] = [];
  for (const [job, runs] of byJob) {
    if (runs.length >= FAIL_STREAK && runs.every((r) => r.status === "error")) {
      const err = (runs[0].error ?? "").split("\n")[0].slice(0, 300);
      if (await openIncident("JOB_FAILING", job, `job ${job} failed ${FAIL_STREAK} times in a row: ${err}`)) opened.push(job);
    } else if (runs[0]?.status === "ok") {
      if (await resolveIncident(job, "JOB_RECOVERED", `job ${job} is succeeding again.`)) resolved.push(job);
    }
  }
  await prisma.opsEvent.deleteMany({ where: { ts: { lt: new Date(Date.now() - 30 * 86400000) } } });
  return { opened, resolved };
}

/** Health summary for /api/health and Settings. */
export async function healthSummary() {
  const [lastRun, lastMarket, openIncidents, recent] = await Promise.all([
    prisma.jobRun.findFirst({ orderBy: { startedAt: "desc" }, select: { startedAt: true, trigger: true } }),
    prisma.jobRun.findFirst({ where: { job: "market.update", status: "ok" }, orderBy: { startedAt: "desc" }, select: { finishedAt: true } }),
    prisma.opsEvent.findMany({ where: { resolvedAt: null }, orderBy: { ts: "desc" } }),
    prisma.opsEvent.findMany({ orderBy: { ts: "desc" }, take: 20 }),
  ]);
  const schedulerAgeMin = lastRun ? (Date.now() - lastRun.startedAt.getTime()) / 60000 : null;
  const marketAgeMin = lastMarket?.finishedAt ? (Date.now() - lastMarket.finishedAt.getTime()) / 60000 : null;
  const healthy = schedulerAgeMin !== null && schedulerAgeMin <= STALE_MINUTES && marketAgeMin !== null && marketAgeMin <= STALE_MINUTES && !openIncidents.some((i) => i.subject === "market.update");
  return {
    healthy,
    schedulerLastRunAt: lastRun?.startedAt ?? null,
    schedulerLastTrigger: lastRun?.trigger ?? null,
    marketDataLastOkAt: lastMarket?.finishedAt ?? null,
    staleThresholdMinutes: STALE_MINUTES,
    openIncidents: openIncidents.map((i) => ({ kind: i.kind, subject: i.subject, message: i.message, since: i.ts })),
    recentEvents: recent.map((i) => ({ kind: i.kind, subject: i.subject, message: i.message, ts: i.ts, resolvedAt: i.resolvedAt })),
    notificationChannels: opsChannels(),
  };
}

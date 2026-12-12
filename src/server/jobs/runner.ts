import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "../db";
import { log } from "../log";
import { jobIntervalOverride } from "@/lib/env";
import { JOBS, getJob } from "./registry";
import type { Prisma } from "@/generated/prisma/client";
import pg from "pg";
import { DeadlineError, timeLeftMs } from "../http";

/** Stable 32-bit key for pg advisory locks so only one process runs a job at a time. */
function lockKey(name: string): number {
  return createHash("sha1").update(`memeradar:${name}`).digest().readInt32BE(0);
}

export async function ensureJobConfigs() {
  for (const j of JOBS) {
    await prisma.jobConfig.upsert({
      where: { id: j.name },
      create: { id: j.name, intervalSeconds: jobIntervalOverride(j.name) ?? j.defaultInterval, enabled: true },
      update: {},
    });
  }
}

/**
 * Run one job under a session-level advisory lock. The lock is held on a dedicated
 * connection (not the Prisma pool) so lock and unlock happen in the same session, and the
 * lock is released automatically if the process dies.
 */
export type JobTrigger = "tick" | "cron" | "manual" | "worker" | "schedule";

/** Errors worth one immediate retry: transient network/provider failures, not budget exhaustion or bugs. */
function retryable(err: unknown): boolean {
  if (err instanceof DeadlineError) return false;
  const m = (err as Error)?.message ?? "";
  if (/time budget|rate limit|429|401|403|not configured|Unknown job/i.test(m)) return false;
  return /fetch failed|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket|timeout|aborted|5\d\d|Connection|terminat/i.test(m);
}

export async function runJob(name: string, trigger: JobTrigger = "schedule") {
  const job = getJob(name);
  if (!job) throw new Error(`Unknown job ${name}`);
  const key = lockKey(name);
  const lockConn = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL });
  await lockConn.connect();
  const { rows } = await lockConn.query<{ locked: boolean }>("SELECT pg_try_advisory_lock($1) AS locked", [key]);
  if (!rows[0]?.locked) {
    await lockConn.end();
    return { status: "skipped" as const, reason: "already running" };
  }
  const run = await prisma.jobRun.create({ data: { job: name, status: "running", trigger, stats: { trigger } } });
  const started = Date.now();
  let attempts = 1;
  try {
    let stats: unknown;
    try {
      stats = await job.run();
    } catch (err) {
      // One retry for transient failures, only if enough of the time budget is left.
      if (!retryable(err) || timeLeftMs() < 20_000) throw err;
      log.warn(`[job] ${name} attempt 1 failed (${(err as Error).message}); retrying once`);
      await new Promise((r) => setTimeout(r, 1500));
      attempts = 2;
      stats = await job.run();
    }
    await prisma.jobRun.update({ where: { id: run.id }, data: { status: "ok", attempts, finishedAt: new Date(), stats: { trigger, attempts, durationMs: Date.now() - started, ...(stats as object) } as Prisma.InputJsonValue } });
    log.info(`[job] ${name} ok in ${Date.now() - started}ms`, JSON.stringify(stats));
    return { status: "ok" as const, stats };
  } catch (err) {
    const msg = (err as Error).stack ?? String(err);
    await prisma.jobRun.update({ where: { id: run.id }, data: { status: "error", attempts, finishedAt: new Date(), error: msg.slice(0, 2000) } });
    log.error(`[job] ${name} failed:`, (err as Error).message);
    return { status: "error" as const, error: (err as Error).message };
  } finally {
    await lockConn.query("SELECT pg_advisory_unlock($1)", [key]).catch(() => {});
    await lockConn.end().catch(() => {});
  }
}

/** Due jobs with how overdue each is (time since last start ÷ interval; ≥ 1). */
export async function dueJobsWithLag(): Promise<{ name: string; lag: number }[]> {
  const configs = await prisma.jobConfig.findMany();
  const last = await prisma.$queryRaw<{ job: string; started: Date }[]>`
    SELECT job, MAX("startedAt") AS started FROM "JobRun" GROUP BY job`;
  const lastMap = new Map(last.map((l) => [l.job, l.started.getTime()]));
  const now = Date.now();
  return configs
    .filter((c) => c.enabled && getJob(c.id))
    .map((c) => ({ name: c.id, lag: (now - (lastMap.get(c.id) ?? 0)) / (c.intervalSeconds * 1000) }))
    .filter((j) => j.lag >= 1);
}

/** Jobs whose interval has elapsed since their last start. */
export async function dueJobs(): Promise<string[]> {
  const configs = await prisma.jobConfig.findMany();
  const last = await prisma.$queryRaw<{ job: string; started: Date }[]>`
    SELECT job, MAX("startedAt") AS started FROM "JobRun" GROUP BY job`;
  const lastMap = new Map(last.map((l) => [l.job, l.started.getTime()]));
  const now = Date.now();
  return configs.filter((c) => c.enabled && getJob(c.id) && now - (lastMap.get(c.id) ?? 0) >= c.intervalSeconds * 1000).map((c) => c.id);
}

/** Mark runs left "running" by a crashed process as errors. */
export async function recoverStaleRuns(olderThanMinutes = 30) {
  await prisma.jobRun.updateMany({ where: { status: "running", startedAt: { lt: new Date(Date.now() - olderThanMinutes * 60000) } }, data: { status: "error", error: "process stopped before the job finished", finishedAt: new Date() } });
}

export async function pruneJobRuns(keepDays = 7) {
  await prisma.jobRun.deleteMany({ where: { startedAt: { lt: new Date(Date.now() - keepDays * 86400000) } } });
}

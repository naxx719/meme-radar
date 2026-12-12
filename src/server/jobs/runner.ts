import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "../db";
import { log } from "../log";
import { jobIntervalOverride } from "@/lib/env";
import { JOBS, getJob } from "./registry";
import type { Prisma } from "@/generated/prisma/client";
import pg from "pg";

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
export async function runJob(name: string, trigger: "schedule" | "manual" = "schedule") {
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
  const run = await prisma.jobRun.create({ data: { job: name, status: "running", stats: { trigger } } });
  const started = Date.now();
  try {
    const stats = await job.run();
    await prisma.jobRun.update({ where: { id: run.id }, data: { status: "ok", finishedAt: new Date(), stats: { trigger, durationMs: Date.now() - started, ...(stats as object) } as Prisma.InputJsonValue } });
    log.info(`[job] ${name} ok in ${Date.now() - started}ms`, JSON.stringify(stats));
    return { status: "ok" as const, stats };
  } catch (err) {
    const msg = (err as Error).stack ?? String(err);
    await prisma.jobRun.update({ where: { id: run.id }, data: { status: "error", finishedAt: new Date(), error: msg.slice(0, 2000) } });
    log.error(`[job] ${name} failed:`, (err as Error).message);
    return { status: "error" as const, error: (err as Error).message };
  } finally {
    await lockConn.query("SELECT pg_advisory_unlock($1)", [key]).catch(() => {});
    await lockConn.end().catch(() => {});
  }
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

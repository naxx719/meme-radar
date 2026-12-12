import "server-only";
import { prisma } from "../db";
import { withDeadline } from "../http";
import { ensureChains } from "../services/bootstrap";
import { checkJobHealth, noteSchedulerPass } from "../ops";
import { dueJobs, ensureJobConfigs, pruneJobRuns, recoverStaleRuns, runJob, type JobTrigger } from "./runner";

const LEASE_ID = "__visitor_tick"; // kept for compatibility with existing rows; shared by every trigger
const MIN_GAP_SECONDS = 45;

// Fresh market data and discovery first; slower enrichment after.
export const PRIORITY = [
  "market.update",
  "discovery.dexscreener",
  "discovery.jupiter",
  "discovery.geckoterminal",
  "discovery.pumpfun",
  "market.jupiter",
  "quality.check",
  "market.shortterm",
  "risk.assess",
  "trend.compute",
  "paper.trade",
  "alerts.evaluate",
];

/**
 * Acquire the scheduler lease. The row's updatedAt holds the lease expiry: a pass may start
 * only when it is in the past. This makes visitor ticks, Vercel Schedules and any external
 * cron mutually exclusive, so passes never overlap (each job also holds its own advisory lock).
 */
async function acquireLease(seconds: number): Promise<boolean> {
  await prisma.$executeRaw`
    INSERT INTO "JobConfig" (id, "intervalSeconds", enabled, "updatedAt") VALUES (${LEASE_ID}, ${MIN_GAP_SECONDS}, false, 'epoch')
    ON CONFLICT (id) DO NOTHING`;
  const won = await prisma.$queryRaw<{ id: string }[]>`
    UPDATE "JobConfig" SET "updatedAt" = now() + make_interval(secs => ${seconds})
    WHERE id = ${LEASE_ID} AND "updatedAt" < now()
    RETURNING id`;
  return won.length > 0;
}

async function releaseLease() {
  // Keep a short minimum gap so a burst of visitors does not start back-to-back passes.
  await prisma.$executeRaw`UPDATE "JobConfig" SET "updatedAt" = now() + make_interval(secs => ${MIN_GAP_SECONDS}) WHERE id = ${LEASE_ID}`;
}

export interface PassOptions {
  trigger: JobTrigger;
  budgetMs: number; // stop starting new jobs after this
  deadlineMs: number; // hard stop for provider calls
}

export async function runSchedulerPass(o: PassOptions) {
  const leaseSeconds = Math.ceil(o.deadlineMs / 1000) + 30;
  if (!(await acquireLease(leaseSeconds))) return { ran: {}, skipped: "another scheduler pass is running or ran moments ago" };
  try {
    await noteSchedulerPass(o.trigger);
    await ensureChains();
    await ensureJobConfigs();
    await recoverStaleRuns(10);
    if (Math.random() < 0.05) await pruneJobRuns();
    const due = await dueJobs();
    const ordered = [...PRIORITY.filter((j) => due.includes(j)), ...due.filter((j) => !PRIORITY.includes(j))];
    const started = Date.now();
    const ran: Record<string, string> = {};
    await withDeadline(o.deadlineMs, async () => {
      for (const name of ordered) {
        if (Date.now() - started > o.budgetMs) break;
        ran[name] = (await runJob(name, o.trigger)).status;
      }
    });
    const health = await checkJobHealth();
    return { ran, deferred: ordered.filter((j) => !(j in ran)), health };
  } finally {
    await releaseLease();
  }
}

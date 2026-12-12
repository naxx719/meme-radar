import { json, route } from "@/server/api";
import { prisma } from "@/server/db";
import { dueJobs, ensureJobConfigs, recoverStaleRuns, runJob } from "@/server/jobs/runner";
import { withDeadline } from "@/server/http";
import { ensureChains } from "@/server/services/bootstrap";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const LEASE_ID = "__visitor_tick";
const LEASE_SECONDS = 50;
const BUDGET_MS = 25_000;
// Hard stop for provider calls, well inside maxDuration so results are still written.
const DEADLINE_MS = 42_000;
// Market data first so open pages see fresh prices soonest.
const PRIORITY = ["market.update", "discovery.dexscreener", "discovery.geckoterminal", "market.shortterm", "risk.assess", "trend.compute", "paper.trade", "alerts.evaluate"];

/**
 * Visitor-driven scheduler for hosts without an every-minute cron (e.g. Vercel Hobby).
 * Open pages call this about once a minute; an atomic database lease lets only one call per
 * 50 s run anything, so the cost is the same as one cron call per minute however many
 * visitors there are. It only runs jobs whose interval has elapsed.
 */
export const POST = route(async () => {
  await prisma.$executeRaw`
    INSERT INTO "JobConfig" (id, "intervalSeconds", enabled, "updatedAt") VALUES (${LEASE_ID}, ${LEASE_SECONDS}, false, 'epoch')
    ON CONFLICT (id) DO NOTHING`;
  const won = await prisma.$queryRaw<{ id: string }[]>`
    UPDATE "JobConfig" SET "updatedAt" = now()
    WHERE id = ${LEASE_ID} AND "updatedAt" < now() - make_interval(secs => ${LEASE_SECONDS})
    RETURNING id`;
  if (!won.length) return json({ ran: {}, skipped: "another tick ran recently" });
  await ensureChains();
  await ensureJobConfigs();
  await recoverStaleRuns(10);
  const due = await dueJobs();
  const ordered = [...PRIORITY.filter((j) => due.includes(j)), ...due.filter((j) => !PRIORITY.includes(j))];
  const started = Date.now();
  const ran: Record<string, string> = {};
  await withDeadline(DEADLINE_MS, async () => {
    for (const name of ordered) {
      if (Date.now() - started > BUDGET_MS) break;
      ran[name] = (await runJob(name)).status;
    }
  });
  return json({ ran });
});

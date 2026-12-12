import type { NextRequest } from "next/server";
import { ApiError, json, requireAdmin, route } from "@/server/api";
import { env } from "@/lib/env";
import { withDeadline } from "@/server/http";
import { dueJobs, ensureJobConfigs, pruneJobRuns, recoverStaleRuns, runJob } from "@/server/jobs/runner";
import { ensureChains } from "@/server/services/bootstrap";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * For serverless hosting without a long-running worker: call every minute from a scheduler
 * (e.g. Vercel Cron) with ?secret=CRON_SECRET or Authorization: Bearer CRON_SECRET.
 * Runs due jobs sequentially for up to ~50 s; a job already started may take longer.
 */
export const GET = route(async (req: NextRequest) => {
  const secret = env().CRON_SECRET;
  const given = req.nextUrl.searchParams.get("secret") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (secret) {
    if (given !== secret) throw new ApiError(401, "Invalid cron secret");
  } else requireAdmin(req);
  await ensureChains();
  await ensureJobConfigs();
  await recoverStaleRuns(10);
  if (new Date().getUTCMinutes() === 0) await pruneJobRuns();
  const started = Date.now();
  const results: Record<string, unknown> = {};
  const due = await dueJobs();
  await withDeadline(240_000, async () => {
    for (const name of due) {
      // Short budget: the scheduler calls every minute, so leftover due jobs run on the next call.
      if (Date.now() - started > 50_000) break;
      results[name] = (await runJob(name)).status;
    }
  });
  return json({ ran: results });
});

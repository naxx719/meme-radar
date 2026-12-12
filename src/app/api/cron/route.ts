import type { NextRequest } from "next/server";
import { ApiError, json, requireAdmin, route } from "@/server/api";
import { env } from "@/lib/env";
import { runSchedulerPass } from "@/server/jobs/scheduler";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Scheduled pass for Vercel Schedules or an external cron service. Authenticate with
 * Authorization: Bearer CRON_SECRET (Vercel sends this automatically when CRON_SECRET is set)
 * or ?secret=CRON_SECRET. Runs due jobs for up to CRON_BUDGET_SECONDS; it shares a lease with
 * the visitor tick, so passes never overlap.
 */
export const GET = route(async (req: NextRequest) => {
  const secret = env().CRON_SECRET;
  const given = req.nextUrl.searchParams.get("secret") ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (secret) {
    if (given !== secret) throw new ApiError(401, "Invalid cron secret");
  } else requireAdmin(req);
  const budget = env().CRON_BUDGET_SECONDS * 1000;
  return json(await runSchedulerPass({ trigger: "cron", budgetMs: budget, deadlineMs: Math.min(budget + 40_000, 280_000) }));
});

import { json, route } from "@/server/api";
import { runSchedulerPass } from "@/server/jobs/scheduler";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Visitor-driven scheduler pass: open pages call this about once a minute. The shared
 * scheduler lease lets only one pass run at a time across visitors, Vercel Schedules and any
 * external cron, so the cost is the same however many visitors there are.
 */
export const POST = route(async () => json(await runSchedulerPass({ trigger: "tick", budgetMs: 25_000, deadlineMs: 42_000 })));

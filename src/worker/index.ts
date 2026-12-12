/**
 * Background worker: runs every scheduled job at its configured interval.
 *   npm run worker
 * Multiple workers are safe: each job takes a Postgres advisory lock.
 */
import "dotenv/config";
import { dueJobs, ensureJobConfigs, pruneJobRuns, recoverStaleRuns, runJob } from "@/server/jobs/runner";
import { ensureChains } from "@/server/services/bootstrap";
import { log } from "@/server/log";
import { env } from "@/lib/env";

const TICK_MS = 5000;
const MAX_CONCURRENT = 4;
const running = new Set<string>();
let stopping = false;

async function tick() {
  if (stopping) return;
  const due = (await dueJobs()).filter((j) => !running.has(j));
  for (const name of due) {
    if (running.size >= MAX_CONCURRENT) break;
    running.add(name);
    runJob(name, "worker")
      .catch((e) => log.error(`[worker] ${name}`, e))
      .finally(() => running.delete(name));
  }
}

async function main() {
  env(); // validate configuration early
  log.info(`[worker] starting; chains=${env().enabledChains.join(",")}`);
  await ensureChains();
  await ensureJobConfigs();
  await recoverStaleRuns();
  await pruneJobRuns();
  setInterval(() => pruneJobRuns().catch(() => {}), 6 * 3600000);
  const loop = async () => {
    try {
      await tick();
    } catch (e) {
      log.error("[worker] tick failed", (e as Error).message);
    }
    if (!stopping) setTimeout(loop, TICK_MS);
  };
  loop();
}

for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, async () => {
    stopping = true;
    log.info(`[worker] ${sig} received, waiting for ${running.size} job(s)…`);
    const deadline = Date.now() + 30000;
    while (running.size && Date.now() < deadline) await new Promise((r) => setTimeout(r, 500));
    process.exit(0);
  });
}

main().catch((e) => {
  log.error("[worker] fatal", e);
  process.exit(1);
});

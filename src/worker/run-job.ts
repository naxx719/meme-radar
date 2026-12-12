/** Run a single job once: npm run job -- market.update */
import "dotenv/config";
import { ensureJobConfigs, runJob } from "@/server/jobs/runner";
import { JOBS } from "@/server/jobs/registry";
import { ensureChains } from "@/server/services/bootstrap";

const name = process.argv[2];
if (!name || name === "list") {
  console.log("Usage: npm run job -- <job-name>\nJobs:\n" + JOBS.map((j) => `  ${j.name.padEnd(26)} ${j.description}`).join("\n"));
  process.exit(name ? 0 : 1);
}
await ensureChains();
await ensureJobConfigs();
const res = await runJob(name, "manual");
console.log(JSON.stringify(res, null, 2));
process.exit(res.status === "error" ? 1 : 0);

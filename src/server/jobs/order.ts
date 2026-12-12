/** Pure job-ordering logic for scheduler passes (no I/O, unit-tested). */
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
 * Run order: fresh prices first, then any job that is badly overdue (≥ 3× its interval, so
 * slow jobs are never starved by fast ones that are due on every pass), then priority order,
 * then everything else by how overdue it is.
 */
export function orderJobs(due: { name: string; lag: number }[]): string[] {
  const rank = (n: string) => (PRIORITY.includes(n) ? PRIORITY.indexOf(n) : PRIORITY.length);
  const first = due.filter((j) => j.name === "market.update");
  const starved = due.filter((j) => j.name !== "market.update" && j.lag >= 3).sort((a, b) => b.lag - a.lag);
  const rest = due.filter((j) => j.name !== "market.update" && j.lag < 3).sort((a, b) => rank(a.name) - rank(b.name) || b.lag - a.lag);
  return [...first, ...starved, ...rest].map((j) => j.name);
}


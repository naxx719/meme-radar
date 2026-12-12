import { describe, expect, it } from "vitest";
import { orderJobs } from "@/server/jobs/order";

describe("scheduler job order", () => {
  it("runs market data first, then priority order", () => {
    expect(orderJobs([{ name: "trend.compute", lag: 1.2 }, { name: "discovery.jupiter", lag: 1.1 }, { name: "market.update", lag: 1 }])).toEqual(["market.update", "discovery.jupiter", "trend.compute"]);
  });
  it("moves badly overdue jobs ahead so slow jobs are never starved", () => {
    const o = orderJobs([{ name: "discovery.dexscreener", lag: 1.5 }, { name: "paper.trade", lag: 6 }, { name: "trend.compute", lag: 4 }, { name: "market.update", lag: 1 }]);
    expect(o).toEqual(["market.update", "paper.trade", "trend.compute", "discovery.dexscreener"]);
  });
});

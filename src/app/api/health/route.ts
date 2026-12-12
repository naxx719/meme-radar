import { NextResponse } from "next/server";
import { route } from "@/server/api";
import { healthSummary } from "@/server/ops";

export const dynamic = "force-dynamic";

/**
 * Public health check for uptime monitors: 200 when background jobs ran recently and market
 * data is fresh, 503 otherwise. Point an external monitor at it to be alerted when nothing is
 * running (the app cannot notify about its own scheduler being stopped).
 */
export const GET = route(async () => {
  const h = await healthSummary();
  return NextResponse.json(h, { status: h.healthy ? 200 : 503, headers: { "cache-control": "no-store" } });
});

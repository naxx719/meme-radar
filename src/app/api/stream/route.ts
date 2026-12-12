import type { NextRequest } from "next/server";
import { prisma } from "@/server/db";
import { currentUserId } from "@/server/user";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Serverless hosts cap request duration: close after ~50 s and let EventSource reconnect.
export const maxDuration = 60;
const STREAM_LIFETIME_MS = 50_000;

/**
 * Server-Sent Events: pushes live price ticks for the tokens on screen (?tokens=id,id)
 * and new notifications for the visitor. Polls the database every 10s (data is written by
 * the worker), so many open tabs share the same upstream API budget.
 */
export async function GET(req: NextRequest) {
  let userId: string | null = null;
  try {
    userId = await currentUserId();
  } catch {
    userId = null;
  }
  const ids = (req.nextUrl.searchParams.get("tokens") ?? "").split(",").filter(Boolean).slice(0, 200);
  const encoder = new TextEncoder();
  let since = new Date();
  let lastTick = new Date(Date.now() - 15000);
  let timer: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      controller.enqueue(encoder.encode("retry: 3000\n\n"));
      send("hello", { at: new Date() });
      const poll = async () => {
        try {
          if (ids.length) {
            const tokens = await prisma.token.findMany({
              where: { id: { in: ids }, lastMarketUpdateAt: { gt: lastTick } },
              select: { id: true, priceUsd: true, priceChange5m: true, priceChange15m: true, priceChange1h: true, priceChange24h: true, buys1h: true, sells1h: true, marketCap: true, fdv: true, liquidityUsd: true, volume24h: true, volume1h: true, holders: true, lastMarketUpdateAt: true, trendScore: true, riskLevel: true },
            });
            lastTick = new Date();
            if (tokens.length) send("tick", tokens);
          }
          if (userId) {
            const notes = await prisma.notification.findMany({ where: { userId, createdAt: { gt: since } }, orderBy: { createdAt: "asc" }, take: 20 });
            if (notes.length) {
              since = notes[notes.length - 1].createdAt;
              send("notification", notes);
            }
          }
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          /* transient DB error: try again next interval */
        }
      };
      timer = setInterval(poll, 10000);
      const end = setTimeout(() => {
        clearInterval(timer);
        try {
          controller.close();
        } catch {}
      }, STREAM_LIFETIME_MS);
      req.signal.addEventListener("abort", () => clearTimeout(end));
      req.signal.addEventListener("abort", () => {
        clearInterval(timer);
        try {
          controller.close();
        } catch {}
      });
    },
    cancel() {
      clearInterval(timer);
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive", "x-accel-buffering": "no" } });
}

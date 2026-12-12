import type { NextRequest } from "next/server";
import { json, requireAdmin, route } from "@/server/api";
import { resetStrategy } from "@/server/paper/engine";

export const dynamic = "force-dynamic";
/** Admin only: wipes one strategy's simulated history and restores its virtual starting balance. */
export const POST = route(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  requireAdmin(req);
  const { id } = await ctx.params;
  await resetStrategy(id);
  return json({ ok: true });
});

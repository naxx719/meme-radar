import { z } from "zod";
import { ApiError, json, route } from "@/server/api";
import { currentUserId } from "@/server/user";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string; itemId: string }> };

async function own(id: string, itemId: string) {
  const userId = await currentUserId();
  const item = await prisma.watchlistItem.findFirst({ where: { id: itemId, watchlistId: id, watchlist: { userId } } });
  if (!item) throw new ApiError(404, "Item not found");
  return item;
}

export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id, itemId } = await params;
  const item = await own(id, itemId);
  const b = z.object({ buyPrice: z.number().positive().nullable().optional(), amount: z.number().positive().nullable().optional(), notes: z.string().max(500).nullable().optional() }).parse(await req.json());
  return json(await prisma.watchlistItem.update({ where: { id: item.id }, data: b }));
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id, itemId } = await params;
  const item = await own(id, itemId);
  await prisma.watchlistItem.delete({ where: { id: item.id } });
  return json({ ok: true });
});

import { z } from "zod";
import { ApiError, json, route } from "@/server/api";
import { currentUserId } from "@/server/user";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

async function own(id: string) {
  const userId = await currentUserId();
  const wl = await prisma.watchlist.findFirst({ where: { id, userId } });
  if (!wl) throw new ApiError(404, "Watchlist not found");
  return wl;
}

export const PATCH = route<Ctx>(async (req, { params }) => {
  const wl = await own((await params).id);
  const { name } = z.object({ name: z.string().trim().min(1).max(60) }).parse(await req.json());
  return json(await prisma.watchlist.update({ where: { id: wl.id }, data: { name } }));
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const wl = await own((await params).id);
  await prisma.watchlist.delete({ where: { id: wl.id } });
  return json({ ok: true });
});

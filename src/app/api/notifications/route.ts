import { z } from "zod";
import { json, route } from "@/server/api";
import { currentUserId } from "@/server/user";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const userId = await currentUserId();
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, include: { token: { select: { id: true, symbol: true, chainId: true, address: true, logoUrl: true } } } }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return json({ items, unread });
});

/** Mark notifications read: { ids: [...] } or { all: true }. */
export const POST = route(async (req) => {
  const userId = await currentUserId();
  const b = z.object({ ids: z.array(z.string()).optional(), all: z.boolean().optional() }).parse(await req.json());
  const r = await prisma.notification.updateMany({ where: { userId, readAt: null, ...(b.all ? {} : { id: { in: b.ids ?? [] } }) }, data: { readAt: new Date() } });
  return json({ updated: r.count });
});

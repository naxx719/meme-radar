import { ApiError, json, route } from "@/server/api";
import { currentUserId } from "@/server/user";
import { prisma } from "@/server/db";
import { AlertBody } from "@/server/schemas";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

async function own(id: string) {
  const userId = await currentUserId();
  const r = await prisma.alertRule.findFirst({ where: { id, userId } });
  if (!r) throw new ApiError(404, "Alert not found");
  return r;
}

export const PATCH = route<Ctx>(async (req, { params }) => {
  const r = await own((await params).id);
  const b = AlertBody.partial().parse(await req.json());
  return json(await prisma.alertRule.update({ where: { id: r.id }, data: { ...b, params: b.params as object | undefined } }));
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const r = await own((await params).id);
  await prisma.alertRule.delete({ where: { id: r.id } });
  return json({ ok: true });
});

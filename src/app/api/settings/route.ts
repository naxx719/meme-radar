import { z } from "zod";
import { json, requireAdmin, route } from "@/server/api";
import { currentUserId } from "@/server/user";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

const Prefs = z.object({
  defaultChain: z.string().nullable().optional(),
  minLiquidity: z.number().min(0).optional(),
  hideHighRisk: z.boolean().optional(),
  compactTables: z.boolean().optional(),
  telegramChatId: z.string().max(40).optional(),
  email: z.string().email().or(z.literal("")).optional(),
});

export const GET = route(async () => {
  const userId = await currentUserId();
  const pref = await prisma.userPreference.findUnique({ where: { userId } });
  return json({ preferences: pref?.data ?? {} });
});

/** { preferences } updates the visitor's preferences; { jobs } (admin) updates job schedules. */
export const PUT = route(async (req) => {
  const body = await req.json();
  const out: Record<string, unknown> = {};
  if (body.preferences) {
    const userId = await currentUserId();
    const data = Prefs.parse(body.preferences);
    const existing = await prisma.userPreference.findUnique({ where: { userId } });
    const merged = { ...((existing?.data as object) ?? {}), ...data };
    await prisma.userPreference.upsert({ where: { userId }, create: { userId, data: merged }, update: { data: merged } });
    out.preferences = merged;
  }
  if (body.jobs) {
    requireAdmin(req);
    const jobs = z.array(z.object({ id: z.string(), intervalSeconds: z.number().int().min(15).max(86400 * 7).optional(), enabled: z.boolean().optional() })).parse(body.jobs);
    for (const j of jobs) await prisma.jobConfig.update({ where: { id: j.id }, data: { intervalSeconds: j.intervalSeconds, enabled: j.enabled } });
    out.jobs = jobs.length;
  }
  return json(out);
});

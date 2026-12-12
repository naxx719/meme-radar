import { ApiError, json, route } from "@/server/api";
import { currentUserId } from "@/server/user";
import { prisma } from "@/server/db";
import { ALERT_DEFAULTS } from "@/server/services/alerts";
import { AlertBody } from "@/server/schemas";

export const dynamic = "force-dynamic";



export const GET = route(async () => {
  const userId = await currentUserId();
  const rules = await prisma.alertRule.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: { token: { select: { id: true, symbol: true, name: true, chainId: true, address: true, logoUrl: true } }, _count: { select: { notifications: true } } } });
  return json({ items: rules, defaults: ALERT_DEFAULTS });
});

export const POST = route(async (req) => {
  const userId = await currentUserId();
  const b = AlertBody.parse(await req.json());
  if (b.scope === "token" && !b.tokenId) throw new ApiError(400, "Choose a token for a token-scoped alert");
  if ((await prisma.alertRule.count({ where: { userId } })) >= 100) throw new ApiError(400, "Alert limit reached (100)");
  const rule = await prisma.alertRule.create({
    data: { userId, type: b.type, name: b.name, scope: b.scope, tokenId: b.scope === "token" ? b.tokenId : null, chainId: b.chainId ?? null, params: { ...ALERT_DEFAULTS[b.type], ...b.params } as object, channels: b.channels, cooldownMinutes: b.cooldownMinutes, enabled: b.enabled, lastCheckedAt: new Date() },
  });
  return json(rule, { status: 201 });
});

import { ApiError, json, route } from "@/server/api";
import { normalizeAddress } from "@/lib/address";
import { prisma } from "@/server/db";
import { refreshToken } from "@/server/services/onDemand";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
type Ctx = { params: Promise<{ chain: string; address: string }> };

export const POST = route<Ctx>(async (_req, { params }) => {
  const { chain, address } = await params;
  const addr = normalizeAddress(chain, decodeURIComponent(address));
  if (!addr) throw new ApiError(400, "Invalid chain or address");
  const token = await prisma.token.findUnique({ where: { chainId_address: { chainId: chain, address: addr } } });
  if (!token) throw new ApiError(404, "Token not tracked");
  if (token.lastMarketUpdateAt && Date.now() - token.lastMarketUpdateAt.getTime() < 20000) return json({ ok: true, throttled: true });
  return json(await refreshToken(token));
});

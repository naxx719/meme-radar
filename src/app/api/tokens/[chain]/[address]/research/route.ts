import { prisma } from "@/server/db";
import { ApiError, json, route } from "@/server/api";
import { normalizeAddress } from "@/lib/address";
import { researchBrief } from "@/server/services/research";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ chain: string; address: string }> };

export const GET = route<Ctx>(async (_req, { params }) => {
  const { chain, address } = await params;
  const addr = normalizeAddress(chain, decodeURIComponent(address));
  if (!addr) throw new ApiError(400, "Invalid chain or address");
  const t = await prisma.token.findUnique({ where: { chainId_address: { chainId: chain, address: addr } }, select: { id: true } });
  if (!t) throw new ApiError(404, "Token not tracked yet");
  return json(await researchBrief(t.id));
});

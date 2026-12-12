import { ApiError, json, route } from "@/server/api";
import { normalizeAddress } from "@/lib/address";
import { prisma } from "@/server/db";
import { analyzeToken } from "@/server/ai/tokenAnalysis";

export const dynamic = "force-dynamic";
export const maxDuration = 120;
type Ctx = { params: Promise<{ chain: string; address: string }> };

/** On-demand analysis (rate limited to one per token per 10 minutes). */
export const POST = route<Ctx>(async (_req, { params }) => {
  const { chain, address } = await params;
  const addr = normalizeAddress(chain, decodeURIComponent(address));
  if (!addr) throw new ApiError(400, "Invalid chain or address");
  const token = await prisma.token.findUnique({ where: { chainId_address: { chainId: chain, address: addr } } });
  if (!token) throw new ApiError(404, "Token not tracked");
  const last = await prisma.aiAnalysis.findFirst({ where: { tokenId: token.id, trigger: "manual" }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (last && Date.now() - last.createdAt.getTime() < 10 * 60000) throw new ApiError(429, "An analysis was generated less than 10 minutes ago");
  const r = await analyzeToken(token, "manual");
  return json(r);
});

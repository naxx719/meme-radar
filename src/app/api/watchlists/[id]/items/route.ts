import { z } from "zod";
import { ApiError, json, route } from "@/server/api";
import { currentUserId } from "@/server/user";
import { prisma } from "@/server/db";
import { normalizeAddress } from "@/lib/address";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

const Body = z.object({
  tokenId: z.string().optional(),
  chainId: z.string().optional(),
  address: z.string().optional(),
  buyPrice: z.number().positive().nullable().optional(),
  amount: z.number().positive().nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export const POST = route<Ctx>(async (req, { params }) => {
  const userId = await currentUserId();
  const { id } = await params;
  const wl = await prisma.watchlist.findFirst({ where: { id, userId } });
  if (!wl) throw new ApiError(404, "Watchlist not found");
  const b = Body.parse(await req.json());
  let tokenId = b.tokenId;
  if (!tokenId && b.chainId && b.address) {
    const addr = normalizeAddress(b.chainId, b.address);
    if (!addr) throw new ApiError(400, "Invalid address");
    tokenId = (await prisma.token.findUnique({ where: { chainId_address: { chainId: b.chainId, address: addr } }, select: { id: true } }))?.id;
    if (!tokenId) throw new ApiError(404, "Token not tracked yet. Scan it in the Risk Scanner first to start tracking it.");
  }
  if (!tokenId) throw new ApiError(400, "tokenId or chainId+address required");
  const token = await prisma.token.findUnique({ where: { id: tokenId }, select: { priceUsd: true } });
  if (!token) throw new ApiError(404, "Token not found");
  const item = await prisma.watchlistItem.upsert({
    where: { watchlistId_tokenId: { watchlistId: wl.id, tokenId } },
    create: { watchlistId: wl.id, tokenId, priceWhenAdded: token.priceUsd, buyPrice: b.buyPrice ?? null, amount: b.amount ?? null, notes: b.notes ?? null },
    update: { buyPrice: b.buyPrice ?? undefined, amount: b.amount ?? undefined, notes: b.notes ?? undefined },
  });
  return json(item, { status: 201 });
});

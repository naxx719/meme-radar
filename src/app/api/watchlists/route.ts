import { z } from "zod";
import { json, route } from "@/server/api";
import { currentUserId } from "@/server/user";
import { prisma } from "@/server/db";
import { toTokenDTO, sparklines } from "@/server/queries";
import { computePnl } from "@/lib/pnl";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const userId = await currentUserId();
  let lists = await prisma.watchlist.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, include: { items: { include: { token: true }, orderBy: { addedAt: "desc" } } } });
  if (!lists.length) {
    await prisma.watchlist.create({ data: { userId, name: "My watchlist" } });
    lists = await prisma.watchlist.findMany({ where: { userId }, include: { items: { include: { token: true } } } });
  }
  const sp = await sparklines(lists.flatMap((l) => l.items.map((i) => i.tokenId)));
  return json({
    items: lists.map((l) => ({
      id: l.id,
      name: l.name,
      createdAt: l.createdAt,
      items: l.items.map((i) => ({
        id: i.id,
        addedAt: i.addedAt,
        priceWhenAdded: i.priceWhenAdded,
        buyPrice: i.buyPrice,
        amount: i.amount,
        notes: i.notes,
        pnl: computePnl({ buyPrice: i.buyPrice, amount: i.amount, currentPrice: i.token.priceUsd }),
        changeSinceAddedPct: i.priceWhenAdded && i.token.priceUsd != null ? ((i.token.priceUsd - i.priceWhenAdded) / i.priceWhenAdded) * 100 : null,
        token: toTokenDTO(i.token, { sparkline: sp.get(i.tokenId) ?? [] }),
      })),
    })),
  });
});

export const POST = route(async (req) => {
  const userId = await currentUserId();
  const { name } = z.object({ name: z.string().trim().min(1).max(60) }).parse(await req.json());
  const count = await prisma.watchlist.count({ where: { userId } });
  if (count >= 20) return json({ error: "Watchlist limit reached (20)" }, { status: 400 });
  return json(await prisma.watchlist.create({ data: { userId, name } }), { status: 201 });
});

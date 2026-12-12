import { ApiError, json, qStr, route } from "@/server/api";
import { normalizeAddress } from "@/lib/address";
import { prisma } from "@/server/db";
import { ohlcv, type Timeframe } from "@/server/providers/geckoterminal";
import { cached } from "@/server/cache";
import { withSource } from "@/server/services/sourceStatus";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ chain: string; address: string }> };

const TF: Record<string, { tf: Timeframe; aggregate: number; ttl: number }> = {
  "5m": { tf: "minute", aggregate: 5, ttl: 60 },
  "15m": { tf: "minute", aggregate: 15, ttl: 120 },
  "1h": { tf: "hour", aggregate: 1, ttl: 300 },
  "4h": { tf: "hour", aggregate: 4, ttl: 600 },
  "1d": { tf: "day", aggregate: 1, ttl: 1800 },
};

/** Candles from GeckoTerminal for the token's primary pool (cached; marked unavailable on failure). */
export const GET = route<Ctx>(async (req, { params }) => {
  const { chain, address } = await params;
  const addr = normalizeAddress(chain, decodeURIComponent(address));
  if (!addr) throw new ApiError(400, "Invalid chain or address");
  const token = await prisma.token.findUnique({ where: { chainId_address: { chainId: chain, address: addr } }, select: { primaryPairAddress: true } });
  if (!token?.primaryPairAddress) return json({ candles: [], available: false, reason: "No pool known for this token" });
  const key = qStr(req, "tf") ?? "15m";
  const cfg = TF[key] ?? TF["15m"];
  const candles = await cached(`ohlcv:${chain}:${token.primaryPairAddress}:${key}`, cfg.ttl, async () =>
    withSource("geckoterminal", () => ohlcv(chain, token.primaryPairAddress!, cfg.tf, cfg.aggregate, 300)),
  );
  if (!candles) return json({ candles: [], available: false, reason: "Chart provider unavailable; showing recorded price history instead" });
  return json({ candles, available: true, source: "geckoterminal", pool: token.primaryPairAddress });
});

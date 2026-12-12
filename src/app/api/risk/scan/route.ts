import { z } from "zod";
import { ApiError, json, route } from "@/server/api";
import { addressFamily, normalizeAddress } from "@/lib/address";
import { CHAINS } from "@/lib/chains";
import { scanAddress } from "@/server/services/onDemand";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

const Body = z.object({ chainId: z.string().optional(), address: z.string().min(20).max(64) });

/** Look up any contract: verify it on DEX data, run security providers and the risk engine. */
export const POST = route(async (req) => {
  const body = Body.parse(await req.json());
  const raw = body.address.trim();
  const family = addressFamily(raw);
  if (!family) throw new ApiError(400, "That does not look like an EVM (0x…) or Solana address");
  const chains = body.chainId ? [body.chainId] : family === "solana" ? ["solana"] : CHAINS.filter((c) => c.isEvm).map((c) => c.id);
  for (const chainId of chains) {
    const addr = normalizeAddress(chainId, raw);
    if (!addr) continue;
    const res = await scanAddress(chainId, addr);
    if (res && "unavailable" in res) throw new ApiError(503, "The DEX data provider (DexScreener) is unreachable right now, so the address could not be verified. Try again later; see Settings for source status.");
    if (res) return json(res);
  }
  throw new ApiError(404, "No trading pairs found for this address on the supported chains. It may not be launched yet, or it is not a token contract.");
});

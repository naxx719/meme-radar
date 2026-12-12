import { getTokenDetail } from "@/server/queries";
import { ApiError, json, route } from "@/server/api";
import { normalizeAddress } from "@/lib/address";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ chain: string; address: string }> };

export const GET = route<Ctx>(async (_req, { params }) => {
  const { chain, address } = await params;
  const addr = normalizeAddress(chain, decodeURIComponent(address));
  if (!addr) throw new ApiError(400, "Invalid chain or address");
  const detail = await getTokenDetail(chain, addr);
  if (!detail) throw new ApiError(404, "Token not tracked yet. Use the Risk Scanner to look it up.");
  return json(detail);
});

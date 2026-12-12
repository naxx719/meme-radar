import { getSocial } from "@/server/queries";
import { json, qStr, route } from "@/server/api";

export const dynamic = "force-dynamic";
export const GET = route(async (req) => json(await getSocial({ chain: qStr(req, "chain"), source: qStr(req, "source"), tokenId: qStr(req, "tokenId") })));

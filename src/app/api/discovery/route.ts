import { getDiscoveryOverview } from "@/server/queries";
import { json, qStr, route } from "@/server/api";

export const dynamic = "force-dynamic";
export const GET = route(async (req) => json(await getDiscoveryOverview(qStr(req, "chain"))));

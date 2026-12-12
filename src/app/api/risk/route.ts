import { getRiskOverview } from "@/server/queries";
import { json, qNum, qStr, route } from "@/server/api";

export const dynamic = "force-dynamic";
export const GET = route(async (req) => json(await getRiskOverview({ chain: qStr(req, "chain"), level: qStr(req, "level"), page: qNum(req, "page") })));

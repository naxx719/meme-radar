import { getPaperOverview } from "@/server/paper/queries";
import { json, qStr, route } from "@/server/api";

export const dynamic = "force-dynamic";
export const GET = route(async (req) => json(await getPaperOverview(qStr(req, "strategy"))));

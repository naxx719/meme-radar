import { getNewLaunches } from "@/server/queries";
import { json, qNum, qStr, route } from "@/server/api";

export const dynamic = "force-dynamic";
export const GET = route(async (req) =>
  json(
    await getNewLaunches({
      chain: qStr(req, "chain"),
      maxAgeHours: qNum(req, "maxAgeHours"),
      minLiquidity: qNum(req, "minLiquidity"),
      maxLiquidity: qNum(req, "maxLiquidity"),
      minMcap: qNum(req, "minMcap"),
      maxMcap: qNum(req, "maxMcap"),
      minVolume: qNum(req, "minVolume"),
      risk: qStr(req, "risk")?.split(",").filter(Boolean),
      sort: qStr(req, "sort") ?? undefined,
      page: qNum(req, "page"),
    }),
  ),
);

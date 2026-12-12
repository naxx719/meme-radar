import { exploreTokens } from "@/server/queries";
import { json, qNum, qStr, route } from "@/server/api";

export const dynamic = "force-dynamic";
export const GET = route(async (req) =>
  json(
    await exploreTokens({
      q: qStr(req, "q"),
      chain: qStr(req, "chain"),
      sort: qStr(req, "sort") ?? undefined,
      dir: qStr(req, "dir") === "asc" ? "asc" : "desc",
      page: qNum(req, "page"),
      minLiquidity: qNum(req, "minLiquidity"),
      risk: qStr(req, "risk"),
    }),
  ),
);

import { getNews } from "@/server/queries";
import { json, qNum, qStr, route } from "@/server/api";

export const dynamic = "force-dynamic";
export const GET = route(async (req) =>
  json(await getNews({ category: qStr(req, "category"), tokenId: qStr(req, "tokenId"), q: qStr(req, "q"), includeDuplicates: qStr(req, "duplicates") === "1", page: qNum(req, "page") })),
);

import { json, route } from "@/server/api";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
/** Public, non-secret configuration the UI needs. */
export const GET = route(async () => {
  const e = env();
  return json({ chains: e.enabledChains, mockDataAllowed: e.allowMock });
});

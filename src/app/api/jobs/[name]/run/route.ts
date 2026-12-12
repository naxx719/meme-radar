import { ApiError, json, requireAdmin, route } from "@/server/api";
import { getJob } from "@/server/jobs/registry";
import { ensureJobConfigs, runJob } from "@/server/jobs/runner";
import { ensureChains } from "@/server/services/bootstrap";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
type Ctx = { params: Promise<{ name: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  requireAdmin(req);
  const { name } = await params;
  if (!getJob(name)) throw new ApiError(404, "Unknown job");
  await ensureChains();
  await ensureJobConfigs();
  return json(await runJob(name, "manual"));
});

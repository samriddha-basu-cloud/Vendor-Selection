import { route, ok, orgApi, ApiError } from "@/lib/api";
import { loadRfqBundle } from "@/lib/evaluation";

export const GET = route(async (_req, ctx) => {
  const s = await orgApi();
  const b = await loadRfqBundle(Number((await ctx.params).id), s.orgId);
  if (!b) throw new ApiError(404, "Not found");
  return ok(b);
});

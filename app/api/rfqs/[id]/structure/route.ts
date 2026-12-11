import { route, ok, orgApi, ApiError } from "@/lib/api";
import { loadRfqBundle } from "@/lib/evaluation";

export const GET = route(async (_req, ctx) => {
  await orgApi();
  const b = await loadRfqBundle(Number((await ctx.params).id));
  if (!b) throw new ApiError(404, "Not found");
  return ok(b);
});

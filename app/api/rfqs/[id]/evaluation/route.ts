import { route, ok, orgApi, ApiError } from "@/lib/api";
import { runEvaluation } from "@/lib/evaluation";

export const GET = route(async (_req, ctx) => {
  await orgApi();
  const ev = await runEvaluation(Number((await ctx.params).id));
  if (!ev) throw new ApiError(404, "Not found");
  return ok(ev.result);
});

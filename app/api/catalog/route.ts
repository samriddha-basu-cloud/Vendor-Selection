import { route, ok, orgApi } from "@/lib/api";
import { builderProps } from "@/lib/builder";

export const GET = route(async () => {
  await orgApi();
  return ok(await builderProps());
});

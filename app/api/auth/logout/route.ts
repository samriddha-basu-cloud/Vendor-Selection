import { ok, route } from "@/lib/api";
import { clearSession, ORG_COOKIE } from "@/lib/auth";

export const POST = route(async () => {
  await clearSession(ORG_COOKIE);
  return ok();
});

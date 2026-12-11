import { ok, route } from "@/lib/api";
import { clearSession, VENDOR_COOKIE } from "@/lib/auth";

export const POST = route(async () => {
  await clearSession(VENDOR_COOKIE);
  return ok();
});

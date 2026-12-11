import { route, body, ok, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { verifyPassword, setSession, VENDOR_COOKIE } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const b = await body(req);
  const v = await one("SELECT * FROM vendors WHERE email = lower($1)", [String(b.email || "").trim()]);
  if (!v || !(await verifyPassword(String(b.password || ""), v.password_hash))) throw new ApiError(401, "Invalid email or password");
  if (v.status === "blacklisted") throw new ApiError(403, "This account has been disabled. Please contact the purchaser.");
  const session = { kind: "vendor" as const, id: v.id, name: v.company_name, email: v.email };
  await setSession(VENDOR_COOKIE, session);
  await audit(session, "vendor.login", "vendor", v.id);
  return ok();
});

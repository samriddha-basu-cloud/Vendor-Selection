import { route, body, ok, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { verifyPassword, setSession, ORG_COOKIE } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const b = await body(req);
  const u = await one("SELECT * FROM users WHERE email = lower($1)", [String(b.email || "").trim()]);
  if (!u || !u.active || !(await verifyPassword(String(b.password || ""), u.password_hash))) throw new ApiError(401, "Invalid email or password");
  const session = { kind: "org" as const, id: u.id, name: u.name, email: u.email, role: u.role };
  await setSession(ORG_COOKIE, session);
  await audit(session, "auth.login", "user", u.id);
  return ok();
});

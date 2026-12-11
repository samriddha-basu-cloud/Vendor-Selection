import { route, body, ok, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { verifyPassword, setSession, ORG_COOKIE } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const b = await body(req);
  const u = await one(
    "SELECT u.*, o.name AS org_name, o.is_demo FROM users u JOIN organizations o ON o.id=u.org_id WHERE u.email = lower($1)",
    [String(b.email || "").trim()]
  );
  if (!u || !u.active || !(await verifyPassword(String(b.password || ""), u.password_hash))) throw new ApiError(401, "Invalid email or password");
  const session = { kind: "org" as const, id: u.id, name: u.name, email: u.email, role: u.role, orgId: u.org_id, orgName: u.org_name, demo: !!u.is_demo };
  await setSession(ORG_COOKIE, session);
  await audit(session, "auth.login", "user", u.id);
  return ok();
});

import { route, body, ok, orgApi, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const s = await orgApi();
  const b = await body(req);
  const u = await one("SELECT password_hash FROM users WHERE id=$1", [s.id]);
  if (!u || !(await verifyPassword(String(b.current || ""), u.password_hash))) throw new ApiError(400, "Current password is incorrect");
  if (String(b.next || "").length < 8) throw new ApiError(400, "New password must be at least 8 characters");
  await one("UPDATE users SET password_hash=$2 WHERE id=$1 RETURNING id", [s.id, await hashPassword(b.next)]);
  await audit(s, "user.password_changed", "user", s.id);
  return ok();
});

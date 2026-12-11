import { route, body, ok, orgApi, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { randomBytes } from "node:crypto";

export const PATCH = route(async (req, ctx) => {
  const s = await orgApi(["admin"]);
  const id = Number((await ctx.params).id);
  const b = await body(req);
  if (id === s.id && (b.role || b.active === false)) throw new ApiError(400, "You cannot change your own role or deactivate yourself");
  if (b.reset_password) {
    const password = randomBytes(6).toString("base64url");
    const r = await one("UPDATE users SET password_hash=$2 WHERE id=$1 AND org_id=$3 RETURNING id", [id, await hashPassword(password), s.orgId]);
    if (!r) throw new ApiError(404, "User not found");
    await audit(s, "user.password_reset", "user", id);
    return ok({ password });
  }
  if (b.role && !["admin", "buyer", "evaluator", "viewer"].includes(b.role)) throw new ApiError(400, "Invalid role");
  const u = await one("UPDATE users SET role=COALESCE($2, role), active=COALESCE($3, active) WHERE id=$1 AND org_id=$4 RETURNING id", [id, b.role ?? null, b.active ?? null, s.orgId]);
  if (!u) throw new ApiError(404, "User not found");
  await audit(s, "user.updated", "user", id, { role: b.role, active: b.active });
  return ok();
});

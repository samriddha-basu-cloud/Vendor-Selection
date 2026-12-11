import { route, body, ok, orgApi, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { randomBytes } from "node:crypto";

export const POST = route(async (req) => {
  const s = await orgApi(["admin"]);
  const b = await body(req);
  if (!b.name || !b.email) throw new ApiError(400, "Name and email are required");
  if (!["admin", "buyer", "evaluator", "viewer"].includes(b.role)) throw new ApiError(400, "Invalid role");
  const password = randomBytes(6).toString("base64url");
  if (await one("SELECT id FROM users WHERE email=lower($1)", [b.email])) throw new ApiError(409, "This email is already registered");
  const u = await one("INSERT INTO users (org_id, name, email, password_hash, role) VALUES ($5, $1, lower($2), $3, $4) RETURNING id", [b.name, b.email, await hashPassword(password), b.role, s.orgId]);
  await audit(s, "user.created", "user", u!.id, { email: b.email, role: b.role });
  return ok({ id: u!.id, password });
});

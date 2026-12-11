import { route, body, ok, vendorApi, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth";

export const POST = route(async (req) => {
  const s = await vendorApi();
  const b = await body(req);
  const v = await one("SELECT password_hash FROM vendors WHERE id=$1", [s.id]);
  if (!v || !(await verifyPassword(String(b.current || ""), v.password_hash))) throw new ApiError(400, "Current password is incorrect");
  if (String(b.next || "").length < 8) throw new ApiError(400, "New password must be at least 8 characters");
  await one("UPDATE vendors SET password_hash=$2 WHERE id=$1 RETURNING id", [s.id, await hashPassword(b.next)]);
  return ok();
});

import { route, body, ok, orgApi, EDITORS, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { audit } from "@/lib/audit";

export const PATCH = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const id = Number((await ctx.params).id);
  const b = await body(req);
  if (b.status && !["pending", "approved", "suspended", "blacklisted"].includes(b.status)) throw new ApiError(400, "Invalid status");
  const v = await one(
    "UPDATE vendors SET status=COALESCE($2, status), org_notes=COALESCE($3, org_notes), updated_at=NOW() WHERE id=$1 AND org_id=$4 RETURNING id, status",
    [id, b.status ?? null, b.org_notes ?? null, s.orgId]
  );
  if (!v) throw new ApiError(404, "Vendor not found");
  await audit(s, b.status ? `vendor.status_${b.status}` : "vendor.notes_updated", "vendor", id, { reason: b.reason });
  return ok(v);
});

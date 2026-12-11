import { route, body, ok, orgApi, ApiError, num } from "@/lib/api";
import { one } from "@/lib/db";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const s = await orgApi(["admin", "buyer", "evaluator"]);
  const b = await body(req);
  const score = num(b.score);
  if (!b.vendor_id || !b.inspection_type || !b.result || score === null) throw new ApiError(400, "Vendor, inspection type, result and score are required");
  if (score < 0 || score > 100) throw new ApiError(400, "Score must be 0–100");
  if (!(await one("SELECT id FROM vendors WHERE id=$1 AND org_id=$2", [Number(b.vendor_id), s.orgId]))) throw new ApiError(404, "Vendor not found");
  if (b.po_id && !(await one("SELECT id FROM purchase_orders WHERE id=$1 AND org_id=$2", [Number(b.po_id), s.orgId]))) throw new ApiError(404, "Purchase order not found");
  let categoryId = num(b.category_id);
  if (categoryId && !(await one("SELECT id FROM equipment_categories WHERE id=$1 AND org_id=$2", [categoryId, s.orgId]))) categoryId = null;
  if (!categoryId && b.po_id) categoryId = (await one("SELECT category_id FROM purchase_orders WHERE id=$1", [Number(b.po_id)]))?.category_id ?? null;
  const r = await one(
    `INSERT INTO quality_records (org_id, vendor_id, po_id, category_id, inspection_type, result, score, ncr_count, inspector, remarks, inspected_on)
     VALUES ($11,$1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10::date, CURRENT_DATE)) RETURNING id`,
    [Number(b.vendor_id), num(b.po_id), categoryId, b.inspection_type, b.result, score, num(b.ncr_count) ?? 0, b.inspector || null, b.remarks || null, b.inspected_on || null, s.orgId]
  );
  await audit(s, "quality.recorded", "vendor", Number(b.vendor_id), { result: b.result, score, type: b.inspection_type });
  return ok(r);
});

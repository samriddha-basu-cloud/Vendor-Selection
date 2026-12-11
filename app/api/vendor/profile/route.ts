import { route, body, ok, vendorApi, num } from "@/lib/api";
import { one, q } from "@/lib/db";
import { audit } from "@/lib/audit";

export const PUT = route(async (req) => {
  const s = await vendorApi();
  const b = await body(req);
  const wanted = (b.categories || []).map(Number).filter(Boolean);
  const cats = wanted.length ? (await q("SELECT id FROM equipment_categories WHERE org_id=$1 AND id = ANY($2::int[])", [s.orgId, wanted])).map((r) => r.id) : [];
  await one(
    `UPDATE vendors SET company_name=COALESCE($2, company_name), contact_person=$3, phone=$4, website=$5, address=$6, city=$7, country=$8, tax_id=$9,
      year_established=$10, annual_turnover=$11, employees=$12, manufacturing_capacity=$13, certifications=$14, categories=$15, experience=$16, updated_at=NOW()
     WHERE id=$1 RETURNING id`,
    [s.id, b.company_name || null, b.contact_person || null, b.phone || null, b.website || null, b.address || null, b.city || null, b.country || null, b.tax_id || null,
     num(b.year_established), num(b.annual_turnover), num(b.employees), b.manufacturing_capacity || null, JSON.stringify(b.certifications || []), JSON.stringify(cats), b.experience || null]
  );
  await audit(s, "vendor.profile_updated", "vendor", s.id);
  return ok();
});

import { route, body, ok, orgApi, EDITORS, ApiError, num } from "@/lib/api";
import { one } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { randomBytes } from "node:crypto";

export const POST = route(async (req) => {
  const s = await orgApi(EDITORS);
  const b = await body(req);
  if (!b.company_name || !b.email) throw new ApiError(400, "Company name and email are required");
  if (await one("SELECT id FROM vendors WHERE org_id=$1 AND email=lower($2)", [s.orgId, b.email])) throw new ApiError(409, "A vendor with this email already exists in your organization");
  const password = randomBytes(6).toString("base64url");
  const v = await one(
    `INSERT INTO vendors (org_id, company_name, email, password_hash, contact_person, phone, city, country, tax_id, year_established, certifications, categories, status)
     VALUES ($12, $1, lower($2), $3, $4, $5, $6, $7, $8, $9, $10, $11, 'approved') RETURNING id, email`,
    [b.company_name, b.email, await hashPassword(password), b.contact_person || null, b.phone || null, b.city || null, b.country || null, b.tax_id || null, num(b.year_established), JSON.stringify(b.certifications || []), JSON.stringify(b.categories || []), s.orgId]
  );
  await audit(s, "vendor.created_by_org", "vendor", v!.id, { company: b.company_name });
  return ok({ id: v!.id, email: v!.email, password });
});

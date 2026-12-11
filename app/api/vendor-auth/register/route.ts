import { route, body, ok, ApiError, num } from "@/lib/api";
import { one, q } from "@/lib/db";
import { hashPassword, setSession, VENDOR_COOKIE } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const b = await body(req);
  const org = await one("SELECT id, name, is_demo FROM organizations WHERE slug=$1", [String(b.org || "")]);
  if (!org) throw new ApiError(400, "Unknown organization – use the registration link shared by the purchaser");
  if (org.is_demo) throw new ApiError(403, "Case-study organizations do not accept registrations");
  if (!b.company_name || !b.email || !b.password) throw new ApiError(400, "Company name, email and password are required");
  if (String(b.password).length < 8) throw new ApiError(400, "Password must be at least 8 characters");
  const exists = await one("SELECT id FROM vendors WHERE org_id=$1 AND email = lower($2)", [org.id, b.email]);
  if (exists) throw new ApiError(409, "Your company is already registered with this organization – sign in instead");
  const wanted = (b.categories || []).map(Number).filter(Boolean);
  const cats = wanted.length ? (await q("SELECT id FROM equipment_categories WHERE org_id=$1 AND id = ANY($2::int[])", [org.id, wanted])).map((r) => r.id) : [];
  const v = await one(
    `INSERT INTO vendors (org_id, company_name, email, password_hash, contact_person, phone, city, country, tax_id, year_established, certifications, categories)
     VALUES ($1, $2, lower($3), $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id, company_name, email`,
    [org.id, b.company_name, b.email, await hashPassword(b.password), b.contact_person || null, b.phone || null, b.city || null, b.country || null, b.tax_id || null, num(b.year_established), JSON.stringify(b.certifications || []), JSON.stringify(cats)]
  );
  const session = { kind: "vendor" as const, id: v!.id, name: v!.company_name, email: v!.email, orgId: org.id, orgName: org.name };
  await setSession(VENDOR_COOKIE, session);
  await audit(session, "vendor.registered", "vendor", v!.id);
  return ok({ id: v!.id });
});

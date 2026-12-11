import { route, body, ok, ApiError, num } from "@/lib/api";
import { one } from "@/lib/db";
import { hashPassword, setSession, VENDOR_COOKIE } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const b = await body(req);
  if (!b.company_name || !b.email || !b.password) throw new ApiError(400, "Company name, email and password are required");
  if (String(b.password).length < 8) throw new ApiError(400, "Password must be at least 8 characters");
  const exists = await one("SELECT id FROM vendors WHERE email = lower($1)", [b.email]);
  if (exists) throw new ApiError(409, "A vendor with this email is already registered");
  const v = await one(
    `INSERT INTO vendors (company_name, email, password_hash, contact_person, phone, city, country, tax_id, year_established, certifications, categories)
     VALUES ($1, lower($2), $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id, company_name, email`,
    [
      b.company_name, b.email, await hashPassword(b.password), b.contact_person || null, b.phone || null, b.city || null,
      b.country || null, b.tax_id || null, num(b.year_established), JSON.stringify(b.certifications || []), JSON.stringify((b.categories || []).map(Number)),
    ]
  );
  const session = { kind: "vendor" as const, id: v!.id, name: v!.company_name, email: v!.email };
  await setSession(VENDOR_COOKIE, session);
  await audit(session, "vendor.registered", "vendor", v!.id);
  return ok({ id: v!.id });
});

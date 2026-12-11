import { route, body, ok, ApiError } from "@/lib/api";
import { one, q } from "@/lib/db";
import { hashPassword, setSession, ORG_COOKIE } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { createOrganization } from "@/seed/catalog.mjs";

export const POST = route(async (req) => {
  const b = await body(req);
  const code = process.env.ORG_SIGNUP_CODE;
  if (code && b.signupCode !== code) throw new ApiError(403, "Invalid organization sign-up code");
  const name = String(b.orgName || "").trim();
  if (!name || !b.email || !b.name || String(b.password || "").length < 8) throw new ApiError(400, "Organization name, your name, email and a password of at least 8 characters are required");
  if (await one("SELECT id FROM users WHERE email=lower($1)", [b.email])) throw new ApiError(409, "This email is already registered. Sign in instead.");
  const currency = ["INR", "USD", "EUR", "GBP", "AED", "SAR", "SGD"].includes(b.currency) ? b.currency : "INR";
  const org = await createOrganization((t: string, p: unknown[]) => q(t, p), {
    name,
    currency,
    industry: b.industry || null,
    location: b.location || null,
    rfqPrefix: String(b.rfqPrefix || "RFQ").slice(0, 12),
    poPrefix: String(b.poPrefix || "PO").slice(0, 12),
  });
  const user = await one("INSERT INTO users (org_id, name, email, password_hash, role) VALUES ($1,$2,lower($3),$4,'admin') RETURNING id, name, email", [org.id, b.name, b.email, await hashPassword(b.password)]);
  const session = { kind: "org" as const, id: user!.id, name: user!.name, email: user!.email, role: "admin" as const, orgId: org.id, orgName: org.name };
  await setSession(ORG_COOKIE, session);
  await audit(session, "organization.created", "organization", org.id, { name });
  return ok({ ok: true, slug: org.slug });
});

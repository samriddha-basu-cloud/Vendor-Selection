import { route, body, ok, ApiError } from "@/lib/api";
import { q } from "@/lib/db";
import { verifyPassword, setSession, VENDOR_COOKIE } from "@/lib/auth";
import { audit } from "@/lib/audit";

// A supplier may be registered with several buying organizations using the same email.
export const POST = route(async (req) => {
  const b = await body(req);
  const rows = await q(
    "SELECT v.*, o.name AS org_name, o.slug AS org_slug FROM vendors v JOIN organizations o ON o.id=v.org_id WHERE v.email = lower($1) AND NOT o.is_demo",
    [String(b.email || "").trim()]
  );
  const matches = [];
  for (const v of rows) if (await verifyPassword(String(b.password || ""), v.password_hash)) matches.push(v);
  if (!matches.length) throw new ApiError(401, "Invalid email or password");
  let v = matches[0];
  if (matches.length > 1) {
    const pick = matches.find((m) => m.org_slug === b.org);
    if (!pick) return ok({ chooseOrg: matches.map((m) => ({ slug: m.org_slug, name: m.org_name })) });
    v = pick;
  }
  if (v.status === "blacklisted") throw new ApiError(403, "This account has been disabled. Please contact the purchaser.");
  const session = { kind: "vendor" as const, id: v.id, name: v.company_name, email: v.email, orgId: v.org_id, orgName: v.org_name };
  await setSession(VENDOR_COOKIE, session);
  await audit(session, "vendor.login", "vendor", v.id);
  return ok({ ok: true });
});

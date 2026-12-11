import { route, body, ok, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { setSession, ORG_COOKIE, VENDOR_COOKIE } from "@/lib/auth";

// One-click, read-only sign-in to the case-study organizations.
export const POST = route(async (req) => {
  const b = await body(req);
  const org = await one("SELECT * FROM organizations WHERE demo_key=$1 AND is_demo", [String(b.case || "")]);
  if (!org) throw new ApiError(404, "Case study not found");
  if (b.persona === "vendor") {
    const v = b.vendorId
      ? await one("SELECT * FROM vendors WHERE id=$1 AND org_id=$2", [Number(b.vendorId), org.id])
      : await one("SELECT v.* FROM vendors v JOIN purchase_orders p ON p.vendor_id=v.id WHERE v.org_id=$1 ORDER BY p.created_at DESC LIMIT 1", [org.id]);
    if (!v) throw new ApiError(404, "Demo vendor not found");
    await setSession(VENDOR_COOKIE, { kind: "vendor", id: v.id, name: v.company_name, email: v.email, orgId: org.id, orgName: org.name, demo: true });
    return ok({ redirect: "/vendor/dashboard" });
  }
  const role = ["admin", "buyer", "evaluator", "viewer"].includes(b.persona) ? b.persona : "buyer";
  const u = await one("SELECT * FROM users WHERE org_id=$1 AND role=$2 ORDER BY id LIMIT 1", [org.id, role]);
  if (!u) throw new ApiError(404, "Demo user not found");
  await setSession(ORG_COOKIE, { kind: "org", id: u.id, name: u.name, email: u.email, role: u.role, orgId: org.id, orgName: org.name, demo: true });
  return ok({ redirect: b.next && String(b.next).startsWith("/") ? b.next : "/dashboard" });
});

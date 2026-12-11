import { route, body, ok, ApiError } from "@/lib/api";
import { one, q } from "@/lib/db";
import { hashPassword, setSession, ORG_COOKIE } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const b = await body(req);
  const existing = await one<{ n: number }>("SELECT COUNT(*)::int AS n FROM users");
  if (existing && existing.n > 0) throw new ApiError(403, "Setup already completed");
  if (!b.email || !b.name || !b.password || String(b.password).length < 8) throw new ApiError(400, "Name, email and a password of at least 8 characters are required");
  const user = await one(
    "INSERT INTO users (name, email, password_hash, role) VALUES ($1, lower($2), $3, 'admin') RETURNING id, name, email, role",
    [b.name, b.email, await hashPassword(b.password)]
  );
  if (b.orgName) {
    const cur = await one("SELECT value FROM settings WHERE key='organization'");
    const value = { ...(cur?.value || { currency: "INR", rfqPrefix: "RFQ", poPrefix: "PO" }), name: b.orgName };
    await q("INSERT INTO settings (key, value) VALUES ('organization', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [JSON.stringify(value)]);
  }
  const session = { kind: "org" as const, id: user!.id, name: user!.name, email: user!.email, role: "admin" as const };
  await setSession(ORG_COOKIE, session);
  await audit(session, "setup.admin_created", "user", user!.id);
  return ok({ ok: true });
});

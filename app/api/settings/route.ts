import { route, body, ok, orgApi, ApiError } from "@/lib/api";
import { q } from "@/lib/db";
import { audit } from "@/lib/audit";

const KEYS = ["organization", "certifications", "evaluation_defaults"];

export const PUT = route(async (req) => {
  const s = await orgApi(["admin"]);
  const b = await body(req);
  if (!KEYS.includes(b.key)) throw new ApiError(400, "Unknown setting");
  await q("INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [b.key, JSON.stringify(b.value)]);
  await audit(s, "settings.updated", "settings", null, { key: b.key });
  return ok();
});

import { route, body, ok, orgApi, ApiError } from "@/lib/api";
import { q } from "@/lib/db";
import { audit } from "@/lib/audit";

const KEYS = ["organization", "certifications", "evaluation_defaults"];

export const PUT = route(async (req) => {
  const s = await orgApi(["admin"]);
  const b = await body(req);
  if (!KEYS.includes(b.key)) throw new ApiError(400, "Unknown setting");
  if (b.key === "organization") {
    const v = b.value || {};
    if (!String(v.name || "").trim()) throw new ApiError(400, "Organization name is required");
    await q(
      "UPDATE organizations SET name=$2, currency=$3, rfq_prefix=$4, po_prefix=$5, industry=$6, location=$7 WHERE id=$1",
      [s.orgId, v.name, v.currency || "INR", String(v.rfqPrefix || "RFQ").slice(0, 12), String(v.poPrefix || "PO").slice(0, 12), v.industry || null, v.location || null]
    );
  } else {
    await q("INSERT INTO org_settings (org_id, key, value) VALUES ($1,$2,$3) ON CONFLICT (org_id, key) DO UPDATE SET value=EXCLUDED.value", [s.orgId, b.key, JSON.stringify(b.value)]);
  }
  await audit(s, "settings.updated", "settings", null, { key: b.key });
  return ok();
});

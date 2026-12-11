import { route, body, ok, orgApi, EDITORS, ApiError } from "@/lib/api";
import { q, one } from "@/lib/db";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const id = Number((await ctx.params).id);
  const b = await body(req);
  const ids: number[] = (b.vendor_ids || []).map(Number).filter(Boolean);
  if (!ids.length) throw new ApiError(400, "Select at least one vendor");
  for (const v of ids) await q("INSERT INTO rfq_vendors (rfq_id, vendor_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [id, v]);
  await audit(s, "rfq.vendors_invited", "rfq", id, { vendor_ids: ids }, id);
  return ok();
});

export const PATCH = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const id = Number((await ctx.params).id);
  const b = await body(req);
  const row = await one("UPDATE rfq_vendors SET revision_until=$3 WHERE rfq_id=$1 AND vendor_id=$2 RETURNING *", [id, Number(b.vendor_id), b.revision_until || null]);
  if (!row) throw new ApiError(404, "Vendor is not invited to this RFQ");
  await q(
    "INSERT INTO rfq_messages (rfq_id, vendor_id, sender_type, sender_name, body) VALUES ($1,$2,'org',$3,$4)",
    [id, Number(b.vendor_id), s.name, `Please submit a revised offer. Revisions are open until ${new Date(b.revision_until).toLocaleString("en-GB")}.`]
  );
  await audit(s, "rfq.revision_requested", "rfq", id, { vendor_id: b.vendor_id, until: b.revision_until }, id);
  return ok();
});

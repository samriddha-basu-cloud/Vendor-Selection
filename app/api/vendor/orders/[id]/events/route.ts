import { route, body, ok, vendorApi, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { addPoEvent } from "@/lib/po";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await vendorApi();
  const id = Number((await ctx.params).id);
  const po = await one("SELECT id FROM purchase_orders WHERE id=$1 AND vendor_id=$2", [id, s.id]);
  if (!po) throw new ApiError(404, "Purchase order not found");
  const b = await body(req);
  const full = await addPoEvent(id, b, { type: "vendor", name: s.name });
  await audit(s, b.status ? `po.vendor_stage_${b.status}` : "po.vendor_note", "purchase_order", id, { note: b.note }, full.rfq_id);
  return ok();
});

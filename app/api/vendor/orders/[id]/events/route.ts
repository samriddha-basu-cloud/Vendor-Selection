import { route, body, ok, vendorApi, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { addPoEvent } from "@/lib/po";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await vendorApi();
  const id = Number((await ctx.params).id);
  const b = await body(req);
  const full = await addPoEvent(id, b, { type: "vendor", name: s.name, orgId: s.orgId, vendorId: s.id });
  await audit(s, b.status ? `po.vendor_stage_${b.status}` : "po.vendor_note", "purchase_order", id, { note: b.note }, full.rfq_id);
  return ok();
});

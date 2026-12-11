import { route, body, ok, orgApi, EDITORS } from "@/lib/api";
import { addPoEvent } from "@/lib/po";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const id = Number((await ctx.params).id);
  const b = await body(req);
  const po = await addPoEvent(id, b, { type: "org", name: s.name, orgId: s.orgId });
  await audit(s, b.status ? `po.stage_${b.status}` : "po.note_added", "purchase_order", id, { note: b.note }, po.rfq_id);
  return ok();
});

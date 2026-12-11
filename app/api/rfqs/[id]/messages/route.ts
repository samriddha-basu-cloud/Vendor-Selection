import { route, body, ok, orgApi, ApiError } from "@/lib/api";
import { q } from "@/lib/db";
import { audit } from "@/lib/audit";
import { ownRfq } from "@/lib/guards";

export const POST = route(async (req, ctx) => {
  const s = await orgApi(["admin", "buyer", "evaluator"]);
  const id = Number((await ctx.params).id);
  const b = await body(req);
  await ownRfq(s.orgId, id);
  if (b.vendor_id && !(await q("SELECT 1 FROM vendors WHERE id=$1 AND org_id=$2", [Number(b.vendor_id), s.orgId])).length) throw new ApiError(400, "Unknown vendor");
  if (!String(b.body || "").trim()) throw new ApiError(400, "Message is empty");
  await q("INSERT INTO rfq_messages (rfq_id, vendor_id, sender_type, sender_name, body) VALUES ($1,$2,'org',$3,$4)", [id, b.vendor_id || null, s.name, b.body]);
  await audit(s, b.vendor_id ? "rfq.clarification_reply" : "rfq.addendum_issued", "rfq", id, {}, id);
  return ok();
});

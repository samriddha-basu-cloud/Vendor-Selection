import { route, body, ok, vendorApi, ApiError } from "@/lib/api";
import { q } from "@/lib/db";
import { vendorRfqAccess } from "@/lib/vendor-access";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await vendorApi();
  const rfqId = Number((await ctx.params).id);
  const acc = await vendorRfqAccess(s.id, rfqId);
  if (!acc.ok) throw new ApiError(404, "RFQ not found");
  const b = await body(req);
  if (!String(b.body || "").trim()) throw new ApiError(400, "Message is empty");
  await q("INSERT INTO rfq_messages (rfq_id, vendor_id, sender_type, sender_name, body) VALUES ($1,$2,'vendor',$3,$4)", [rfqId, s.id, s.name, b.body]);
  await audit(s, "rfq.clarification_asked", "rfq", rfqId, {}, rfqId);
  return ok();
});

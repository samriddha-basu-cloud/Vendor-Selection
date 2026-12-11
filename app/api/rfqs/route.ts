import { route, body, ok, orgApi, EDITORS } from "@/lib/api";
import { tx, getOrg } from "@/lib/db";
import { writeRfq, validatePublish } from "@/lib/rfq-save";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const s = await orgApi(EDITORS);
  const b = await body(req);
  if (b.publish) validatePublish(b);
  const org = await getOrg(s.orgId);
  const id = await tx((t) => writeRfq(t, null, b, s, org.rfq_prefix || "RFQ"));
  await audit(s, b.publish ? "rfq.created_and_published" : "rfq.created", "rfq", id, { title: b.title }, id);
  return ok({ id });
});

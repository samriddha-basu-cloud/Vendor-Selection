import { route, body, ok, orgApi, EDITORS } from "@/lib/api";
import { tx, getSetting } from "@/lib/db";
import { writeRfq, validatePublish } from "@/lib/rfq-save";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  const s = await orgApi(EDITORS);
  const b = await body(req);
  if (b.publish) validatePublish(b);
  const org = await getSetting<any>("organization", {});
  const id = await tx((t) => writeRfq(t, null, b, s.id, org.rfqPrefix || "RFQ"));
  await audit(s, b.publish ? "rfq.created_and_published" : "rfq.created", "rfq", id, { title: b.title }, id);
  return ok({ id });
});

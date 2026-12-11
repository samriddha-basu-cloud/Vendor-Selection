import { route, body, ok, orgApi, EDITORS, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { audit } from "@/lib/audit";
import { ownRfq } from "@/lib/guards";

export const POST = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const id = Number((await ctx.params).id);
  const b = await body(req);
  await ownRfq(s.orgId, id);
  const qt = await one("SELECT * FROM quotations WHERE id=$1 AND rfq_id=$2", [Number(b.quotation_id), id]);
  if (!qt) throw new ApiError(404, "Quotation not found");
  if (b.action === "accept") {
    await one(
      `UPDATE quotations SET validity_status='agreed', validity_days_agreed=validity_days_vendor,
       valid_until=(COALESCE(submitted_at, NOW())::date + validity_days_vendor), updated_at=NOW() WHERE id=$1 RETURNING id`,
      [qt.id]
    );
  } else if (b.action === "counter") {
    const days = Number(b.days);
    if (!days || days < 1) throw new ApiError(400, "Enter validity in days");
    await one("UPDATE quotations SET validity_status='countered', validity_days_org=$2, updated_at=NOW() WHERE id=$1 RETURNING id", [qt.id, days]);
  } else throw new ApiError(400, "Unknown action");
  await audit(s, `quotation.validity_${b.action}`, "quotation", qt.id, { days: b.days ?? qt.validity_days_vendor }, id);
  return ok();
});

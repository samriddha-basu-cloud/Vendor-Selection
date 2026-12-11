import { route, body, ok, vendorApi, ApiError } from "@/lib/api";
import { one } from "@/lib/db";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await vendorApi();
  const id = Number((await ctx.params).id);
  const b = await body(req);
  const qt = await one("SELECT * FROM quotations WHERE id=$1 AND vendor_id=$2", [id, s.id]);
  if (!qt) throw new ApiError(404, "Quotation not found");
  if (["awarded", "not_awarded", "withdrawn", "draft"].includes(qt.status)) throw new ApiError(409, "Validity cannot be changed for this quotation");
  if (b.action === "accept") {
    if (qt.validity_status !== "countered") throw new ApiError(409, "There is no counter-proposal to accept");
    await one(
      `UPDATE quotations SET validity_status='agreed', validity_days_agreed=validity_days_org, validity_days_vendor=validity_days_org,
       valid_until=(COALESCE(submitted_at, NOW())::date + validity_days_org), updated_at=NOW() WHERE id=$1 RETURNING id`,
      [id]
    );
  } else if (b.action === "propose") {
    const days = Number(b.days);
    if (!days || days < 1) throw new ApiError(400, "Enter validity in days");
    await one("UPDATE quotations SET validity_status='proposed', validity_days_vendor=$2, updated_at=NOW() WHERE id=$1 RETURNING id", [id, days]);
  } else throw new ApiError(400, "Unknown action");
  await audit(s, `quotation.vendor_validity_${b.action}`, "quotation", id, { days: b.days }, qt.rfq_id);
  return ok();
});

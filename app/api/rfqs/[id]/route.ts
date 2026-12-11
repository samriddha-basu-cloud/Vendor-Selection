import { route, body, ok, orgApi, EDITORS, ApiError, num } from "@/lib/api";
import { tx, one, q } from "@/lib/db";
import { writeRfq, validatePublish } from "@/lib/rfq-save";
import { audit } from "@/lib/audit";

export const PUT = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const id = Number((await ctx.params).id);
  const rfq = await one("SELECT status FROM rfqs WHERE id=$1 AND org_id=$2", [id, s.orgId]);
  if (!rfq) throw new ApiError(404, "RFQ not found");
  if (rfq.status !== "draft") throw new ApiError(409, "Only draft RFQs can be fully edited");
  const b = await body(req);
  if (b.publish) validatePublish(b);
  await tx((t) => writeRfq(t, id, b, s));
  await audit(s, b.publish ? "rfq.published" : "rfq.updated", "rfq", id, {}, id);
  return ok({ id });
});

// Partial updates: status transitions, evaluation settings, dates
export const PATCH = route(async (req, ctx) => {
  const id = Number((await ctx.params).id);
  const b = await body(req);
  const evalOnly = b.action === "evaluation_settings";
  const s = await orgApi(evalOnly ? ["admin", "buyer", "evaluator"] : EDITORS);
  const rfq = await one("SELECT * FROM rfqs WHERE id=$1 AND org_id=$2", [id, s.orgId]);
  if (!rfq) throw new ApiError(404, "RFQ not found");

  switch (b.action) {
    case "publish": {
      if (rfq.status !== "draft") throw new ApiError(409, "Already published");
      const specs = await one<{ n: number }>("SELECT COUNT(*)::int n FROM rfq_specs WHERE rfq_id=$1", [id]);
      const heads = await one<{ n: number }>("SELECT COUNT(*)::int n FROM rfq_cost_heads WHERE rfq_id=$1", [id]);
      const vendors = await one<{ n: number }>("SELECT COUNT(*)::int n FROM rfq_vendors WHERE rfq_id=$1", [id]);
      validatePublish({ ...rfq, specs: Array(specs!.n), heads: Array(heads!.n), vendors: Array(vendors!.n) });
      await q("UPDATE rfqs SET status='published', published_at=NOW(), updated_at=NOW() WHERE id=$1", [id]);
      break;
    }
    case "close_bidding":
      if (rfq.status !== "published") throw new ApiError(409, "RFQ is not open for bidding");
      await q("UPDATE rfqs SET status='evaluation', updated_at=NOW() WHERE id=$1", [id]);
      break;
    case "reopen_bidding": {
      if (!["evaluation", "published"].includes(rfq.status)) throw new ApiError(409, "Cannot reopen this RFQ");
      if (!b.bid_due_date || new Date(b.bid_due_date).getTime() < Date.now()) throw new ApiError(400, "Provide a new bid due date in the future");
      await q("UPDATE rfqs SET status='published', bid_due_date=$2, updated_at=NOW() WHERE id=$1", [id, b.bid_due_date]);
      break;
    }
    case "cancel":
      if (["awarded", "closed"].includes(rfq.status)) throw new ApiError(409, "Awarded RFQs cannot be cancelled");
      await q("UPDATE rfqs SET status='cancelled', updated_at=NOW() WHERE id=$1", [id]);
      break;
    case "close":
      await q("UPDATE rfqs SET status='closed', updated_at=NOW() WHERE id=$1", [id]);
      break;
    case "evaluation_settings": {
      if (["awarded", "closed", "cancelled"].includes(rfq.status)) throw new ApiError(409, "Evaluation is locked after award");
      await q(
        `UPDATE rfqs SET weights=$2, method=$3, tech_threshold=$4, tie_threshold=$5, tie_breakers=$6, strict_mandatory=$7, exclude_expired=$8, updated_at=NOW() WHERE id=$1`,
        [id, JSON.stringify(b.weights), b.method, num(b.tech_threshold) ?? 60, num(b.tie_threshold) ?? 2, JSON.stringify(b.tie_breakers), b.strict_mandatory !== false, !!b.exclude_expired]
      );
      break;
    }
    default:
      throw new ApiError(400, "Unknown action");
  }
  await audit(s, `rfq.${b.action}`, "rfq", id, b.action === "evaluation_settings" ? { method: b.method, weights: b.weights } : {}, id);
  return ok();
});

export const DELETE = route(async (_req, ctx) => {
  const s = await orgApi(EDITORS);
  const id = Number((await ctx.params).id);
  const rfq = await one("SELECT status, rfq_number FROM rfqs WHERE id=$1 AND org_id=$2", [id, s.orgId]);
  if (!rfq) throw new ApiError(404, "Not found");
  if (rfq.status !== "draft") throw new ApiError(409, "Only drafts can be deleted; cancel published RFQs instead");
  await q("DELETE FROM rfqs WHERE id=$1", [id]);
  await audit(s, "rfq.deleted", "rfq", id, { rfq_number: rfq.rfq_number });
  return ok();
});

import { route, body, ok, orgApi, EVALUATORS, ApiError, num } from "@/lib/api";
import { one } from "@/lib/db";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await orgApi(EVALUATORS);
  const id = Number((await ctx.params).id);
  const b = await body(req);
  const rfq = await one("SELECT status FROM rfqs WHERE id=$1", [id]);
  if (!rfq) throw new ApiError(404, "RFQ not found");
  if (["awarded", "closed", "cancelled"].includes(rfq.status)) throw new ApiError(409, "Evaluation is locked");
  const qt = await one("SELECT id FROM quotations WHERE id=$1 AND rfq_id=$2", [Number(b.quotation_id), id]);
  if (!qt) throw new ApiError(404, "Quotation not found");
  const score = num(b.score);
  if (score !== null && (score < 0 || score > 100)) throw new ApiError(400, "Score must be 0–100");
  const table = b.kind === "term" ? "quote_terms" : "quote_specs";
  const col = b.kind === "term" ? "term_id" : "spec_id";
  await one(
    `INSERT INTO ${table} (quotation_id, ${col}, eval_score, eval_comment) VALUES ($1,$2,$3,$4)
     ON CONFLICT (quotation_id, ${col}) DO UPDATE SET eval_score=EXCLUDED.eval_score, eval_comment=EXCLUDED.eval_comment RETURNING quotation_id`,
    [qt.id, Number(b.item_id), score, b.comment || null]
  );
  await audit(s, "evaluation.score_override", b.kind, Number(b.item_id), { quotation_id: qt.id, score, comment: b.comment }, id);
  return ok();
});

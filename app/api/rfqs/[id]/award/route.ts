import { route, body, ok, orgApi, EDITORS, ApiError, num } from "@/lib/api";
import { tx, getOrg } from "@/lib/db";
import { runEvaluation } from "@/lib/evaluation";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const id = Number((await ctx.params).id);
  const b = await body(req);
  const ev = await runEvaluation(id, s.orgId);
  if (!ev) throw new ApiError(404, "RFQ not found");
  const { rfq } = ev.bundle;
  if (!["published", "evaluation"].includes(rfq.status)) throw new ApiError(409, "RFQ cannot be awarded in its current status");
  const pick = ev.result.results.find((r) => r.quotationId === Number(b.quotation_id));
  if (!pick) throw new ApiError(400, "Select a submitted quotation");
  if (pick.rank !== 1 && !String(b.justification || "").trim()) throw new ApiError(400, "A justification is required when not awarding to the rank-1 vendor");
  const org = await getOrg(s.orgId);
  const amount = num(b.amount) ?? pick.quotedTotal;
  const snapshot = {
    at: new Date().toISOString(),
    by: s.name,
    config: ev.result.config,
    results: ev.result.results.map((r) => ({ quotationId: r.quotationId, vendorId: r.vendorId, vendorName: r.vendorName, rank: r.rank, technical: r.technical, cost: r.cost, terms: r.terms, score: r.score, weighted: r.weighted, topsis: r.topsis, l1: r.l1, quotedTotal: r.quotedTotal, evaluatedTotal: r.evaluatedTotal, qualified: r.qualified, disqualReasons: r.disqualReasons })),
    ties: ev.result.ties,
    recommendation: ev.result.recommendation,
  };
  const poId = await tx(async (t) => {
    await t("UPDATE rfqs SET status='awarded', awarded_quotation_id=$2, award_justification=$3, evaluation_snapshot=$4, awarded_at=NOW(), updated_at=NOW() WHERE id=$1", [id, pick.quotationId, b.justification || null, JSON.stringify(snapshot)]);
    await t("UPDATE quotations SET status = CASE WHEN id=$2 THEN 'awarded' ELSE 'not_awarded' END, updated_at=NOW() WHERE rfq_id=$1 AND status='submitted'", [id, pick.quotationId]);
    const po = (await t(
      `INSERT INTO purchase_orders (org_id, po_number, rfq_id, quotation_id, vendor_id, category_id, title, amount, currency, status, progress, expected_delivery)
       VALUES ($10,$1,$2,$3,$4,$5,$6,$7,$8,'issued',5,$9) RETURNING id`,
      [`TMP-${Date.now()}`, id, pick.quotationId, pick.vendorId, rfq.category_id, rfq.title, amount, rfq.currency, b.expected_delivery || null, s.orgId]
    ))[0];
    const poNumber = `${org.po_prefix || "PO"}-${new Date().getFullYear()}-${String(po.id).padStart(4, "0")}`;
    await t("UPDATE purchase_orders SET po_number=$2 WHERE id=$1", [po.id, poNumber]);
    await t("INSERT INTO po_events (po_id, status, progress, note, actor_type, actor_name) VALUES ($1,'issued',5,$2,'org',$3)", [po.id, `PO ${poNumber} issued against ${rfq.rfq_number}`, s.name]);
    return po.id as number;
  });
  await audit(s, "rfq.awarded", "rfq", id, { vendor: pick.vendorName, rank: pick.rank, amount, po_id: poId }, id);
  return ok({ po_id: poId });
});

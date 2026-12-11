import { route, body, ok, vendorApi, ApiError, num } from "@/lib/api";
import { tx, one, q } from "@/lib/db";
import { vendorRfqAccess } from "@/lib/vendor-access";
import { audit } from "@/lib/audit";
import { toNum } from "@/lib/scoring";

export const POST = route(async (req, ctx) => {
  const s = await vendorApi();
  const rfqId = Number((await ctx.params).id);
  const b = await body(req);
  const acc = await vendorRfqAccess(s.id, rfqId);
  if (!acc.ok) throw new ApiError(404, "RFQ not found");
  const { rfq } = acc;

  if (b.action === "withdraw") {
    if (!acc.canSubmit) throw new ApiError(409, acc.reason || "Bidding is closed");
    await q("UPDATE quotations SET status='withdrawn', updated_at=NOW() WHERE rfq_id=$1 AND vendor_id=$2", [rfqId, s.id]);
    await q("UPDATE rfq_vendors SET status='declined' WHERE rfq_id=$1 AND vendor_id=$2", [rfqId, s.id]);
    await audit(s, "quotation.withdrawn", "rfq", rfqId, {}, rfqId);
    return ok();
  }
  if (!acc.canSubmit) throw new ApiError(409, acc.reason || "Bidding is closed for this RFQ");
  const submit = b.action === "submit";

  const [specs, heads, terms] = await Promise.all([
    q("SELECT id, mandatory, name FROM rfq_specs WHERE rfq_id=$1", [rfqId]),
    q("SELECT id FROM rfq_cost_heads WHERE rfq_id=$1", [rfqId]),
    q("SELECT id, response_type, expected_value, title, mandatory FROM rfq_terms WHERE rfq_id=$1", [rfqId]),
  ]);
  const specIds = new Set(specs.map((x) => x.id));
  const headIds = new Set(heads.map((x) => x.id));
  const termMap = new Map(terms.map((t) => [t.id, t]));

  if (submit) {
    const missing = (b.costs || []).filter((c: any) => headIds.has(Number(c.cost_head_id)) && c.amount !== null && c.amount !== "" && Number(c.amount) >= 0).length;
    if (missing === 0) throw new ApiError(400, "Enter prices for at least one cost head before submitting");
    if (!num(b.validity_days_vendor)) throw new ApiError(400, "Enter the quotation validity in days");
  }
  const validityDays = num(b.validity_days_vendor) ?? rfq.validity_days;
  const total = (b.costs || []).reduce((a: number, c: any) => a + (num(c.amount) ?? 0), 0);

  const result = await tx(async (t) => {
    let qt = (await t("SELECT * FROM quotations WHERE rfq_id=$1 AND vendor_id=$2", [rfqId, s.id]))[0];
    if (!qt) {
      qt = (await t("INSERT INTO quotations (rfq_id, vendor_id, currency, status) VALUES ($1,$2,$3,'draft') RETURNING *", [rfqId, s.id, rfq.currency]))[0];
      await t("INSERT INTO rfq_vendors (rfq_id, vendor_id, status, viewed_at) VALUES ($1,$2,'viewed',NOW()) ON CONFLICT DO NOTHING", [rfqId, s.id]);
    }
    const wasSubmitted = ["submitted"].includes(qt.status);
    const agreed = validityDays === Number(rfq.validity_days);
    await t(
      `UPDATE quotations SET total_amount=$2, delivery_weeks=$3, validity_days_vendor=$4, technical_notes=$5, commercial_notes=$6, currency=$7, updated_at=NOW()
       WHERE id=$1`,
      [qt.id, total, num(b.delivery_weeks), validityDays, b.technical_notes || null, b.commercial_notes || null, rfq.currency]
    );
    for (const r of b.specs || []) {
      if (!specIds.has(Number(r.spec_id))) continue;
      await t(
        `INSERT INTO quote_specs (quotation_id, spec_id, offered_value, compliance, remarks) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (quotation_id, spec_id) DO UPDATE SET offered_value=EXCLUDED.offered_value, compliance=EXCLUDED.compliance, remarks=EXCLUDED.remarks`,
        [qt.id, Number(r.spec_id), r.offered_value || null, ["comply", "deviate", "not_comply"].includes(r.compliance) ? r.compliance : null, r.remarks || null]
      );
    }
    for (const r of b.costs || []) {
      if (!headIds.has(Number(r.cost_head_id))) continue;
      await t(
        `INSERT INTO quote_costs (quotation_id, cost_head_id, amount, remarks) VALUES ($1,$2,$3,$4)
         ON CONFLICT (quotation_id, cost_head_id) DO UPDATE SET amount=EXCLUDED.amount, remarks=EXCLUDED.remarks`,
        [qt.id, Number(r.cost_head_id), num(r.amount), r.remarks || null]
      );
    }
    for (const r of b.terms || []) {
      const term = termMap.get(Number(r.term_id));
      if (!term) continue;
      let response = ["accept", "deviate", "reject"].includes(r.response) ? r.response : null;
      if (!response && term.response_type !== "accept" && r.value !== "" && r.value !== null && r.value !== undefined) {
        const v = toNum(r.value), e = toNum(term.expected_value);
        response = v === null || e === null ? "accept" : term.response_type === "numeric_higher" ? (v >= e ? "accept" : "deviate") : v <= e ? "accept" : "deviate";
      }
      await t(
        `INSERT INTO quote_terms (quotation_id, term_id, response, value, remarks) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (quotation_id, term_id) DO UPDATE SET response=EXCLUDED.response, value=EXCLUDED.value, remarks=EXCLUDED.remarks`,
        [qt.id, Number(r.term_id), response, r.value === "" ? null : r.value ?? null, r.remarks || null]
      );
    }
    if (submit) {
      const rev = (Number(qt.revision) || 0) + 1;
      await t(
        `UPDATE quotations SET status='submitted', revision=$2, submitted_at=NOW(),
          validity_status = CASE WHEN $3::boolean THEN 'agreed' ELSE 'proposed' END,
          validity_days_agreed = CASE WHEN $3::boolean THEN $4::int ELSE validity_days_agreed END,
          valid_until = CASE WHEN $3::boolean THEN CURRENT_DATE + $4::int ELSE NULL END
         WHERE id=$1`,
        [qt.id, rev, agreed, validityDays]
      );
      await t("UPDATE rfq_vendors SET status='submitted' WHERE rfq_id=$1 AND vendor_id=$2", [rfqId, s.id]);
      const snapshot = { specs: b.specs, costs: b.costs, terms: b.terms, delivery_weeks: b.delivery_weeks, validity_days: validityDays };
      await t("INSERT INTO quotation_revisions (quotation_id, revision, total_amount, snapshot) VALUES ($1,$2,$3,$4)", [qt.id, rev, total, JSON.stringify(snapshot)]);
      return { id: qt.id, revision: rev, resubmitted: wasSubmitted };
    }
    return { id: qt.id };
  });
  await audit(s, submit ? (result.revision && result.revision > 1 ? "quotation.revised" : "quotation.submitted") : "quotation.draft_saved", "quotation", result.id, { total }, rfqId);
  return ok(result);
});

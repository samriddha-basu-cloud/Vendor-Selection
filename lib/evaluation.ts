import { q, one } from "./db";
import { evaluate, type EvalConfig, type QuoteInput, type EvalResult, type Method } from "./scoring";

export const DEFAULT_WEIGHTS = {
  main: { technical: 45, cost: 40, terms: 15 },
  techSub: { specs: 70, qualification: 15, performance: 15 },
  costTotalShare: 30,
};

export function configFromRfq(rfq: any): EvalConfig {
  const w = rfq.weights || {};
  return {
    main: { ...DEFAULT_WEIGHTS.main, ...(w.main || {}) },
    techSub: { ...DEFAULT_WEIGHTS.techSub, ...(w.techSub || {}) },
    costTotalShare: Number(w.costTotalShare ?? DEFAULT_WEIGHTS.costTotalShare),
    method: (rfq.method || "weighted") as Method,
    techThreshold: Number(rfq.tech_threshold ?? 60),
    tieThreshold: Number(rfq.tie_threshold ?? 2),
    tieBreakers: rfq.tie_breakers || ["technical", "cost", "terms", "performance", "delivery"],
    requiredCerts: rfq.required_certifications || [],
    strictMandatory: rfq.strict_mandatory !== false,
    excludeExpired: !!rfq.exclude_expired,
  };
}

export async function vendorPerformance(vendorIds: number[]): Promise<Map<number, number>> {
  const map = new Map<number, number>();
  if (!vendorIds.length) return map;
  const rows = await q<{ vendor_id: number; avg: string }>(
    `SELECT vendor_id, AVG(score)::float AS avg FROM quality_records WHERE vendor_id = ANY($1::int[]) GROUP BY vendor_id`,
    [vendorIds]
  );
  rows.forEach((r) => map.set(r.vendor_id, Number(r.avg)));
  return map;
}

export async function loadRfqBundle(rfqId: number, orgId: number) {
  const rfq = await one("SELECT * FROM rfqs WHERE id=$1 AND org_id=$2", [rfqId, orgId]);
  if (!rfq) return null;
  const [specs, heads, terms] = await Promise.all([
    q("SELECT * FROM rfq_specs WHERE rfq_id=$1 ORDER BY sort, id", [rfqId]),
    q("SELECT * FROM rfq_cost_heads WHERE rfq_id=$1 ORDER BY sort, id", [rfqId]),
    q("SELECT * FROM rfq_terms WHERE rfq_id=$1 ORDER BY sort, id", [rfqId]),
  ]);
  return {
    rfq,
    specs: specs.map((s) => ({ ...s, weight: Number(s.weight) })),
    heads: heads.map((h) => ({ ...h, weight: Number(h.weight) })),
    terms: terms.map((t) => ({ ...t, weight: Number(t.weight), loading_percent: Number(t.loading_percent) })),
  };
}

export async function loadQuotes(rfqId: number, statuses = ["submitted", "awarded", "not_awarded"]) {
  const quotes = await q(
    `SELECT qt.*, v.company_name, v.certifications FROM quotations qt JOIN vendors v ON v.id = qt.vendor_id
     WHERE qt.rfq_id=$1 AND qt.status = ANY($2::text[]) ORDER BY qt.submitted_at NULLS LAST, qt.id`,
    [rfqId, statuses]
  );
  const ids = quotes.map((x) => x.id);
  const [qs, qc, qtm] = ids.length
    ? await Promise.all([
        q("SELECT * FROM quote_specs WHERE quotation_id = ANY($1::int[])", [ids]),
        q("SELECT * FROM quote_costs WHERE quotation_id = ANY($1::int[])", [ids]),
        q("SELECT * FROM quote_terms WHERE quotation_id = ANY($1::int[])", [ids]),
      ])
    : [[], [], []];
  return { quotes, qs, qc, qtm };
}

export async function runEvaluation(rfqId: number, orgId: number, override?: Partial<EvalConfig>): Promise<{ bundle: NonNullable<Awaited<ReturnType<typeof loadRfqBundle>>>; result: EvalResult; quotes: any[] } | null> {
  const bundle = await loadRfqBundle(rfqId, orgId);
  if (!bundle) return null;
  const { quotes, qs, qc, qtm } = await loadQuotes(rfqId);
  const perf = await vendorPerformance(quotes.map((x) => x.vendor_id));
  const today = new Date().toISOString().slice(0, 10);
  const inputs: QuoteInput[] = quotes.map((qt) => {
    const specs: QuoteInput["specs"] = {};
    qs.filter((r) => r.quotation_id === qt.id).forEach((r) => (specs[r.spec_id] = { offered_value: r.offered_value, compliance: r.compliance, eval_score: r.eval_score === null ? null : Number(r.eval_score) }));
    const costs: QuoteInput["costs"] = {};
    qc.filter((r) => r.quotation_id === qt.id).forEach((r) => (costs[r.cost_head_id] = r.amount === null ? null : Number(r.amount)));
    const terms: QuoteInput["terms"] = {};
    qtm.filter((r) => r.quotation_id === qt.id).forEach((r) => (terms[r.term_id] = { response: r.response, value: r.value, eval_score: r.eval_score === null ? null : Number(r.eval_score) }));
    const vu = qt.valid_until ? new Date(qt.valid_until).toISOString().slice(0, 10) : null;
    return {
      id: qt.id,
      vendor_id: qt.vendor_id,
      vendor_name: qt.company_name,
      specs,
      costs,
      terms,
      certifications: qt.certifications || [],
      performance: perf.has(qt.vendor_id) ? perf.get(qt.vendor_id)! : null,
      delivery_weeks: qt.delivery_weeks === null ? null : Number(qt.delivery_weeks),
      validity_expired: !!vu && vu < today && qt.status === "submitted",
    };
  });
  const cfg = { ...configFromRfq(bundle.rfq), ...(override || {}) };
  const result = evaluate(cfg, bundle.specs as any, bundle.heads as any, bundle.terms as any, inputs);
  return { bundle, result, quotes };
}

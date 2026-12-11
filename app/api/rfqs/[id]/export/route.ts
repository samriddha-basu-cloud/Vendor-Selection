import { route, orgApi, ApiError } from "@/lib/api";
import { q } from "@/lib/db";
import { runEvaluation } from "@/lib/evaluation";

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const GET = route(async (_req, ctx) => {
  const s = await orgApi();
  const id = Number((await ctx.params).id);
  const ev = await runEvaluation(id, s.orgId);
  if (!ev) throw new ApiError(404, "Not found");
  const { rfq, specs, heads, terms } = ev.bundle;
  const res = ev.result.results;
  const ids = res.map((r) => r.quotationId);
  const [qs, qc, qtm] = ids.length
    ? await Promise.all([
        q("SELECT * FROM quote_specs WHERE quotation_id = ANY($1::int[])", [ids]),
        q("SELECT * FROM quote_costs WHERE quotation_id = ANY($1::int[])", [ids]),
        q("SELECT * FROM quote_terms WHERE quotation_id = ANY($1::int[])", [ids]),
      ])
    : [[], [], []];
  const rows: unknown[][] = [];
  rows.push([`Comparative statement – ${rfq.rfq_number} – ${rfq.title}`]);
  rows.push([`Equipment: ${rfq.category_name ?? ""} ${rfq.type_name ? "/ " + rfq.type_name : ""}`, `Currency: ${rfq.currency}`, `Method: ${rfq.method}`]);
  rows.push([]);
  rows.push(["RANKING", "", ...res.map((r) => r.vendorName)]);
  rows.push(["Rank", "", ...res.map((r) => r.rank ?? "DQ")]);
  rows.push(["Final score", "", ...res.map((r) => r.score)]);
  rows.push(["Technical", "", ...res.map((r) => r.technical)]);
  rows.push(["P2P cost", "", ...res.map((r) => r.cost)]);
  rows.push(["Terms & conditions", "", ...res.map((r) => r.terms)]);
  rows.push(["TOPSIS", "", ...res.map((r) => r.topsis)]);
  rows.push(["Quoted total", "", ...res.map((r) => r.quotedTotal)]);
  rows.push(["Evaluated total", "", ...res.map((r) => r.evaluatedTotal)]);
  rows.push(["Disqualification", "", ...res.map((r) => r.disqualReasons.join("; "))]);
  rows.push([]);
  rows.push(["TECHNICAL", "Required", ...res.map((r) => r.vendorName)]);
  for (const s of specs as any[]) rows.push([s.name + (s.unit ? ` (${s.unit})` : ""), s.required_value, ...ids.map((qid) => { const r = qs.find((x) => x.quotation_id === qid && x.spec_id === s.id); return r ? `${r.offered_value ?? ""}${r.compliance ? ` [${r.compliance}]` : ""}` : ""; })]);
  rows.push([]);
  rows.push(["COMMERCIAL", "Weight", ...res.map((r) => r.vendorName)]);
  for (const h of heads as any[]) rows.push([h.name, h.weight, ...ids.map((qid) => qc.find((x) => x.quotation_id === qid && x.cost_head_id === h.id)?.amount ?? "not quoted")]);
  rows.push([]);
  rows.push(["TERMS & CONDITIONS", "Expected", ...res.map((r) => r.vendorName)]);
  for (const t of terms as any[]) rows.push([`${t.category}: ${t.title}`, t.expected_value, ...ids.map((qid) => { const r = qtm.find((x) => x.quotation_id === qid && x.term_id === t.id); return r ? `${r.response ?? ""} ${r.value ?? ""}`.trim() : ""; })]);
  rows.push([]);
  rows.push(["RECOMMENDATION"]);
  ev.result.recommendation.forEach((r) => rows.push([r]));
  const csv = "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${rfq.rfq_number}-comparative-statement.csv"` },
  });
});

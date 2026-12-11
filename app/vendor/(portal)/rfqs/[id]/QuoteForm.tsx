"use client";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { api, useAction, Alert, Field, ConfirmButton } from "@/components/client";
import { money, RULE_LABELS } from "@/lib/format";

export default function QuoteForm({ rfq, specs, heads, terms, quote, responses, canSubmit, showWeights }: { rfq: any; specs: any[]; heads: any[]; terms: any[]; quote: any; responses: { specs: any[]; costs: any[]; terms: any[] }; canSubmit: boolean; showWeights: boolean }) {
  const ro = !canSubmit;
  const [sp, setSp] = useState<Record<number, any>>(() => Object.fromEntries(specs.map((s) => {
    const r = responses.specs.find((x) => x.spec_id === s.id);
    return [s.id, { offered_value: r?.offered_value ?? "", compliance: r?.compliance ?? "", remarks: r?.remarks ?? "" }];
  })));
  const [co, setCo] = useState<Record<number, any>>(() => Object.fromEntries(heads.map((h) => {
    const r = responses.costs.find((x) => x.cost_head_id === h.id);
    return [h.id, { amount: r?.amount === null || r?.amount === undefined ? "" : String(Number(r.amount)), remarks: r?.remarks ?? "" }];
  })));
  const [te, setTe] = useState<Record<number, any>>(() => Object.fromEntries(terms.map((t) => {
    const r = responses.terms.find((x) => x.term_id === t.id);
    return [t.id, { response: r?.response ?? "", value: r?.value ?? "", remarks: r?.remarks ?? "" }];
  })));
  const [gen, setGen] = useState({
    delivery_weeks: quote?.delivery_weeks ? String(Number(quote.delivery_weeks)) : "",
    validity_days_vendor: quote?.validity_days_vendor ?? rfq.validity_days,
    technical_notes: quote?.technical_notes ?? "",
    commercial_notes: quote?.commercial_notes ?? "",
  });
  const [section, setSection] = useState<"tech" | "cost" | "terms" | "general">("tech");
  const { busy, error, message, run } = useAction();
  const total = useMemo(() => Object.values(co).reduce((a: number, c: any) => a + (c.amount === "" ? 0 : Number(c.amount) || 0), 0), [co]);
  const unquoted = heads.filter((h) => co[h.id]?.amount === "").length;
  const unanswered = specs.filter((s) => !sp[s.id]?.offered_value && !sp[s.id]?.compliance).length + terms.filter((t) => !te[t.id]?.response && !te[t.id]?.value).length;

  const payload = (action: string) => ({
    action,
    ...gen,
    specs: specs.map((s) => ({ spec_id: s.id, ...sp[s.id] })),
    costs: heads.map((h) => ({ cost_head_id: h.id, amount: co[h.id].amount === "" ? null : Number(co[h.id].amount), remarks: co[h.id].remarks })),
    terms: terms.map((t) => ({ term_id: t.id, ...te[t.id] })),
  });
  const submitted = quote && ["submitted", "awarded", "not_awarded"].includes(quote.status);

  const tabs = [
    { k: "tech", l: `Technical (${specs.length})` },
    { k: "cost", l: `P2P cost (${heads.length})` },
    { k: "terms", l: `Terms (${terms.length})` },
    { k: "general", l: "Delivery & validity" },
  ] as const;

  return (
    <div className="card pb-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-ink">Your quotation {quote?.revision ? <span className="text-slate-500">· revision R{quote.revision}</span> : null}</h2>
        <div className="text-sm">Total: <span className="font-semibold">{money(total, rfq.currency)}</span></div>
      </div>
      <div className="-mx-0 overflow-x-auto border-b border-slate-100 px-4">
        <div className="flex min-w-max gap-1">
          {tabs.map((t) => (
            <button key={t.k} type="button" onClick={() => setSection(t.k)} className={clsx("border-b-2 px-3 py-2 text-sm", section === t.k ? "border-indigo-600 font-medium text-indigo-700" : "border-transparent text-slate-500")}>{t.l}</button>
          ))}
        </div>
      </div>
      <div className="p-4">
        {section === "tech" && (
          <div className="space-y-2">
            <p className="text-xs text-slate-500">Enter your offered value for each parameter and declare compliance. Items marked * are mandatory – non-compliance may disqualify the bid.</p>
            {specs.map((s) => (
              <div key={s.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-sm font-medium text-ink">{s.name}{s.mandatory && <span className="text-rose-600"> *</span>}</div>
                  <div className="text-xs text-slate-500">Required: <span className="font-medium text-slate-700">{s.required_value || "—"} {s.unit}</span> · {RULE_LABELS[s.rule]}{s.standard_ref ? ` · ${s.standard_ref}` : ""}{showWeights ? ` · weight ${s.weight}` : ""}</div>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    {s.data_type === "boolean" ? (
                      <select className="input-sm" disabled={ro} value={sp[s.id].offered_value} onChange={(e) => setSp({ ...sp, [s.id]: { ...sp[s.id], offered_value: e.target.value } })}><option value="">Offered…</option><option>Yes</option><option>No</option></select>
                    ) : s.data_type === "select" && (s.options || []).length ? (
                      <select className="input-sm" disabled={ro} value={sp[s.id].offered_value} onChange={(e) => setSp({ ...sp, [s.id]: { ...sp[s.id], offered_value: e.target.value } })}><option value="">Offered…</option>{s.options.map((o: string) => <option key={o}>{o}</option>)}</select>
                    ) : (
                      <input className="input-sm" disabled={ro} inputMode={s.data_type === "number" ? "decimal" : undefined} placeholder={`Offered ${s.unit || "value"}`} value={sp[s.id].offered_value} onChange={(e) => setSp({ ...sp, [s.id]: { ...sp[s.id], offered_value: e.target.value } })} />
                    )}
                  </div>
                  <select className="input-sm sm:col-span-3" disabled={ro} value={sp[s.id].compliance} onChange={(e) => setSp({ ...sp, [s.id]: { ...sp[s.id], compliance: e.target.value } })}>
                    <option value="">Compliance…</option><option value="comply">Complies</option><option value="deviate">Deviation</option><option value="not_comply">Does not comply</option>
                  </select>
                  <input className="input-sm sm:col-span-5" disabled={ro} placeholder="Remarks / deviation details" value={sp[s.id].remarks} onChange={(e) => setSp({ ...sp, [s.id]: { ...sp[s.id], remarks: e.target.value } })} />
                </div>
              </div>
            ))}
          </div>
        )}
        {section === "cost" && (
          <div className="space-y-2">
            <p className="text-xs text-slate-500">Price each head in {rfq.currency} for the full quantity. Enter 0 if included elsewhere; leave blank only if not quoted – unquoted heads are loaded with the highest competing price during evaluation.</p>
            {heads.map((h) => (
              <div key={h.id} className="grid items-center gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12">
                <div className="sm:col-span-5"><div className="text-sm font-medium">{h.name}</div><div className="text-xs text-slate-500">{h.description}{showWeights ? ` · weight ${h.weight}` : ""}</div></div>
                <input className="input-sm sm:col-span-3" disabled={ro} inputMode="decimal" type="number" min={0} step="any" placeholder={`Amount (${rfq.currency})`} value={co[h.id].amount} onChange={(e) => setCo({ ...co, [h.id]: { ...co[h.id], amount: e.target.value } })} />
                <input className="input-sm sm:col-span-4" disabled={ro} placeholder="Remarks" value={co[h.id].remarks} onChange={(e) => setCo({ ...co, [h.id]: { ...co[h.id], remarks: e.target.value } })} />
              </div>
            ))}
            <div className="flex justify-between rounded-lg bg-slate-50 p-3 text-sm font-semibold"><span>Total</span><span>{money(total, rfq.currency)}</span></div>
          </div>
        )}
        {section === "terms" && (
          <div className="space-y-2">
            <p className="text-xs text-slate-500">Accept each clause or state your deviation. Deviations may attract a commercial loading on your evaluated price; rejecting a mandatory (*) clause disqualifies the bid.</p>
            {terms.map((t) => (
              <div key={t.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-sm font-medium"><span className="mr-1 chip bg-slate-100 text-slate-600">{t.categoryLabel}</span>{t.title}{t.mandatory && <span className="text-rose-600"> *</span>}</div>
                  <div className="text-xs text-slate-500">Expected: <span className="font-medium text-slate-700">{t.expected_value} {t.unit}</span></div>
                </div>
                {t.description && <div className="mt-1 text-xs text-slate-500">{t.description}</div>}
                <div className="mt-2 grid gap-2 sm:grid-cols-12">
                  {t.response_type !== "accept" && (
                    <input className="input-sm sm:col-span-3" disabled={ro} type="number" step="any" placeholder={`Your value (${t.unit || ""})`} value={te[t.id].value} onChange={(e) => setTe({ ...te, [t.id]: { ...te[t.id], value: e.target.value } })} />
                  )}
                  <select className={clsx("input-sm", t.response_type !== "accept" ? "sm:col-span-3" : "sm:col-span-4")} disabled={ro} value={te[t.id].response} onChange={(e) => setTe({ ...te, [t.id]: { ...te[t.id], response: e.target.value } })}>
                    <option value="">{t.response_type === "accept" ? "Response…" : "Auto (from value)"}</option><option value="accept">Accept</option><option value="deviate">Accept with deviation</option><option value="reject">Do not accept</option>
                  </select>
                  <input className={clsx("input-sm", t.response_type !== "accept" ? "sm:col-span-6" : "sm:col-span-8")} disabled={ro} placeholder="Deviation / remarks" value={te[t.id].remarks} onChange={(e) => setTe({ ...te, [t.id]: { ...te[t.id], remarks: e.target.value } })} />
                </div>
              </div>
            ))}
          </div>
        )}
        {section === "general" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Delivery period (weeks from PO)"><input className="input" disabled={ro} type="number" min={0} step="any" value={gen.delivery_weeks} onChange={(e) => setGen({ ...gen, delivery_weeks: e.target.value })} /></Field>
            <Field label={`Quotation validity (days) – requested ${rfq.validity_days}`} hint="If different from the requested period, the purchaser will accept or counter-propose."><input className="input" disabled={ro} type="number" min={1} value={gen.validity_days_vendor} onChange={(e) => setGen({ ...gen, validity_days_vendor: Number(e.target.value) })} /></Field>
            <Field label="Technical notes / exclusions" className="sm:col-span-2"><textarea className="input" disabled={ro} rows={3} value={gen.technical_notes} onChange={(e) => setGen({ ...gen, technical_notes: e.target.value })} /></Field>
            <Field label="Commercial notes" className="sm:col-span-2"><textarea className="input" disabled={ro} rows={3} value={gen.commercial_notes} onChange={(e) => setGen({ ...gen, commercial_notes: e.target.value })} /></Field>
          </div>
        )}
      </div>
      {!ro && (
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-3">
          <div className="text-xs text-slate-500">{unanswered ? `${unanswered} item(s) unanswered` : "All items answered"}{unquoted ? ` · ${unquoted} cost head(s) blank` : ""}</div>
          <div className="flex flex-wrap items-center gap-2">
            <Alert error={error} message={message} />
            <button className="btn-secondary" disabled={busy} onClick={() => run(() => api(`/api/vendor/rfqs/${rfq.id}/quotation`, "POST", payload("save")), { success: "Draft saved" })}>Save draft</button>
            <button className="btn-primary" disabled={busy} onClick={() => run(() => api(`/api/vendor/rfqs/${rfq.id}/quotation`, "POST", payload("submit")), { success: submitted ? "Revision submitted" : "Quotation submitted" })}>{submitted ? "Submit revision" : "Submit quotation"}</button>
            {submitted && <ConfirmButton confirm="Withdraw quotation?" onConfirm={() => run(() => api(`/api/vendor/rfqs/${rfq.id}/quotation`, "POST", { action: "withdraw" }), { success: "Withdrawn" })}>Withdraw</ConfirmButton>}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import { useState } from "react";
import { api, useAction, Alert, Field } from "@/components/client";
import { money } from "@/lib/format";

export default function AwardForm({ rfq, options }: { rfq: any; options: { quotationId: number; vendorName: string; rank: number | null; quotedTotal: number; score: number; qualified: boolean; deliveryWeeks: number | null }[] }) {
  const first = options.find((o) => o.rank === 1) ?? options[0];
  const [qid, setQid] = useState<number>(first?.quotationId ?? 0);
  const sel = options.find((o) => o.quotationId === qid);
  const [amount, setAmount] = useState<string>(sel ? String(sel.quotedTotal) : "");
  const [justification, setJustification] = useState("");
  const defDate = rfq.required_delivery_date ? String(rfq.required_delivery_date).slice(0, 10) : "";
  const [delivery, setDelivery] = useState(defDate);
  const { busy, error, run } = useAction();
  const needsJustification = sel && sel.rank !== 1;
  return (
    <div className="space-y-4">
      <div className="grid gap-2">
        {options.map((o) => (
          <label key={o.quotationId} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${qid === o.quotationId ? "border-brand-500 bg-brand-50" : "border-slate-200"}`}>
            <input type="radio" className="accent-brand-600" checked={qid === o.quotationId} onChange={() => { setQid(o.quotationId); setAmount(String(o.quotedTotal)); }} />
            <div className="flex-1">
              <div className="font-medium text-ink">{o.vendorName} {o.rank ? <span className="text-xs text-slate-500">· rank {o.rank} · {o.score.toFixed(2)} pts</span> : <span className="text-xs text-rose-600">· disqualified</span>}</div>
              <div className="text-xs text-slate-500">Quoted {money(o.quotedTotal, rfq.currency)}{o.deliveryWeeks ? ` · delivery ${o.deliveryWeeks} weeks` : ""}</div>
            </div>
          </label>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`PO value (${rfq.currency})`} hint="Defaults to the quoted total; enter the negotiated value if different.">
          <input className="input" type="number" min={0} step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Expected delivery date"><input className="input" type="date" value={delivery} onChange={(e) => setDelivery(e.target.value)} /></Field>
        <Field label={`Award justification${needsJustification ? " (required – not the rank-1 vendor)" : ""}`} className="sm:col-span-2">
          <textarea className="input" rows={3} value={justification} onChange={(e) => setJustification(e.target.value)} placeholder="Basis of award, negotiated points, approvals…" />
        </Field>
      </div>
      <Alert error={error} />
      <button
        className="btn-primary"
        disabled={busy || !qid || (needsJustification && !justification.trim())}
        onClick={() => run(() => api(`/api/rfqs/${rfq.id}/award`, "POST", { quotation_id: qid, amount: Number(amount), expected_delivery: delivery || null, justification }), { redirect: (r: any) => `/orders/${r.po_id}` })}
      >
        Award & issue purchase order
      </button>
    </div>
  );
}

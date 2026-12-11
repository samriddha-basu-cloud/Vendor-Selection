"use client";
import { useState } from "react";
import { api, useAction, Alert, Field } from "./client";
import { PO_STAGES } from "@/lib/format";

export default function PoUpdate({ endpoint, current, side }: { endpoint: string; current: string; side: "org" | "vendor" }) {
  const stages = PO_STAGES.filter((s) => side === "org" || !["commissioned", "closed"].includes(s.key));
  const idx = PO_STAGES.findIndex((s) => s.key === current);
  const [f, setF] = useState<any>({ status: PO_STAGES[Math.min(idx + 1, PO_STAGES.length - 1)]?.key ?? "", note: "" });
  const { busy, error, message, run } = useAction();
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Move to stage">
          <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            <option value="">(no stage change – note only)</option>
            {stages.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="Progress % (optional)"><input className="input" type="number" min={0} max={100} value={f.progress ?? ""} onChange={(e) => setF({ ...f, progress: e.target.value })} placeholder="auto from stage" /></Field>
        {f.status === "delivered" && <Field label="Delivered on"><input className="input" type="date" value={f.delivered_on || ""} onChange={(e) => setF({ ...f, delivered_on: e.target.value })} /></Field>}
        {side === "org" && <Field label="Revised expected delivery (optional)"><input className="input" type="date" value={f.expected_delivery || ""} onChange={(e) => setF({ ...f, expected_delivery: e.target.value })} /></Field>}
      </div>
      <Field label="Note"><textarea className="input" rows={2} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. Hydrotest witnessed by TPI, released for painting" /></Field>
      <Alert error={error} message={message} />
      <button className="btn-primary" disabled={busy} onClick={() => run(() => api(endpoint, "POST", f), { success: "Update posted" }).then(() => setF({ ...f, note: "" }))}>Post update</button>
    </div>
  );
}

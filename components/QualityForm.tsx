"use client";
import { useState } from "react";
import { api, useAction, Alert, Field, Modal } from "./client";

export default function QualityForm({ vendorId, poId, label = "+ Record inspection" }: { vendorId: number; poId?: number; label?: string }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<any>({ inspection_type: "FAT", result: "pass", score: 85, ncr_count: 0, inspected_on: new Date().toISOString().slice(0, 10) });
  const { busy, error, run } = useAction();
  return (
    <>
      <button className="btn-secondary btn-sm" onClick={() => setOpen(true)}>{label}</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Record quality / inspection result">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Inspection type">
              <select className="input" value={f.inspection_type} onChange={(e) => setF({ ...f, inspection_type: e.target.value })}>
                {["Stage inspection", "NDT", "Hydrotest", "FAT", "Final inspection", "Site inspection", "Performance guarantee test", "Supplier audit"].map((x) => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Result">
              <select className="input" value={f.result} onChange={(e) => setF({ ...f, result: e.target.value })}>
                <option value="pass">Pass</option><option value="conditional">Conditional / with punch points</option><option value="fail">Fail</option>
              </select>
            </Field>
            <Field label="Quality score (0–100)" hint="Feeds the 'past performance' part of future technical scores."><input className="input" type="number" min={0} max={100} value={f.score} onChange={(e) => setF({ ...f, score: e.target.value })} /></Field>
            <Field label="NCRs raised"><input className="input" type="number" min={0} value={f.ncr_count} onChange={(e) => setF({ ...f, ncr_count: e.target.value })} /></Field>
            <Field label="Inspector / agency"><input className="input" value={f.inspector || ""} onChange={(e) => setF({ ...f, inspector: e.target.value })} /></Field>
            <Field label="Date"><input className="input" type="date" value={f.inspected_on} onChange={(e) => setF({ ...f, inspected_on: e.target.value })} /></Field>
          </div>
          <Field label="Remarks"><textarea className="input" rows={3} value={f.remarks || ""} onChange={(e) => setF({ ...f, remarks: e.target.value })} /></Field>
          <Alert error={error} />
          <button className="btn-primary w-full" disabled={busy} onClick={async () => { const r = await run(() => api("/api/quality", "POST", { ...f, vendor_id: vendorId, po_id: poId })); if (r) setOpen(false); }}>Save record</button>
        </div>
      </Modal>
    </>
  );
}

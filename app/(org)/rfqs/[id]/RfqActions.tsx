"use client";
import Link from "next/link";
import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { api, useAction, ConfirmButton, Modal, Field, Alert } from "@/components/client";

export function RfqActions({ rfq, canEdit }: { rfq: any; canEdit: boolean }) {
  const { busy, error, run } = useAction();
  const [reopen, setReopen] = useState(false);
  const [due, setDue] = useState("");
  const act = (action: string, extra: any = {}) => run(() => api(`/api/rfqs/${rfq.id}`, "PATCH", { action, ...extra }));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={`/api/rfqs/${rfq.id}/export`} className="btn-secondary btn-sm"><Download className="h-3.5 w-3.5" /> CSV</a>
      <button type="button" className="btn-secondary btn-sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print</button>
      {canEdit && rfq.status === "draft" && (
        <>
          <Link href={`/rfqs/${rfq.id}/edit`} className="btn-secondary btn-sm">Edit</Link>
          <button className="btn-primary btn-sm" disabled={busy} onClick={() => act("publish")}>Publish</button>
          <ConfirmButton confirm="Delete draft?" onConfirm={() => run(() => api(`/api/rfqs/${rfq.id}`, "DELETE"), { redirect: "/rfqs" })}>Delete</ConfirmButton>
        </>
      )}
      {canEdit && rfq.status === "published" && (
        <ConfirmButton className="btn-primary btn-sm" confirm="Close bidding and start evaluation?" onConfirm={() => act("close_bidding")}>Close bidding</ConfirmButton>
      )}
      {canEdit && ["published", "evaluation"].includes(rfq.status) && (
        <button className="btn-secondary btn-sm" onClick={() => setReopen(true)}>{rfq.status === "published" ? "Extend due date" : "Reopen bidding"}</button>
      )}
      {canEdit && rfq.status === "awarded" && (
        <ConfirmButton confirm="Mark RFQ closed?" onConfirm={() => act("close")}>Close RFQ</ConfirmButton>
      )}
      {canEdit && !["awarded", "closed", "cancelled", "draft"].includes(rfq.status) && (
        <ConfirmButton className="btn-ghost btn-sm text-rose-600" confirm="Cancel this RFQ?" onConfirm={() => act("cancel")}>Cancel RFQ</ConfirmButton>
      )}
      {error && <span className="text-xs text-rose-600">{error}</span>}
      <Modal open={reopen} onClose={() => setReopen(false)} title="New bid due date">
        <div className="space-y-3">
          <Field label="Bids accepted until"><input type="datetime-local" className="input" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          <p className="text-xs text-slate-500">All invited vendors can submit or revise quotations until this time. Use this for a re-bid or a best-and-final-offer (BAFO) round.</p>
          <Alert error={error} />
          <button className="btn-primary w-full" disabled={busy || !due} onClick={async () => { await act("reopen_bidding", { bid_due_date: new Date(due).toISOString() }); setReopen(false); }}>Save</button>
        </div>
      </Modal>
    </div>
  );
}

export function InviteVendors({ rfqId, candidates }: { rfqId: number; candidates: any[] }) {
  const [sel, setSel] = useState<number[]>([]);
  const { busy, error, message, run } = useAction();
  if (!candidates.length) return <p className="text-xs text-slate-500">All approved vendors for this category are already invited.</p>;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {candidates.map((v) => (
          <label key={v.id} className={`chip cursor-pointer border ${sel.includes(v.id) ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-600"}`}>
            <input type="checkbox" className="mr-1 accent-brand-600" checked={sel.includes(v.id)} onChange={() => setSel(sel.includes(v.id) ? sel.filter((x) => x !== v.id) : [...sel, v.id])} />
            {v.company_name}
          </label>
        ))}
      </div>
      <button className="btn-primary btn-sm" disabled={busy || !sel.length} onClick={() => run(() => api(`/api/rfqs/${rfqId}/vendors`, "POST", { vendor_ids: sel }), { success: "Invited" }).then(() => setSel([]))}>Invite selected</button>
      <Alert error={error} message={message} />
    </div>
  );
}

export function AllowRevision({ rfqId, vendorId, current }: { rfqId: number; vendorId: number; current?: string | null }) {
  const [open, setOpen] = useState(false);
  const [until, setUntil] = useState("");
  const { busy, error, run } = useAction();
  return (
    <>
      <button className="btn-ghost btn-sm" onClick={() => setOpen(true)}>{current && new Date(current) > new Date() ? "Revision open" : "Request revision"}</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Request revised offer from this vendor">
        <div className="space-y-3">
          <p className="text-xs text-slate-500">The vendor can revise and resubmit their quotation until this time even after the bid due date (e.g. after technical clarification or for negotiation). Each resubmission is kept as a revision.</p>
          <Field label="Revision allowed until"><input type="datetime-local" className="input" value={until} onChange={(e) => setUntil(e.target.value)} /></Field>
          <Alert error={error} />
          <button className="btn-primary w-full" disabled={busy || !until} onClick={async () => { await run(() => api(`/api/rfqs/${rfqId}/vendors`, "PATCH", { vendor_id: vendorId, revision_until: new Date(until).toISOString() })); setOpen(false); }}>Save</button>
        </div>
      </Modal>
    </>
  );
}

export function ValidityActions({ rfqId, quote, canEdit }: { rfqId: number; quote: any; canEdit: boolean }) {
  const [counter, setCounter] = useState(false);
  const [days, setDays] = useState<number>(quote.validity_days_org ?? quote.validity_days_vendor ?? 90);
  const { busy, error, run } = useAction();
  if (!canEdit || quote.validity_status === "agreed") return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {quote.validity_status === "proposed" && (
        <button className="btn-secondary btn-sm" disabled={busy} onClick={() => run(() => api(`/api/rfqs/${rfqId}/validity`, "POST", { quotation_id: quote.id, action: "accept" }))}>Accept {quote.validity_days_vendor}d</button>
      )}
      <button className="btn-ghost btn-sm" onClick={() => setCounter(true)}>Counter</button>
      {error && <span className="text-xs text-rose-600">{error}</span>}
      <Modal open={counter} onClose={() => setCounter(false)} title="Counter-propose quotation validity">
        <div className="space-y-3">
          <p className="text-xs text-slate-500">Vendor proposed {quote.validity_days_vendor} days. The vendor will see your counter-proposal and can accept it.</p>
          <Field label="Validity (days from submission)"><input type="number" min={1} className="input" value={days} onChange={(e) => setDays(Number(e.target.value))} /></Field>
          <button className="btn-primary w-full" disabled={busy} onClick={async () => { await run(() => api(`/api/rfqs/${rfqId}/validity`, "POST", { quotation_id: quote.id, action: "counter", days })); setCounter(false); }}>Send counter-proposal</button>
        </div>
      </Modal>
    </div>
  );
}

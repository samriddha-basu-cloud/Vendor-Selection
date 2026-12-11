"use client";
import { useState } from "react";
import { api, useAction, Alert } from "@/components/client";

export default function VendorStatus({ id, status, notes }: { id: number; status: string; notes: string | null }) {
  const { busy, error, message, run } = useAction();
  const [n, setN] = useState(notes || "");
  const set = (st: string) => run(() => api(`/api/vendors/${id}`, "PATCH", { status: st }), { success: `Vendor ${st}` });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && <button className="btn-primary btn-sm" disabled={busy} onClick={() => set("approved")}>Approve</button>}
        {status !== "suspended" && <button className="btn-secondary btn-sm" disabled={busy} onClick={() => set("suspended")}>Suspend</button>}
        {status !== "blacklisted" && <button className="btn-danger btn-sm" disabled={busy} onClick={() => set("blacklisted")}>Blacklist</button>}
        {status !== "pending" && <button className="btn-ghost btn-sm" disabled={busy} onClick={() => set("pending")}>Back to pending</button>}
      </div>
      <div>
        <div className="label">Internal notes (not visible to vendor)</div>
        <textarea className="input" rows={3} value={n} onChange={(e) => setN(e.target.value)} />
        <button className="btn-secondary btn-sm mt-2" disabled={busy} onClick={() => run(() => api(`/api/vendors/${id}`, "PATCH", { org_notes: n }), { success: "Notes saved" })}>Save notes</button>
      </div>
      <Alert error={error} message={message} />
    </div>
  );
}

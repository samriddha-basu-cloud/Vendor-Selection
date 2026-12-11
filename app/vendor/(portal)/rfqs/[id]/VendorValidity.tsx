"use client";
import { useState } from "react";
import { api, useAction, Alert, Field } from "@/components/client";
import { StatusBadge } from "@/components/ui";

export function VendorValidity({ quote, requested }: { quote: any; requested: number }) {
  const [days, setDays] = useState<number>(quote.validity_days_agreed ?? quote.validity_days_vendor ?? requested);
  const { busy, error, message, run } = useAction();
  const until = quote.valid_until ? new Date(quote.valid_until).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : null;
  const locked = ["awarded", "not_awarded", "withdrawn"].includes(quote.status);
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center gap-2"><StatusBadge status={quote.validity_status} /> {until && <span>valid until <b>{until}</b></span>}</div>
      <div className="text-xs text-slate-500">Requested by purchaser: {requested} days · Your proposal: {quote.validity_days_vendor ?? "—"} days{quote.validity_days_org ? ` · Purchaser counter: ${quote.validity_days_org} days` : ""}</div>
      {!locked && quote.validity_status === "countered" && (
        <button className="btn-primary btn-sm" disabled={busy} onClick={() => run(() => api(`/api/vendor/quotations/${quote.id}/validity`, "POST", { action: "accept" }), { success: "Accepted" })}>Accept {quote.validity_days_org} days</button>
      )}
      {!locked && (
        <div className="flex items-end gap-2">
          <Field label={quote.validity_status === "agreed" ? "Extend / propose new validity (days)" : "Propose validity (days)"} className="flex-1"><input className="input" type="number" min={1} value={days} onChange={(e) => setDays(Number(e.target.value))} /></Field>
          <button className="btn-secondary" disabled={busy} onClick={() => run(() => api(`/api/vendor/quotations/${quote.id}/validity`, "POST", { action: "propose", days }), { success: "Proposal sent" })}>Propose</button>
        </div>
      )}
      <Alert error={error} message={message} />
    </div>
  );
}

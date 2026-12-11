import { notFound } from "next/navigation";
import { requireVendorPage } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { vendorRfqAccess } from "@/lib/vendor-access";
import { loadRfqBundle } from "@/lib/evaluation";
import { PageHeader, Card, KV, StatusBadge, Badge } from "@/components/ui";
import { dateTime, date, TERM_CATEGORIES } from "@/lib/format";
import Messages from "@/components/Messages";
import QuoteForm from "./QuoteForm";
import { VendorValidity } from "./VendorValidity";

export default async function VendorRfq({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireVendorPage();
  const id = Number((await params).id);
  const access = await vendorRfqAccess(s.id, id);
  if (!access.ok) notFound();
  const { rfq, invite, canSubmit, reason } = access;
  if (invite && invite.status === "invited") await q("UPDATE rfq_vendors SET status='viewed', viewed_at=NOW() WHERE rfq_id=$1 AND vendor_id=$2", [id, s.id]);
  const bundle = (await loadRfqBundle(id, rfq.org_id))!;
  const quote = await one("SELECT * FROM quotations WHERE rfq_id=$1 AND vendor_id=$2", [id, s.id]);
  const [qs, qc, qt, msgs] = await Promise.all([
    quote ? q("SELECT * FROM quote_specs WHERE quotation_id=$1", [quote.id]) : Promise.resolve([]),
    quote ? q("SELECT * FROM quote_costs WHERE quotation_id=$1", [quote.id]) : Promise.resolve([]),
    quote ? q("SELECT * FROM quote_terms WHERE quotation_id=$1", [quote.id]) : Promise.resolve([]),
    q("SELECT id, vendor_id, sender_type, sender_name, body, created_at FROM rfq_messages WHERE rfq_id=$1 AND (vendor_id IS NULL OR vendor_id=$2) ORDER BY created_at", [id, s.id]),
  ]);
  const w = rfq.weights || {};
  const outcome = quote?.status === "awarded" ? "Congratulations – your quotation has been awarded." : quote?.status === "not_awarded" ? "This RFQ has been awarded to another supplier. Thank you for participating." : null;
  return (
    <>
      <PageHeader back={{ href: "/vendor/rfqs", label: "RFQs" }} title={rfq.title} subtitle={<span className="flex flex-wrap items-center gap-2">{rfq.rfq_number} <StatusBadge status={rfq.status === "published" ? "open" : rfq.status} /> {quote && <StatusBadge status={quote.status} />}</span>} />
      {outcome && <div className={`mb-4 rounded-lg p-3 text-sm ring-1 ${quote?.status === "awarded" ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-50 text-slate-700 ring-slate-200"}`}>{outcome}</div>}
      {!canSubmit && reason && !outcome && <div className="mb-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">{reason} Your quotation is shown read-only.</div>}
      {access.revisionOpen && <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">The purchaser has requested a revised offer. You can revise until {dateTime(invite?.revision_until)}.</div>}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="RFQ details" className="lg:col-span-2">
          <KV items={[
            ["Equipment", [rfq.category_name, rfq.type_name].filter(Boolean).join(" · ")],
            ["Quantity", `${Number(rfq.quantity)} ${rfq.unit}`],
            ["Plant / project", rfq.plant_location],
            ["Delivery location", rfq.delivery_location],
            ["Price basis", rfq.incoterm],
            ["Currency", rfq.currency],
            ["Bid due", dateTime(rfq.bid_due_date)],
            ["Required delivery", date(rfq.required_delivery_date)],
            ["Requested validity", `${rfq.validity_days} days`],
            ["Required certifications", (rfq.required_certifications || []).join(", ") || "None"],
          ]} />
          {rfq.description && <p className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm">{rfq.description}</p>}
          {rfq.disclose_weights && (
            <div className="mt-4 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">
              <div className="font-medium">Evaluation basis</div>
              Technical {w.main?.technical ?? 45} · P2P cost {w.main?.cost ?? 40} · Terms & conditions {w.main?.terms ?? 15} (relative weights). Method: {rfq.method === "topsis" ? "TOPSIS" : rfq.method === "l1" ? "lowest evaluated cost among technically qualified" : "weighted sum"}. Technical cut-off: {Number(rfq.tech_threshold)}.
            </div>
          )}
        </Card>
        <Card title="Quotation validity">
          {quote && quote.status !== "draft" ? <VendorValidity quote={quote} requested={rfq.validity_days} /> : <p className="text-sm text-slate-500">Requested validity is {rfq.validity_days} days from submission. You can propose a different period in your quotation; the purchaser may accept or counter.</p>}
        </Card>
      </div>
      <div className="mt-4">
        <QuoteForm
          rfq={{ id: rfq.id, currency: rfq.currency, validity_days: rfq.validity_days }}
          specs={bundle.specs}
          heads={bundle.heads}
          terms={bundle.terms.map((t: any) => ({ ...t, categoryLabel: TERM_CATEGORIES[t.category] ?? t.category }))}
          quote={quote}
          responses={{ specs: qs, costs: qc, terms: qt }}
          canSubmit={canSubmit}
          showWeights={!!rfq.disclose_weights}
        />
      </div>
      <Card title="Clarifications & addenda" className="mt-4">
        <Messages messages={msgs} endpoint={`/api/vendor/rfqs/${rfq.id}/messages`} side="vendor" disabled={["awarded", "closed", "cancelled"].includes(rfq.status)} />
      </Card>
      {invite && <p className="mt-3 text-xs text-slate-400">Invited {date(invite.invited_at)} <Badge>{invite.status}</Badge></p>}
    </>
  );
}

import Link from "next/link";
import { requireVendorPage } from "@/lib/auth";
import { q } from "@/lib/db";
import { vendorRfqs } from "@/lib/vendor-queries";
import { PageHeader, Stat, Card, StatusBadge, Badge, Progress, Empty } from "@/components/ui";
import { dateTime, money, date, stageLabel } from "@/lib/format";
import { FileText, Send, Trophy, Truck } from "lucide-react";

export default async function VendorDashboard() {
  const s = await requireVendorPage();
  const [rfqs, pos, expiring] = await Promise.all([
    vendorRfqs(s.id),
    q("SELECT * FROM purchase_orders WHERE vendor_id=$1 ORDER BY created_at DESC", [s.id]),
    q(`SELECT qt.*, r.rfq_number, r.title FROM quotations qt JOIN rfqs r ON r.id=qt.rfq_id WHERE qt.vendor_id=$1 AND qt.status='submitted'
       AND (qt.validity_status <> 'agreed' OR qt.valid_until <= CURRENT_DATE + 15) ORDER BY qt.valid_until NULLS FIRST`, [s.id]),
  ]);
  const open = rfqs.filter((r) => r.status === "published" && (!r.quote_status || r.quote_status === "draft"));
  const submitted = rfqs.filter((r) => ["submitted", "awarded", "not_awarded"].includes(r.quote_status));
  const won = rfqs.filter((r) => r.quote_status === "awarded");
  return (
    <>
      <PageHeader title={`Welcome, ${s.name}`} subtitle="Your RFQs, quotations and orders at a glance" />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open RFQs to quote" value={open.length} icon={<FileText className="h-5 w-5" />} tone="blue" />
        <Stat label="Quotations submitted" value={submitted.length} icon={<Send className="h-5 w-5" />} />
        <Stat label="Orders won" value={won.length} icon={<Trophy className="h-5 w-5" />} tone="amber" />
        <Stat label="Active POs" value={pos.filter((p) => !["commissioned", "closed"].includes(p.status)).length} icon={<Truck className="h-5 w-5" />} tone="violet" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="RFQs awaiting your quotation" actions={<Link href="/vendor/rfqs" className="text-xs font-medium text-brand-700">All RFQs →</Link>}>
          {open.length === 0 ? <Empty title="No open RFQs right now" /> : (
            <ul className="divide-y divide-slate-100">
              {open.map((r) => (
                <li key={r.id} className="py-2">
                  <Link href={`/vendor/rfqs/${r.id}`} className="flex items-center justify-between gap-2">
                    <div className="min-w-0"><div className="truncate text-sm font-medium">{r.title}</div><div className="text-xs text-slate-500">{r.rfq_number} · due {dateTime(r.bid_due_date)}</div></div>
                    <Badge tone={r.quote_status === "draft" ? "amber" : "blue"}>{r.quote_status === "draft" ? "draft saved" : "new"}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Quotation validity needing attention">
          {expiring.length === 0 ? <p className="text-sm text-slate-500">All validities agreed and current.</p> : (
            <ul className="space-y-2">
              {expiring.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-2 text-sm">
                  <Link href={`/vendor/rfqs/${x.rfq_id}`} className="truncate hover:underline">{x.rfq_number} · {x.title}</Link>
                  <span className="flex items-center gap-1"><StatusBadge status={x.validity_status} />{x.valid_until && <Badge>{date(x.valid_until)}</Badge>}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card title="Purchase orders" className="mt-4" actions={<Link href="/vendor/orders" className="text-xs font-medium text-brand-700">All →</Link>}>
        {pos.length === 0 ? <p className="text-sm text-slate-500">No orders yet.</p> : (
          <ul className="space-y-3">
            {pos.slice(0, 5).map((p) => (
              <li key={p.id}><Link href={`/vendor/orders/${p.id}`} className="block">
                <div className="flex justify-between text-sm"><span className="font-medium">{p.po_number} · {p.title}</span><span>{money(p.amount, p.currency)}</span></div>
                <div className="mb-1 text-xs text-slate-500">{stageLabel(p.status)}</div>
                <Progress value={p.progress} />
              </Link></li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

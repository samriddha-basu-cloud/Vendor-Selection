import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { q, one } from "@/lib/db";
import { requireOrgPage, can } from "@/lib/auth";
import { PageHeader, Card, KV, Progress, StatusBadge, ScorePill, Badge } from "@/components/ui";
import { money, date, dateTime, stageLabel, PO_STAGES } from "@/lib/format";
import PoUpdate from "@/components/PoUpdate";
import QualityForm from "@/components/QualityForm";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireOrgPage();
  const id = Number((await params).id);
  const po = await one(`SELECT p.*, v.company_name, r.rfq_number, r.estimated_budget, r.category_name, r.type_name FROM purchase_orders p
    LEFT JOIN vendors v ON v.id=p.vendor_id LEFT JOIN rfqs r ON r.id=p.rfq_id WHERE p.id=$1 AND p.org_id=$2`, [id, s.orgId]);
  if (!po) notFound();
  const [events, quality] = await Promise.all([
    q("SELECT * FROM po_events WHERE po_id=$1 ORDER BY created_at DESC", [id]),
    q("SELECT * FROM quality_records WHERE po_id=$1 ORDER BY inspected_on DESC", [id]),
  ]);
  const idx = PO_STAGES.findIndex((x) => x.key === po.status);
  return (
    <>
      <PageHeader back={{ href: "/orders", label: "Purchase orders" }} title={po.po_number} subtitle={`${po.title} · ${po.company_name}`} />
      <Card className="mb-4">
        <div className="mb-2 flex justify-between text-sm"><span className="font-medium">{stageLabel(po.status)}</span><span>{po.progress}%</span></div>
        <Progress value={po.progress} />
        <div className="mt-4 overflow-x-auto">
          <ol className="flex min-w-max gap-1 text-[11px]">
            {PO_STAGES.map((st, i) => (
              <li key={st.key} className={clsx("rounded-full px-2 py-1", i < idx ? "bg-brand-100 text-brand-800" : i === idx ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}>{st.label}</li>
            ))}
          </ol>
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Order details" className="lg:col-span-2">
          <KV items={[
            ["Vendor", <Link key="v" href={`/vendors/${po.vendor_id}`} className="text-brand-700 hover:underline">{po.company_name}</Link>],
            ["RFQ", po.rfq_id ? <Link key="r" href={`/rfqs/${po.rfq_id}?tab=evaluation`} className="text-brand-700 hover:underline">{po.rfq_number}</Link> : "—"],
            ["Equipment", [po.category_name, po.type_name].filter(Boolean).join(" · ")],
            ["PO value", money(po.amount, po.currency)],
            ["Budget", money(po.estimated_budget, po.currency)],
            ["Issued", date(po.created_at)],
            ["Expected delivery", date(po.expected_delivery)],
            ["Delivered", date(po.delivered_on)],
            ["Delivery performance", po.delivered_on && po.expected_delivery ? (new Date(po.delivered_on) <= new Date(po.expected_delivery) ? <Badge key="d" tone="green">On time</Badge> : <Badge key="d" tone="red">Late by {Math.round((new Date(po.delivered_on).getTime() - new Date(po.expected_delivery).getTime()) / 86400000)} days</Badge>) : "—"],
          ]} />
        </Card>
        <Card title="Post progress update">
          {can.edit(s.role) ? <PoUpdate endpoint={`/api/orders/${po.id}/events`} current={po.status} side="org" /> : <p className="text-sm text-slate-500">View only</p>}
        </Card>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Timeline">
          <ol className="relative space-y-4 border-l border-slate-200 pl-4">
            {events.map((e) => (
              <li key={e.id}>
                <span className={clsx("absolute -left-1.5 mt-1 h-3 w-3 rounded-full", e.actor_type === "vendor" ? "bg-violet-500" : "bg-brand-500")} />
                <div className="text-sm font-medium">{e.status ? stageLabel(e.status) : "Update"} {e.progress !== null && <span className="text-xs text-slate-500">· {e.progress}%</span>}</div>
                {e.note && <div className="text-sm text-slate-700">{e.note}</div>}
                <div className="text-xs text-slate-400">{e.actor_name} ({e.actor_type}) · {dateTime(e.created_at)}</div>
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Inspections on this order" actions={can.evaluate(s.role) ? <QualityForm vendorId={po.vendor_id} poId={po.id} /> : null}>
          {quality.length === 0 ? <p className="text-sm text-slate-500">No inspection records yet.</p> : (
            <ul className="divide-y divide-slate-100">
              {quality.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-2 py-2 text-sm">
                  <div><div className="font-medium">{r.inspection_type} <StatusBadge status={r.result} /></div><div className="text-xs text-slate-500">{date(r.inspected_on)} · {r.inspector || "—"} · {r.ncr_count} NCR</div>{r.remarks && <div className="text-xs">{r.remarks}</div>}</div>
                  <ScorePill value={Number(r.score)} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

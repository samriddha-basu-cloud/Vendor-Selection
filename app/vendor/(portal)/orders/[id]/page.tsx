import { notFound } from "next/navigation";
import clsx from "clsx";
import { requireVendorPage } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { PageHeader, Card, KV, Progress } from "@/components/ui";
import { money, date, dateTime, stageLabel, PO_STAGES } from "@/lib/format";
import PoUpdate from "@/components/PoUpdate";

export default async function VendorOrder({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireVendorPage();
  const id = Number((await params).id);
  const po = await one("SELECT p.*, r.rfq_number FROM purchase_orders p LEFT JOIN rfqs r ON r.id=p.rfq_id WHERE p.id=$1 AND p.vendor_id=$2", [id, s.id]);
  if (!po) notFound();
  const events = await q("SELECT * FROM po_events WHERE po_id=$1 ORDER BY created_at DESC", [id]);
  const idx = PO_STAGES.findIndex((x) => x.key === po.status);
  return (
    <>
      <PageHeader back={{ href: "/vendor/orders", label: "Purchase orders" }} title={po.po_number} subtitle={po.title} />
      <Card className="mb-4">
        <div className="mb-2 flex justify-between text-sm"><span className="font-medium">{stageLabel(po.status)}</span><span>{po.progress}%</span></div>
        <Progress value={po.progress} />
        <div className="mt-3 overflow-x-auto"><ol className="flex min-w-max gap-1 text-[11px]">{PO_STAGES.map((st, i) => <li key={st.key} className={clsx("rounded-full px-2 py-1", i < idx ? "bg-indigo-100 text-indigo-800" : i === idx ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500")}>{st.label}</li>)}</ol></div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Order">
          <KV items={[["RFQ", po.rfq_number], ["Value", money(po.amount, po.currency)], ["Issued", date(po.created_at)], ["Expected delivery", date(po.expected_delivery)], ["Delivered", date(po.delivered_on)]]} />
        </Card>
        <Card title="Post progress update">
          {["commissioned", "closed"].includes(po.status) ? <p className="text-sm text-slate-500">This order is complete.</p> : <PoUpdate endpoint={`/api/vendor/orders/${po.id}/events`} current={po.status} side="vendor" />}
        </Card>
      </div>
      <Card title="Timeline" className="mt-4">
        <ol className="space-y-3">
          {events.map((e) => (
            <li key={e.id} className="text-sm">
              <div className="font-medium">{e.status ? stageLabel(e.status) : "Update"} {e.progress !== null && <span className="text-xs text-slate-500">· {e.progress}%</span>}</div>
              {e.note && <div>{e.note}</div>}
              <div className="text-xs text-slate-400">{e.actor_name} · {dateTime(e.created_at)}</div>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}

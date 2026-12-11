import Link from "next/link";
import { q } from "@/lib/db";
import { requireOrgPage } from "@/lib/auth";
import { PageHeader, Progress, Empty, Badge, Stat } from "@/components/ui";
import { BarsChart } from "@/components/charts";
import { money, date, stageLabel, PO_STAGES, compact } from "@/lib/format";

export default async function OrdersPage() {
  const s = await requireOrgPage();
  const rows = await q(`SELECT p.*, v.company_name, r.rfq_number, r.category_name FROM purchase_orders p
    LEFT JOIN vendors v ON v.id=p.vendor_id LEFT JOIN rfqs r ON r.id=p.rfq_id WHERE p.org_id=$1 ORDER BY p.created_at DESC`, [s.orgId]);
  const today = new Date(new Date().toDateString());
  const late = rows.filter((p) => p.expected_delivery && !p.delivered_on && new Date(p.expected_delivery) < today && !["commissioned", "closed"].includes(p.status));
  const byStage = PO_STAGES.filter((s) => s.key !== "closed").map((s) => ({ stage: s.label.split(" (")[0], count: rows.filter((p) => p.status === s.key).length }));
  return (
    <>
      <PageHeader title="Purchase orders" subtitle="Track every order from PO to commissioning" />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total POs" value={rows.length} />
        <Stat label="Open" value={rows.filter((p) => !["commissioned", "closed"].includes(p.status)).length} tone="blue" />
        <Stat label="Overdue" value={late.length} tone={late.length ? "red" : "green"} />
        <Stat label="Total value" value={compact(rows.reduce((a, p) => a + Number(p.amount || 0), 0))} tone="violet" />
      </div>
      {rows.length > 0 && <div className="card mb-4 p-4"><div className="mb-2 text-sm font-semibold">Orders by stage</div><BarsChart data={byStage} xKey="stage" bars={[{ key: "count", name: "Orders" }]} height={220} /></div>}
      {rows.length === 0 ? <Empty title="No purchase orders yet" hint="POs are created when you award an RFQ." /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((p) => {
            const overdue = late.includes(p);
            return (
              <Link key={p.id} href={`/orders/${p.id}`} className="card block p-4 transition hover:border-brand-400">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-ink">{p.po_number}</div>
                    <div className="truncate text-xs text-slate-500">{p.title} · {p.company_name}</div>
                  </div>
                  <div className="text-right text-sm font-semibold">{money(p.amount, p.currency)}</div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs"><span>{stageLabel(p.status)}</span><span>{p.progress}%</span></div>
                <Progress value={p.progress} tone={overdue ? "red" : "brand"} />
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span>Expected {date(p.expected_delivery)}</span>
                  {p.delivered_on && <Badge tone="green">Delivered {date(p.delivered_on)}</Badge>}
                  {overdue && <Badge tone="red">Overdue</Badge>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}

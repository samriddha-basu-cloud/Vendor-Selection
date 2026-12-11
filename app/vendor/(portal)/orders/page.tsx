import Link from "next/link";
import { requireVendorPage } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHeader, Progress, Empty } from "@/components/ui";
import { money, date, stageLabel } from "@/lib/format";

export default async function VendorOrders() {
  const s = await requireVendorPage();
  const rows = await q("SELECT * FROM purchase_orders WHERE vendor_id=$1 ORDER BY created_at DESC", [s.id]);
  return (
    <>
      <PageHeader title="Purchase orders" subtitle="Post progress updates so the purchaser can track your orders" />
      {rows.length === 0 ? <Empty title="No purchase orders yet" /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((p) => (
            <Link key={p.id} href={`/vendor/orders/${p.id}`} className="card block p-4">
              <div className="flex justify-between gap-2"><div className="font-semibold">{p.po_number}</div><div className="text-sm font-semibold">{money(p.amount, p.currency)}</div></div>
              <div className="truncate text-xs text-slate-500">{p.title}</div>
              <div className="mt-2 flex justify-between text-xs"><span>{stageLabel(p.status)}</span><span>{p.progress}%</span></div>
              <Progress value={p.progress} />
              <div className="mt-2 text-xs text-slate-500">Expected delivery {date(p.expected_delivery)}</div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

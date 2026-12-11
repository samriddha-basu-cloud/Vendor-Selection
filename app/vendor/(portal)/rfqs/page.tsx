import Link from "next/link";
import { requireVendorPage } from "@/lib/auth";
import { vendorRfqs } from "@/lib/vendor-queries";
import { PageHeader, StatusBadge, Empty, Badge } from "@/components/ui";
import { dateTime } from "@/lib/format";

export default async function VendorRfqs() {
  const s = await requireVendorPage();
  const rows = await vendorRfqs(s.id);
  return (
    <>
      <PageHeader title="Requests for quotation" subtitle="RFQs you are invited to, plus open RFQs for the equipment you supply" />
      {rows.length === 0 ? <Empty title="No RFQs yet" hint="Make sure your profile lists the equipment categories you supply." /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <Link key={r.id} href={`/vendor/rfqs/${r.id}`} className="card block p-4 transition hover:border-indigo-400">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><div className="truncate font-semibold text-ink">{r.title}</div><div className="text-xs text-slate-500">{r.rfq_number} · {r.category_name}{r.type_name ? ` · ${r.type_name}` : ""}</div></div>
                <StatusBadge status={r.status === "published" ? "open" : r.status} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500">Due {dateTime(r.bid_due_date)}</span>
                {r.visibility === "open" && !r.invite_status && <Badge tone="violet">open RFQ</Badge>}
                <StatusBadge status={r.quote_status ?? "not started"} />
                {r.revision > 0 && <Badge>R{r.revision}</Badge>}
                {r.revision_until && new Date(r.revision_until) > new Date() && <Badge tone="amber">revision requested</Badge>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

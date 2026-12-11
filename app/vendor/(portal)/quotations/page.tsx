import Link from "next/link";
import { requireVendorPage } from "@/lib/auth";
import { q } from "@/lib/db";
import { PageHeader, StatusBadge, Empty, Badge } from "@/components/ui";
import { money, date } from "@/lib/format";

export default async function VendorQuotes() {
  const s = await requireVendorPage();
  const rows = await q(`SELECT qt.*, r.rfq_number, r.title, r.status AS rfq_status FROM quotations qt JOIN rfqs r ON r.id=qt.rfq_id WHERE qt.vendor_id=$1 ORDER BY qt.updated_at DESC`, [s.id]);
  return (
    <>
      <PageHeader title="My quotations" subtitle="Drafts, submissions, revisions and outcomes" />
      {rows.length === 0 ? <Empty title="No quotations yet" /> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="tbl">
            <thead><tr><th>RFQ</th><th>Status</th><th>Rev.</th><th className="text-right">Total</th><th>Validity</th><th>Valid until</th><th>Submitted</th></tr></thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id}>
                  <td><Link href={`/vendor/rfqs/${x.rfq_id}`} className="font-medium text-indigo-700 hover:underline">{x.rfq_number}</Link><div className="text-xs text-slate-500">{x.title}</div></td>
                  <td><StatusBadge status={x.status} /></td>
                  <td>{x.revision ? `R${x.revision}` : "—"}</td>
                  <td className="text-right tabular-nums">{money(x.total_amount, x.currency)}</td>
                  <td><StatusBadge status={x.validity_status} /></td>
                  <td><Badge tone={x.valid_until && new Date(x.valid_until) < new Date() ? "red" : "gray"}>{date(x.valid_until)}</Badge></td>
                  <td className="text-xs">{date(x.submitted_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

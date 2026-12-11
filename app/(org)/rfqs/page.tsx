import Link from "next/link";
import { q } from "@/lib/db";
import { requireOrgPage, can } from "@/lib/auth";
import { PageHeader, StatusBadge, Empty, Badge } from "@/components/ui";
import { date, dateTime, money } from "@/lib/format";

const STATUSES = ["all", "draft", "published", "evaluation", "awarded", "closed", "cancelled"];

export default async function RfqList({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; category?: string }> }) {
  const s = await requireOrgPage();
  const sp = await searchParams;
  const status = sp.status && STATUSES.includes(sp.status) ? sp.status : "all";
  const params: unknown[] = [s.orgId];
  const where: string[] = ["r.org_id=$1"];
  if (status !== "all") { params.push(status); where.push(`r.status=$${params.length}`); }
  if (sp.q) { params.push(`%${sp.q}%`); where.push(`(r.title ILIKE $${params.length} OR r.rfq_number ILIKE $${params.length} OR r.plant_location ILIKE $${params.length})`); }
  if (sp.category) { params.push(Number(sp.category)); where.push(`r.category_id=$${params.length}`); }
  const [rows, cats, counts] = await Promise.all([
    q(
      `SELECT r.*, (SELECT COUNT(*)::int FROM rfq_vendors rv WHERE rv.rfq_id=r.id) AS invited,
        (SELECT COUNT(*)::int FROM quotations qt WHERE qt.rfq_id=r.id AND qt.status IN ('submitted','awarded','not_awarded')) AS bids,
        (SELECT v.company_name FROM quotations qt JOIN vendors v ON v.id=qt.vendor_id WHERE qt.id=r.awarded_quotation_id) AS awardee
       FROM rfqs r WHERE ${where.join(" AND ")} ORDER BY r.created_at DESC LIMIT 200`,
      params
    ),
    q("SELECT id, name FROM equipment_categories WHERE org_id=$1 ORDER BY name", [s.orgId]),
    q("SELECT status, COUNT(*)::int n FROM rfqs WHERE org_id=$1 GROUP BY status", [s.orgId]),
  ]);
  const count = (k: string) => (k === "all" ? counts.reduce((a, c) => a + c.n, 0) : counts.find((c) => c.status === k)?.n ?? 0);
  return (
    <>
      <PageHeader
        title="RFQs & evaluations"
        subtitle="Every sourcing event with its bids, evaluation and award"
        actions={can.edit(s.role) ? <Link href="/rfqs/new" className="btn-primary">+ New RFQ</Link> : null}
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="flex min-w-max gap-1">
            {STATUSES.map((st) => (
              <Link key={st} href={`/rfqs?status=${st}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ""}`} className={`rounded-full px-3 py-1 text-sm ${status === st ? "bg-brand-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
                {st} <span className="opacity-70">({count(st)})</span>
              </Link>
            ))}
          </div>
        </div>
        <form className="flex flex-wrap gap-2">
          <input type="hidden" name="status" value={status} />
          <select name="category" defaultValue={sp.category || ""} className="input w-full sm:w-44">
            <option value="">All equipment</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input name="q" defaultValue={sp.q || ""} placeholder="Search title / number / plant" className="input w-full sm:w-48" />
          <button className="btn-secondary">Filter</button>
        </form>
      </div>
      {rows.length === 0 ? (
        <Empty title="No RFQs found" hint="Create an RFQ to start collecting quotations." action={can.edit(s.role) ? <Link href="/rfqs/new" className="btn-primary">New RFQ</Link> : null} />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
            <table className="tbl">
              <thead>
                <tr><th>RFQ</th><th>Equipment</th><th>Status</th><th>Bids</th><th>Due</th><th>Budget</th><th>Awarded to</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/rfqs/${r.id}`} className="font-medium text-brand-700 hover:underline">{r.title}</Link><div className="text-xs text-slate-500">{r.rfq_number} · {date(r.created_at)}</div></td>
                    <td className="text-xs">{r.category_name ?? "—"}<div className="text-slate-500">{r.type_name}</div></td>
                    <td><StatusBadge status={r.status} /></td>
                    <td><Badge tone={r.bids ? "green" : "gray"}>{r.bids}/{r.visibility === "open" ? "open" : r.invited}</Badge></td>
                    <td className="text-xs">{dateTime(r.bid_due_date)}</td>
                    <td className="text-xs">{money(r.estimated_budget, r.currency)}</td>
                    <td className="text-xs">{r.awardee ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-2 md:hidden">
            {rows.map((r) => (
              <Link key={r.id} href={`/rfqs/${r.id}`} className="card block p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-ink">{r.title}</div>
                    <div className="text-xs text-slate-500">{r.rfq_number} · {r.category_name}</div>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <div className="mt-2 flex justify-between text-xs text-slate-500">
                  <span>{r.bids} bid(s)</span>
                  <span>Due {date(r.bid_due_date)}</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}

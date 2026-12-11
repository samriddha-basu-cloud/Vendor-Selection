import Link from "next/link";
import { q, getSetting } from "@/lib/db";
import { requireOrgPage, can } from "@/lib/auth";
import { PageHeader, StatusBadge, Empty, ScorePill, Badge } from "@/components/ui";
import { compact } from "@/lib/format";
import AddVendor from "./AddVendor";

const STATUSES = ["all", "pending", "approved", "suspended", "blacklisted"];

export default async function VendorsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; category?: string }> }) {
  const s = await requireOrgPage();
  const sp = await searchParams;
  const status = sp.status && STATUSES.includes(sp.status) ? sp.status : "all";
  const params: unknown[] = [s.orgId];
  const where: string[] = ["v.org_id=$1"];
  if (status !== "all") { params.push(status); where.push(`v.status=$${params.length}`); }
  if (sp.q) { params.push(`%${sp.q}%`); where.push(`(v.company_name ILIKE $${params.length} OR v.city ILIKE $${params.length} OR v.email ILIKE $${params.length})`); }
  if (sp.category) { params.push(Number(sp.category)); where.push(`v.categories @> to_jsonb($${params.length}::int)`); }
  const [rows, cats] = await Promise.all([
    q(
      `SELECT v.*,
        (SELECT COUNT(*)::int FROM quotations qt WHERE qt.vendor_id=v.id AND qt.status IN ('submitted','awarded','not_awarded')) AS bids,
        (SELECT COUNT(*)::int FROM quotations qt WHERE qt.vendor_id=v.id AND qt.status='awarded') AS wins,
        (SELECT COALESCE(SUM(amount),0)::float FROM purchase_orders p WHERE p.vendor_id=v.id) AS po_value,
        (SELECT AVG(score)::float FROM quality_records qr WHERE qr.vendor_id=v.id) AS quality,
        (SELECT COALESCE(SUM(ncr_count),0)::int FROM quality_records qr WHERE qr.vendor_id=v.id) AS ncrs
       FROM vendors v WHERE ${where.join(" AND ")} ORDER BY v.status='pending' DESC, v.company_name`,
      params
    ),
    q("SELECT id, name FROM equipment_categories WHERE org_id=$1 ORDER BY name", [s.orgId]),
  ]);
  const certs = await getSetting<string[]>(s.orgId, "certifications", []);
  const catName = (id: number) => cats.find((c) => c.id === Number(id))?.name;
  return (
    <>
      <PageHeader title="Vendors" subtitle="Approved vendor list, registrations, performance and history" actions={can.edit(s.role) ? <AddVendor categories={cats} certifications={certs} /> : null} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="flex min-w-max gap-1">
            {STATUSES.map((st) => (
              <Link key={st} href={`/vendors?status=${st}`} className={`rounded-full px-3 py-1 text-sm ${status === st ? "bg-brand-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>{st}</Link>
            ))}
          </div>
        </div>
        <form className="flex flex-wrap gap-2">
          <input type="hidden" name="status" value={status} />
          <select name="category" defaultValue={sp.category || ""} className="input w-full sm:w-44"><option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input name="q" defaultValue={sp.q || ""} placeholder="Search vendors" className="input w-full sm:w-44" />
          <button className="btn-secondary">Filter</button>
        </form>
      </div>
      {rows.length === 0 ? <Empty title="No vendors found" hint="Vendors register themselves at /vendor, or add one here." /> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((v) => (
            <Link key={v.id} href={`/vendors/${v.id}`} className="card block p-4 transition hover:border-brand-400">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-ink">{v.company_name}</div>
                  <div className="truncate text-xs text-slate-500">{[v.city, v.country].filter(Boolean).join(", ") || v.email}</div>
                </div>
                <StatusBadge status={v.status} />
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                <div><div className="text-sm font-semibold">{v.bids}</div><div className="text-[10px] uppercase text-slate-500">Bids</div></div>
                <div><div className="text-sm font-semibold">{v.wins}</div><div className="text-[10px] uppercase text-slate-500">Wins</div></div>
                <div><div className="text-sm font-semibold">{compact(v.po_value)}</div><div className="text-[10px] uppercase text-slate-500">PO value</div></div>
                <div><ScorePill value={v.quality} /><div className="text-[10px] uppercase text-slate-500">Quality</div></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {(v.categories || []).slice(0, 3).map((c: number) => <Badge key={c} tone="teal">{catName(c)}</Badge>)}
                {(v.categories || []).length > 3 && <Badge>+{v.categories.length - 3}</Badge>}
                {v.ncrs > 0 && <Badge tone="red">{v.ncrs} NCR</Badge>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

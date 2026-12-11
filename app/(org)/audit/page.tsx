import Link from "next/link";
import { q } from "@/lib/db";
import { requireOrgPage } from "@/lib/auth";
import { PageHeader, Badge } from "@/components/ui";
import { dateTime } from "@/lib/format";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ actor?: string; q?: string; page?: string }> }) {
  const s = await requireOrgPage();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const params: unknown[] = [s.orgId];
  const where: string[] = ["org_id=$1"];
  if (sp.actor === "org" || sp.actor === "vendor") { params.push(sp.actor); where.push(`actor_type=$${params.length}`); }
  if (sp.q) { params.push(`%${sp.q}%`); where.push(`(action ILIKE $${params.length} OR actor_name ILIKE $${params.length} OR entity ILIKE $${params.length})`); }
  params.push(100, (page - 1) * 100);
  const rows = await q(`SELECT * FROM audit_logs WHERE ${where.join(" AND ")} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
  return (
    <>
      <PageHeader title="Audit trail" subtitle="Every action by your team and by vendors is recorded and cannot be edited." actions={
        <form className="flex flex-wrap gap-2">
          <select name="actor" defaultValue={sp.actor || ""} className="input w-full sm:w-36"><option value="">All actors</option><option value="org">Organization</option><option value="vendor">Vendors</option></select>
          <input name="q" defaultValue={sp.q || ""} placeholder="Search" className="input w-full sm:w-40" />
          <button className="btn-secondary">Filter</button>
        </form>
      } />
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="tbl">
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record</th><th>Details</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap text-xs">{dateTime(r.created_at)}</td>
                <td className="text-xs">{r.actor_name} <Badge tone={r.actor_type === "vendor" ? "violet" : "gray"}>{r.actor_type}</Badge></td>
                <td className="text-xs">{r.action}</td>
                <td className="text-xs">{r.rfq_id ? <Link href={`/rfqs/${r.rfq_id}?tab=activity`} className="text-brand-700 hover:underline">RFQ #{r.rfq_id}</Link> : r.entity ? `${r.entity} #${r.entity_id ?? ""}` : "—"}</td>
                <td className="max-w-md truncate text-xs text-slate-500">{r.details && Object.keys(r.details).length ? JSON.stringify(r.details) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex justify-between text-sm">
        {page > 1 ? <Link className="btn-secondary btn-sm" href={`/audit?page=${page - 1}&actor=${sp.actor || ""}&q=${sp.q || ""}`}>← Newer</Link> : <span />}
        {rows.length === 100 && <Link className="btn-secondary btn-sm" href={`/audit?page=${page + 1}&actor=${sp.actor || ""}&q=${sp.q || ""}`}>Older →</Link>}
      </div>
    </>
  );
}

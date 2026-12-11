import Link from "next/link";
import { q, getSetting } from "@/lib/db";
import { requireOrgPage, can } from "@/lib/auth";
import { PageHeader, Card, Badge } from "@/components/ui";
import MasterTable from "@/components/MasterTable";
import ListSetting from "@/components/ListSetting";

export default async function CatalogPage() {
  const s = await requireOrgPage();
  const [cats, standards] = await Promise.all([
    q(`SELECT c.*, (SELECT COUNT(*)::int FROM equipment_types t WHERE t.category_id=c.id) AS types,
        (SELECT COUNT(*)::int FROM spec_templates st WHERE st.category_id=c.id) AS specs,
        (SELECT COUNT(*)::int FROM rfqs r WHERE r.category_id=c.id) AS rfqs
       FROM equipment_categories c WHERE c.org_id=$1 ORDER BY c.name`, [s.orgId]),
    q("SELECT * FROM standards WHERE org_id=$1 ORDER BY body, code", [s.orgId]),
  ]);
  const certs = await getSetting<string[]>(s.orgId, "certifications", []);
  const editable = can.edit(s.role);
  return (
    <>
      <PageHeader title="Equipment catalog" subtitle="Equipment categories, types and technical specification templates used to build RFQs. Everything is editable." />
      <Card title={`Equipment categories (${cats.length})`} className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cats.map((c) => (
            <Link key={c.id} href={`/catalog/${c.id}`} className="min-w-0 rounded-xl border border-slate-200 p-4 transition hover:border-brand-500 hover:shadow-sm">
              <div className="font-medium text-ink">{c.name}</div>
              <div className="mt-1 line-clamp-2 text-xs text-slate-500">{c.description}</div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge tone="teal">{c.types} types</Badge>
                <Badge tone="blue">{c.specs} spec params</Badge>
                {c.rfqs > 0 && <Badge>{c.rfqs} RFQs</Badge>}
              </div>
              <div className="mt-2 truncate text-[11px] text-slate-400">{(c.standards || []).join(" · ")}</div>
            </Link>
          ))}
        </div>
        {editable && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="mb-2 text-sm font-medium">Add a new equipment category</div>
            <MasterTable table="equipment_categories" rows={[]} addLabel="New category" cols={[
              { key: "name", label: "Name", width: "220px" },
              { key: "description", label: "Description", width: "280px" },
              { key: "standards", label: "Applicable standards", type: "list", width: "260px", placeholder: "API 650, ASME BPVC Sec VIII Div 1" },
            ]} />
          </div>
        )}
      </Card>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title={`Standards library (${standards.length})`} className="xl:col-span-2">
          <MasterTable table="standards" rows={standards} readOnly={!editable} addLabel="Add standard" cols={[
            { key: "code", label: "Code", width: "170px" },
            { key: "title", label: "Title", width: "320px" },
            { key: "body", label: "Body", type: "select", width: "100px", options: ["API", "ASME", "ASTM", "TEMA", "NACE", "ISO", "IEC", "EN", "IS", "Other"].map((x) => ({ value: x, label: x })) },
          ]} />
        </Card>
        <Card title="Vendor certifications list">
          <p className="mb-3 text-xs text-slate-500">Used in vendor profiles and as "required certifications" on RFQs (feeds the qualification part of the technical score).</p>
          <ListSetting settingKey="certifications" initial={certs} placeholder="e.g. ASME U Stamp" readOnly={s.role !== "admin"} />
        </Card>
      </div>
    </>
  );
}

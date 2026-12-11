import { notFound } from "next/navigation";
import { q, one } from "@/lib/db";
import { requireOrgPage, can } from "@/lib/auth";
import { PageHeader, Card } from "@/components/ui";
import MasterTable from "@/components/MasterTable";
import { RULE_LABELS } from "@/lib/format";
import DeleteCategory from "./DeleteCategory";

export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireOrgPage();
  const { id } = await params;
  const cat = await one("SELECT * FROM equipment_categories WHERE id=$1 AND org_id=$2", [Number(id), s.orgId]);
  if (!cat) notFound();
  const [types, specs] = await Promise.all([
    q("SELECT * FROM equipment_types WHERE category_id=$1 ORDER BY id", [cat.id]),
    q("SELECT * FROM spec_templates WHERE category_id=$1 ORDER BY sort, id", [cat.id]),
  ]);
  const editable = can.edit(s.role);
  const ruleOpts = Object.entries(RULE_LABELS).map(([value, label]) => ({ value, label }));
  return (
    <>
      <PageHeader title={cat.name} subtitle={cat.description} back={{ href: "/catalog", label: "Equipment catalog" }} actions={editable ? <DeleteCategory id={cat.id} /> : null} />
      <Card title="Category details" className="mb-4">
        <MasterTable table="equipment_categories" rows={[cat]} readOnly={!editable} addLabel="—" cols={[
          { key: "name", label: "Name", width: "220px" },
          { key: "description", label: "Description", type: "textarea", width: "320px" },
          { key: "standards", label: "Applicable standards", type: "list", width: "300px" },
        ]} />
      </Card>
      <Card title={`Types of ${cat.name} (${types.length})`} className="mb-4">
        <MasterTable table="equipment_types" rows={types} readOnly={!editable} defaults={{ category_id: cat.id }} addLabel="Add type" cols={[
          { key: "name", label: "Type", width: "260px" },
          { key: "description", label: "Description / notes", width: "360px" },
        ]} />
      </Card>
      <Card title={`Technical specification template (${specs.length} parameters)`}>
        <p className="mb-3 text-xs text-slate-500">
          These parameters pre-fill the technical section of every RFQ for this category. Leave “Applies to type” empty for all types. The rule decides how a vendor’s offered value is scored against the required value.
        </p>
        <MasterTable table="spec_templates" rows={specs} readOnly={!editable} defaults={{ category_id: cat.id }} addLabel="Add parameter" cols={[
          { key: "name", label: "Parameter", width: "220px" },
          { key: "unit", label: "Unit", width: "80px" },
          { key: "type_id", label: "Applies to type", type: "select", width: "170px", options: [{ value: "", label: "All types" }, ...types.map((t) => ({ value: t.id, label: t.name }))] },
          { key: "data_type", label: "Input", type: "select", width: "100px", options: ["number", "text", "select", "boolean"].map((x) => ({ value: x, label: x })) },
          { key: "rule", label: "Scoring rule", type: "select", width: "180px", options: ruleOpts },
          { key: "default_value", label: "Default required", width: "130px" },
          { key: "options", label: "Options (select)", type: "list", width: "160px" },
          { key: "weight", label: "Weight", type: "number", width: "70px" },
          { key: "mandatory", label: "Mandatory", type: "checkbox" },
          { key: "standard_ref", label: "Standard", width: "170px" },
          { key: "sort", label: "Order", type: "number", width: "60px" },
        ]} />
      </Card>
    </>
  );
}

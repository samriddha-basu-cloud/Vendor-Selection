import { q } from "@/lib/db";
import { requireOrgPage, can } from "@/lib/auth";
import { PageHeader, Card } from "@/components/ui";
import MasterTable from "@/components/MasterTable";
import { TERM_CATEGORIES, TERM_TYPE_LABELS } from "@/lib/format";

export default async function LibraryPage() {
  const s = await requireOrgPage();
  const [terms, heads] = await Promise.all([
    q("SELECT * FROM term_templates WHERE org_id=$1 ORDER BY CASE category WHEN 'general' THEN 1 WHEN 'commercial' THEN 2 WHEN 'legal' THEN 3 ELSE 4 END, sort, id", [s.orgId]),
    q("SELECT * FROM cost_head_templates WHERE org_id=$1 ORDER BY sort, id", [s.orgId]),
  ]);
  const editable = can.edit(s.role);
  const total = heads.reduce((a, h) => a + Number(h.default_weight), 0);
  return (
    <>
      <PageHeader title="Terms & conditions and cost library" subtitle="Standard clauses and P2P cost heads offered when building an RFQ. Each RFQ copies these and can adjust them." />
      <Card title={`P2P cost heads (default weights total ${total})`} className="mb-4">
        <MasterTable table="cost_head_templates" rows={heads} readOnly={!editable} addLabel="Add cost head" cols={[
          { key: "name", label: "Cost head", width: "240px" },
          { key: "description", label: "What it covers", width: "360px" },
          { key: "default_weight", label: "Default weight", type: "number", width: "90px" },
          { key: "sort", label: "Order", type: "number", width: "60px" },
        ]} />
      </Card>
      <Card title={`Terms & conditions clauses (${terms.length})`}>
        <p className="mb-3 text-xs text-slate-500">
          “Loading %” is added to the vendor’s evaluated price when the vendor deviates from or rejects that clause (standard commercial loading practice). Mandatory clauses that are rejected disqualify the bid.
        </p>
        <MasterTable table="term_templates" rows={terms} readOnly={!editable} defaults={{ category: "general" }} addLabel="Add clause" cols={[
          { key: "category", label: "Category", type: "select", width: "120px", options: Object.entries(TERM_CATEGORIES).map(([value, label]) => ({ value, label })) },
          { key: "title", label: "Clause", width: "220px" },
          { key: "description", label: "Description", type: "textarea", width: "320px" },
          { key: "response_type", label: "Response", type: "select", width: "170px", options: Object.entries(TERM_TYPE_LABELS).map(([value, label]) => ({ value, label })) },
          { key: "expected_value", label: "Expected", width: "130px" },
          { key: "unit", label: "Unit", width: "80px" },
          { key: "weight", label: "Weight", type: "number", width: "70px" },
          { key: "mandatory", label: "Mandatory", type: "checkbox" },
          { key: "loading_percent", label: "Loading %", type: "number", width: "80px" },
        ]} />
      </Card>
    </>
  );
}

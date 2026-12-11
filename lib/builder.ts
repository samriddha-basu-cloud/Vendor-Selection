import { q, getSetting, getOrg } from "./db";

export async function builderProps(orgId: number) {
  const [categories, types, specTemplates, headTemplates, termTemplates, vendors, bench] = await Promise.all([
    q("SELECT id, name, standards FROM equipment_categories WHERE org_id=$1 ORDER BY name", [orgId]),
    q("SELECT id, category_id, name FROM equipment_types WHERE org_id=$1 ORDER BY id", [orgId]),
    q("SELECT * FROM spec_templates WHERE org_id=$1 ORDER BY sort, id", [orgId]),
    q("SELECT * FROM cost_head_templates WHERE org_id=$1 ORDER BY sort, id", [orgId]),
    q("SELECT * FROM term_templates WHERE org_id=$1 ORDER BY sort, id", [orgId]),
    q(`SELECT v.id, v.company_name, v.city, v.country, v.categories, v.certifications,
        (SELECT AVG(score)::float FROM quality_records qr WHERE qr.vendor_id=v.id) AS quality,
        (SELECT COUNT(*)::int FROM purchase_orders p WHERE p.vendor_id=v.id) AS wins
       FROM vendors v WHERE v.status='approved' AND v.org_id=$1 ORDER BY v.company_name`, [orgId]),
    q(`SELECT r.category_id, COUNT(*)::int AS n, AVG(p.amount)::float AS avg, MIN(p.amount)::float AS min, MAX(p.amount)::float AS max
       FROM purchase_orders p JOIN rfqs r ON r.id=p.rfq_id WHERE r.category_id IS NOT NULL AND p.org_id=$1 GROUP BY r.category_id`, [orgId]),
  ]);
  const certifications = await getSetting<string[]>(orgId, "certifications", []);
  const defaults = await getSetting<any>(orgId, "evaluation_defaults", { main: { technical: 45, cost: 40, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 } });
  const org = await getOrg(orgId);
  const benchmarks: Record<number, any> = {};
  bench.forEach((b) => (benchmarks[b.category_id] = b));
  return {
    categories,
    types,
    specTemplates: specTemplates.map((s) => ({ ...s, weight: Number(s.weight) })),
    headTemplates,
    termTemplates,
    certifications,
    vendors,
    defaults,
    currency: org.currency || "INR",
    benchmarks,
  };
}

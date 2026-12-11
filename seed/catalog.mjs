// Per-organization master data seeding (shared by the migration script, org signup and demo seeding).
// `query(sql, params)` must return an array of rows.
import * as seed from "./data.mjs";

async function bulkInsert(query, table, cols, rows, returning = "") {
  if (!rows.length) return [];
  const out = [];
  const chunk = Math.max(1, Math.floor(30000 / cols.length));
  for (let i = 0; i < rows.length; i += chunk) {
    const part = rows.slice(i, i + chunk);
    const params = [];
    const values = part.map((r) => `(${r.map((v) => { params.push(v); return `$${params.length}`; }).join(",")})`).join(",");
    const res = await query(`INSERT INTO ${table} (${cols.join(",")}) VALUES ${values} ${returning}`, params);
    out.push(...(res || []));
  }
  return out;
}

export function slugify(name) {
  return String(name || "org").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "org";
}

/** Copies the standard petrochemical catalog, cost heads, T&C library and settings into an organization. */
export async function seedOrgCatalog(query, orgId) {
  await bulkInsert(query, "standards", ["org_id", "code", "title", "body"], seed.standards.map(([c, t, b]) => [orgId, c, t, b]));
  const cats = await bulkInsert(
    query,
    "equipment_categories",
    ["org_id", "name", "description", "standards"],
    seed.equipment.map((c) => [orgId, c.name, c.description, JSON.stringify(c.standards)]),
    "RETURNING id, name"
  );
  const catId = new Map(cats.map((c) => [c.name, c.id]));
  const types = [];
  const specs = [];
  for (const c of seed.equipment) {
    const id = catId.get(c.name);
    c.types.forEach((t) => types.push([orgId, id, t]));
    c.specs.forEach(([name, unit, dataType, rule, def, weight, mandatory, std, options], i) =>
      specs.push([orgId, id, name, unit || null, dataType, rule, def || null, weight, mandatory, std || null, JSON.stringify(options || []), i])
    );
  }
  await bulkInsert(query, "equipment_types", ["org_id", "category_id", "name"], types);
  await bulkInsert(query, "spec_templates", ["org_id", "category_id", "name", "unit", "data_type", "rule", "default_value", "weight", "mandatory", "standard_ref", "options", "sort"], specs);
  await bulkInsert(query, "cost_head_templates", ["org_id", "name", "description", "default_weight", "sort"], seed.costHeads.map(([n, d, w], i) => [orgId, n, d, w, i]));
  await bulkInsert(
    query,
    "term_templates",
    ["org_id", "category", "title", "description", "expected_value", "response_type", "unit", "weight", "mandatory", "loading_percent", "sort"],
    seed.terms.map(([c, t, d, e, rt, u, w, m, l], i) => [orgId, c, t, d, e, rt, u || null, w, m, l, i])
  );
  await query(
    `INSERT INTO org_settings (org_id, key, value) VALUES ($1,'certifications',$2), ($1,'evaluation_defaults',$3) ON CONFLICT (org_id, key) DO NOTHING`,
    [orgId, JSON.stringify(seed.certifications), JSON.stringify(seed.defaultEvaluation)]
  );
}

/** Creates an organization with a unique slug and its catalog. Returns the org row. */
export async function createOrganization(query, { name, currency = "INR", rfqPrefix = "RFQ", poPrefix = "PO", industry = null, location = null, isDemo = false, demoKey = null, slug = null }) {
  let base = slugify(slug || name);
  let candidate = base;
  for (let i = 2; ; i++) {
    const taken = await query("SELECT 1 FROM organizations WHERE slug=$1", [candidate]);
    if (!taken.length) break;
    candidate = `${base}-${i}`;
  }
  const [org] = await query(
    `INSERT INTO organizations (name, slug, currency, rfq_prefix, po_prefix, industry, location, is_demo, demo_key)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [name, candidate, currency, rfqPrefix, poPrefix, industry, location, isDemo, demoKey]
  );
  await seedOrgCatalog(query, org.id);
  return org;
}

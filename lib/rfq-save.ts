import { ApiError, num } from "./api";

type Q = (t: string, p?: unknown[]) => Promise<any[]>;

export function validatePublish(b: any) {
  const missing: string[] = [];
  if (!b.title) missing.push("title");
  if (!b.category_id) missing.push("equipment category");
  if (!b.specs?.length) missing.push("technical parameters");
  if (!b.heads?.length) missing.push("cost heads");
  if (!b.bid_due_date) missing.push("bid due date");
  else if (new Date(b.bid_due_date).getTime() < Date.now()) missing.push("a bid due date in the future");
  if (b.visibility !== "open" && !b.vendors?.length) missing.push("invited vendors");
  if (missing.length) throw new ApiError(400, `Cannot publish – please provide ${missing.join(", ")}`);
}

export async function writeRfq(tx: Q, id: number | null, b: any, user: { id: number; orgId: number }, rfqPrefix = "RFQ") {
  const orgId = user.orgId;
  if (!b.title) throw new ApiError(400, "Title is required");
  const cat = b.category_id ? (await tx("SELECT name FROM equipment_categories WHERE id=$1 AND org_id=$2", [b.category_id, orgId]))[0] : null;
  if (b.category_id && !cat) throw new ApiError(400, "Unknown equipment category");
  const typ = b.type_id ? (await tx("SELECT name FROM equipment_types WHERE id=$1 AND org_id=$2", [b.type_id, orgId]))[0] : null;
  const cols = {
    title: b.title,
    description: b.description || null,
    category_id: b.category_id || null,
    type_id: typ ? b.type_id : null,
    category_name: cat?.name ?? null,
    type_name: typ?.name ?? null,
    quantity: num(b.quantity) ?? 1,
    unit: b.unit || "Nos",
    plant_location: b.plant_location || null,
    delivery_location: b.delivery_location || null,
    incoterm: b.incoterm || null,
    currency: b.currency || "INR",
    estimated_budget: num(b.estimated_budget),
    required_delivery_date: b.required_delivery_date || null,
    bid_due_date: b.bid_due_date || null,
    validity_days: num(b.validity_days) ?? 90,
    visibility: b.visibility === "open" ? "open" : "invited",
    disclose_weights: !!b.disclose_weights,
    required_certifications: JSON.stringify(b.required_certifications || []),
    method: ["weighted", "topsis", "l1"].includes(b.method) ? b.method : "weighted",
    weights: JSON.stringify(b.weights || {}),
    tech_threshold: num(b.tech_threshold) ?? 60,
    tie_threshold: num(b.tie_threshold) ?? 2,
    tie_breakers: JSON.stringify(b.tie_breakers || ["technical", "cost", "terms", "performance", "delivery"]),
    strict_mandatory: b.strict_mandatory !== false,
    exclude_expired: !!b.exclude_expired,
  };
  const keys = Object.keys(cols);
  const vals = Object.values(cols);
  let rfqId = id;
  if (!rfqId) {
    const row = (await tx(
      `INSERT INTO rfqs (org_id, rfq_number, created_by, ${keys.join(",")}) VALUES ($1, $2, $3, ${keys.map((_, i) => `$${i + 4}`).join(",")}) RETURNING id`,
      [orgId, `TMP-${Date.now()}-${Math.random()}`, user.id, ...vals]
    ))[0];
    rfqId = row.id;
    const year = new Date().getFullYear();
    await tx("UPDATE rfqs SET rfq_number=$1 WHERE id=$2", [`${rfqPrefix}-${year}-${String(rfqId).padStart(4, "0")}`, rfqId]);
  } else {
    await tx(`UPDATE rfqs SET ${keys.map((k, i) => `${k}=$${i + 1}`).join(",")}, updated_at=NOW() WHERE id=$${keys.length + 1} AND org_id=$${keys.length + 2}`, [...vals, rfqId, orgId]);
    await tx("DELETE FROM rfq_specs WHERE rfq_id=$1", [rfqId]);
    await tx("DELETE FROM rfq_cost_heads WHERE rfq_id=$1", [rfqId]);
    await tx("DELETE FROM rfq_terms WHERE rfq_id=$1", [rfqId]);
  }
  let i = 0;
  for (const s of b.specs || []) {
    if (!s.name) continue;
    await tx(
      `INSERT INTO rfq_specs (rfq_id, name, unit, data_type, options, rule, required_value, weight, mandatory, standard_ref, sort) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [rfqId, s.name, s.unit || null, s.data_type || "number", JSON.stringify(s.options || []), s.rule || "min", s.required_value ?? null, num(s.weight) ?? 0, !!s.mandatory, s.standard_ref || null, i++]
    );
  }
  i = 0;
  for (const h of b.heads || []) {
    if (!h.name) continue;
    await tx(`INSERT INTO rfq_cost_heads (rfq_id, name, description, weight, sort) VALUES ($1,$2,$3,$4,$5)`, [rfqId, h.name, h.description || null, num(h.weight) ?? 0, i++]);
  }
  i = 0;
  for (const t of b.terms || []) {
    if (!t.title) continue;
    await tx(
      `INSERT INTO rfq_terms (rfq_id, category, title, description, expected_value, response_type, unit, weight, mandatory, loading_percent, sort) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [rfqId, t.category || "general", t.title, t.description || null, t.expected_value || null, t.response_type || "accept", t.unit || null, num(t.weight) ?? 0, !!t.mandatory, num(t.loading_percent) ?? 0, i++]
    );
  }
  const wanted: number[] = (b.vendors || []).map(Number).filter(Boolean);
  const vendorIds: number[] = wanted.length ? (await tx("SELECT id FROM vendors WHERE org_id=$1 AND id = ANY($2::int[])", [orgId, wanted])).map((r) => r.id) : [];
  await tx("DELETE FROM rfq_vendors WHERE rfq_id=$1 AND NOT (vendor_id = ANY($2::int[]))", [rfqId, vendorIds]);
  for (const v of vendorIds) await tx("INSERT INTO rfq_vendors (rfq_id, vendor_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [rfqId, v]);
  if (b.publish) await tx("UPDATE rfqs SET status='published', published_at=NOW() WHERE id=$1", [rfqId]);
  return rfqId!;
}

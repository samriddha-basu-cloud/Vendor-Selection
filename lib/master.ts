import { ApiError } from "./api";
import { one } from "./db";

export const MASTER: Record<string, { cols: string[]; json?: string[]; required: string[]; label: string }> = {
  equipment_categories: { cols: ["name", "description", "standards"], json: ["standards"], required: ["name"], label: "equipment category" },
  equipment_types: { cols: ["category_id", "name", "description"], required: ["category_id", "name"], label: "equipment type" },
  spec_templates: {
    cols: ["category_id", "type_id", "name", "unit", "data_type", "options", "rule", "default_value", "weight", "mandatory", "standard_ref", "sort"],
    json: ["options"],
    required: ["category_id", "name"],
    label: "spec template",
  },
  standards: { cols: ["code", "title", "body", "scope"], required: ["code", "title"], label: "standard" },
  cost_head_templates: { cols: ["name", "description", "default_weight", "sort"], required: ["name"], label: "cost head" },
  term_templates: {
    cols: ["category", "title", "description", "expected_value", "response_type", "unit", "weight", "mandatory", "loading_percent", "sort"],
    required: ["title"],
    label: "term",
  },
};

export function masterDef(table: string) {
  const def = MASTER[table];
  if (!def) throw new ApiError(404, "Unknown table");
  return def;
}

export function pickValues(table: string, b: Record<string, unknown>, partial: boolean) {
  const def = masterDef(table);
  const cols: string[] = [];
  const vals: unknown[] = [];
  for (const c of def.cols) {
    if (!(c in b)) continue;
    let v = b[c];
    if (v === "") v = null;
    if (def.json?.includes(c)) v = JSON.stringify(v ?? []);
    cols.push(c);
    vals.push(v);
  }
  if (!partial) for (const r of def.required) if (b[r] === undefined || b[r] === null || b[r] === "") throw new ApiError(400, `${r} is required`);
  return { cols, vals };
}

/** category_id / type_id references must belong to the caller's organization */
export async function checkParents(orgId: number, b: Record<string, unknown>) {
  if (b.category_id) {
    const c = await one("SELECT id FROM equipment_categories WHERE id=$1 AND org_id=$2", [Number(b.category_id), orgId]);
    if (!c) throw new ApiError(400, "Unknown equipment category");
  }
  if (b.type_id) {
    const t = await one("SELECT id FROM equipment_types WHERE id=$1 AND org_id=$2", [Number(b.type_id), orgId]);
    if (!t) throw new ApiError(400, "Unknown equipment type");
  }
}

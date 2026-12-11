import { ApiError } from "./api";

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

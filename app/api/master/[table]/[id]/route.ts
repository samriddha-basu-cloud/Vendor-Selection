import { route, body, ok, orgApi, EDITORS, ApiError } from "@/lib/api";
import { one, q } from "@/lib/db";
import { masterDef, pickValues } from "@/lib/master";
import { audit } from "@/lib/audit";

export const PUT = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const { table, id } = await ctx.params;
  const def = masterDef(table);
  const { cols, vals } = pickValues(table, await body(req), true);
  if (!cols.length) throw new ApiError(400, "Nothing to update");
  const row = await one(`UPDATE ${table} SET ${cols.map((c, i) => `${c}=$${i + 1}`).join(",")} WHERE id=$${cols.length + 1} RETURNING *`, [...vals, Number(id)]);
  if (!row) throw new ApiError(404, "Not found");
  await audit(s, `master.${def.label.replace(/ /g, "_")}.updated`, table, row.id);
  return ok(row);
});

export const DELETE = route(async (_req, ctx) => {
  const s = await orgApi(EDITORS);
  const { table, id } = await ctx.params;
  const def = masterDef(table);
  await q(`DELETE FROM ${table} WHERE id=$1`, [Number(id)]);
  await audit(s, `master.${def.label.replace(/ /g, "_")}.deleted`, table, Number(id));
  return ok();
});

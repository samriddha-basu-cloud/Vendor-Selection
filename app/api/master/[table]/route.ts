import { route, body, ok, orgApi, EDITORS } from "@/lib/api";
import { one } from "@/lib/db";
import { masterDef, pickValues } from "@/lib/master";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const { table } = await ctx.params;
  const def = masterDef(table);
  const { cols, vals } = pickValues(table, await body(req), false);
  const row = await one(
    `INSERT INTO ${table} (${cols.join(",")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(",")}) RETURNING *`,
    vals
  );
  await audit(s, `master.${def.label.replace(/ /g, "_")}.created`, table, row!.id, { name: row!.name || row!.title || row!.code });
  return ok(row);
});

import { route, body, ok, orgApi, EDITORS } from "@/lib/api";
import { one } from "@/lib/db";
import { masterDef, pickValues, checkParents } from "@/lib/master";
import { audit } from "@/lib/audit";

export const POST = route(async (req, ctx) => {
  const s = await orgApi(EDITORS);
  const { table } = await ctx.params;
  const def = masterDef(table);
  const b = await body(req);
  await checkParents(s.orgId, b);
  const { cols, vals } = pickValues(table, b, false);
  const row = await one(
    `INSERT INTO ${table} (org_id, ${cols.join(",")}) VALUES ($1, ${cols.map((_, i) => `$${i + 2}`).join(",")}) RETURNING *`,
    [s.orgId, ...vals]
  );
  await audit(s, `master.${def.label.replace(/ /g, "_")}.created`, table, row!.id, { name: row!.name || row!.title || row!.code });
  return ok(row);
});

// Creates / updates the database schema and seeds master data on an empty database.
// Runs automatically before `next dev` and `next build` (so every Vercel deploy migrates).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as seed from "../seed/data.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

async function connect() {
  if (url) {
    const { default: pg } = await import("pg");
    const ssl = /localhost|127\.0\.0\.1/.test(url) || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: false };
    const pool = new pg.Pool({ connectionString: url, ssl, max: 1 });
    return {
      exec: (sql) => pool.query(sql),
      query: async (sql, params) => (await pool.query(sql, params)).rows,
      close: () => pool.end(),
    };
  }
  if (process.env.VERCEL) {
    console.warn("[migrate] No DATABASE_URL set on Vercel – connect a Neon database in the Storage tab. Skipping migration.");
    return null;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR || path.join(here, "..", ".pglite");
  const db = new PGlite(dir);
  return {
    exec: (sql) => db.exec(sql),
    query: async (sql, params) => (await db.query(sql, params)).rows,
    close: () => db.close(),
  };
}

async function main() {
  const db = await connect();
  if (!db) return;
  const schema = await readFile(path.join(here, "schema.sql"), "utf8");
  await db.exec(schema);
  console.log("[migrate] schema ok");

  const [{ n }] = await db.query("SELECT COUNT(*)::int AS n FROM equipment_categories");
  if (n === 0) {
    console.log("[migrate] seeding master data…");
    for (const [code, title, body] of seed.standards) {
      await db.query("INSERT INTO standards (code, title, body) VALUES ($1,$2,$3) ON CONFLICT (code) DO NOTHING", [code, title, body]);
    }
    for (const cat of seed.equipment) {
      const [c] = await db.query(
        "INSERT INTO equipment_categories (name, description, standards) VALUES ($1,$2,$3) RETURNING id",
        [cat.name, cat.description, JSON.stringify(cat.standards)]
      );
      for (const t of cat.types) {
        await db.query("INSERT INTO equipment_types (category_id, name) VALUES ($1,$2)", [c.id, t]);
      }
      let sort = 0;
      for (const [name, unit, dataType, rule, def, weight, mandatory, std, options] of cat.specs) {
        await db.query(
          `INSERT INTO spec_templates (category_id, name, unit, data_type, rule, default_value, weight, mandatory, standard_ref, options, sort)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [c.id, name, unit || null, dataType, rule, def || null, weight, mandatory, std || null, JSON.stringify(options || []), sort++]
        );
      }
    }
    let s = 0;
    for (const [name, description, w] of seed.costHeads) {
      await db.query("INSERT INTO cost_head_templates (name, description, default_weight, sort) VALUES ($1,$2,$3,$4) ON CONFLICT (name) DO NOTHING", [name, description, w, s++]);
    }
    s = 0;
    for (const [category, title, description, expected, rt, unit, weight, mandatory, loading] of seed.terms) {
      await db.query(
        `INSERT INTO term_templates (category, title, description, expected_value, response_type, unit, weight, mandatory, loading_percent, sort)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [category, title, description, expected, rt, unit || null, weight, mandatory, loading, s++]
      );
    }
    console.log("[migrate] seed complete");
  }
  await db.query(
    "INSERT INTO settings (key, value) VALUES ('certifications', $1) ON CONFLICT (key) DO NOTHING",
    [JSON.stringify(seed.certifications)]
  );
  await db.query(
    "INSERT INTO settings (key, value) VALUES ('evaluation_defaults', $1) ON CONFLICT (key) DO NOTHING",
    [JSON.stringify(seed.defaultEvaluation)]
  );
  await db.query(
    "INSERT INTO settings (key, value) VALUES ('organization', $1) ON CONFLICT (key) DO NOTHING",
    [JSON.stringify({ name: "My Organization", currency: "INR", rfqPrefix: "RFQ", poPrefix: "PO" })]
  );
  await db.close();
}

main().catch((e) => {
  console.error("[migrate] failed:", e);
  process.exit(1);
});

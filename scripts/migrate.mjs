// Creates / upgrades the database schema, moves pre-multi-org data into a default organization
// and makes sure the case-study demo organizations exist.
// Runs automatically before `next dev` and `next build` (so every Vercel deploy migrates).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { seedOrgCatalog, slugify } from "../seed/catalog.mjs";
import { ensureDemoOrganizations } from "../seed/demo.mjs";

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

const ORG_TABLES = ["users", "standards", "equipment_categories", "equipment_types", "spec_templates", "cost_head_templates", "term_templates", "vendors", "rfqs", "purchase_orders", "quality_records", "audit_logs"];

async function migrateLegacy(db) {
  const [{ users }] = await db.query("SELECT COUNT(*)::int AS users FROM users WHERE org_id IS NULL");
  const [{ cats }] = await db.query("SELECT COUNT(*)::int AS cats FROM equipment_categories WHERE org_id IS NULL");
  if (users > 0) {
    const legacy = (await db.query("SELECT value FROM settings WHERE key='organization'"))[0]?.value || {};
    const name = legacy.name || "My Organization";
    let slug = slugify(name);
    if ((await db.query("SELECT 1 FROM organizations WHERE slug=$1", [slug])).length) slug = `${slug}-${Date.now() % 10000}`;
    const [org] = await db.query(
      "INSERT INTO organizations (name, slug, currency, rfq_prefix, po_prefix) VALUES ($1,$2,$3,$4,$5) RETURNING id",
      [name, slug, legacy.currency || "INR", legacy.rfqPrefix || "RFQ", legacy.poPrefix || "PO"]
    );
    for (const t of ORG_TABLES) await db.query(`UPDATE ${t} SET org_id=$1 WHERE org_id IS NULL`, [org.id]);
    // equipment_types / spec_templates created before the upgrade inherit their category's organization
    await db.query("UPDATE equipment_types t SET org_id=c.org_id FROM equipment_categories c WHERE t.category_id=c.id AND t.org_id IS DISTINCT FROM c.org_id");
    await db.query("UPDATE spec_templates t SET org_id=c.org_id FROM equipment_categories c WHERE t.category_id=c.id AND t.org_id IS DISTINCT FROM c.org_id");
    for (const key of ["certifications", "evaluation_defaults"]) {
      const row = (await db.query("SELECT value FROM settings WHERE key=$1", [key]))[0];
      if (row) await db.query("INSERT INTO org_settings (org_id, key, value) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [org.id, key, JSON.stringify(row.value)]);
    }
    if (cats === 0) await seedOrgCatalog(db.query, org.id);
    console.log(`[migrate] moved existing data into organization "${name}" (/${slug})`);
  } else if (cats > 0) {
    // Catalog seeded by an older version but nobody had signed up yet: drop the orphan rows.
    for (const t of [...ORG_TABLES].reverse()) await db.query(`DELETE FROM ${t} WHERE org_id IS NULL`);
    console.log("[migrate] removed orphan pre-organization catalog rows");
  }
}

async function main() {
  const db = await connect();
  if (!db) return;
  const schema = await readFile(path.join(here, "schema.sql"), "utf8");
  await db.exec(schema);
  console.log("[migrate] schema ok");
  await migrateLegacy(db);
  if (process.env.SKIP_DEMO_SEED !== "1") await ensureDemoOrganizations(db.query, { reset: process.env.DEMO_RESEED === "1" });
  await db.close();
}

main().catch((e) => {
  console.error("[migrate] failed:", e);
  process.exit(1);
});

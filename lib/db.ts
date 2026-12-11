// Database access. Production: any Postgres URL (Neon via Vercel Marketplace injects DATABASE_URL).
// Local development without DATABASE_URL: embedded PGlite stored in ./.pglite
import type { Pool as PgPool } from "pg";

export type Row = Record<string, any>;
type Querier = (text: string, params?: unknown[]) => Promise<Row[]>;
interface DbHandle {
  kind: "pg" | "pglite";
  query: Querier;
  tx: <T>(fn: (q: Querier) => Promise<T>) => Promise<T>;
}

declare global {
  // eslint-disable-next-line no-var
  var __vsDb: Promise<DbHandle> | undefined;
}

function connectionString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

async function create(): Promise<DbHandle> {
  const url = connectionString();
  if (url) {
    const { Pool } = await import("pg");
    const ssl = /localhost|127\.0\.0\.1/.test(url) || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: false };
    const pool: PgPool = new Pool({ connectionString: url, ssl, max: 5, idleTimeoutMillis: 10_000 });
    return {
      kind: "pg",
      query: async (text, params = []) => (await pool.query(text, params as any[])).rows,
      tx: async (fn) => {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const result = await fn(async (t, p = []) => (await client.query(t, p as any[])).rows);
          await client.query("COMMIT");
          return result;
        } catch (e) {
          await client.query("ROLLBACK");
          throw e;
        } finally {
          client.release();
        }
      },
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(process.env.PGLITE_DIR || "./.pglite");
  let chain: Promise<unknown> = Promise.resolve();
  const serial = <T>(fn: () => Promise<T>) => {
    const p = chain.then(fn, fn);
    chain = p.catch(() => undefined);
    return p;
  };
  return {
    kind: "pglite",
    query: (text, params = []) => serial(async () => (await db.query(text, params)).rows as Row[]),
    tx: (fn) =>
      serial(() => db.transaction(async (t: any) => fn(async (q: string, p: unknown[] = []) => (await t.query(q, p)).rows as Row[]))),
  };
}

function handle() {
  if (!globalThis.__vsDb) globalThis.__vsDb = create();
  return globalThis.__vsDb;
}

export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await (await handle()).query(text, params)) as T[];
}

export async function one<T = Row>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}

export async function tx<T>(fn: (q: Querier) => Promise<T>): Promise<T> {
  return (await handle()).tx(fn);
}

export async function getSetting<T = any>(orgId: number, key: string, fallback: T): Promise<T> {
  const row = await one<{ value: T }>("SELECT value FROM org_settings WHERE org_id=$1 AND key=$2", [orgId, key]);
  return row ? row.value : fallback;
}

export type Org = { id: number; name: string; slug: string; currency: string; rfq_prefix: string; po_prefix: string; industry: string | null; location: string | null; is_demo: boolean; demo_key: string | null };

export async function getOrg(orgId: number): Promise<Org> {
  const row = await one<Org>("SELECT * FROM organizations WHERE id=$1", [orgId]);
  if (!row) throw new Error("Organization not found");
  return row;
}

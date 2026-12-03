import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * The demo frontend runs entirely in the browser; the PostgreSQL layer is
 * optional infrastructure for the upcoming API phase. The pool is therefore
 * created lazily on first access so that `npm run build` and the UI work
 * without a DATABASE_URL. Set DATABASE_URL (see .env.example) to enable it.
 */
let cached: { pool: Pool; db: NodePgDatabase } | null = null;

export function getDb(): { pool: Pool; db: NodePgDatabase } {
  if (cached) return cached;
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required for server-side database access");
  }
  const globalForDb = globalThis as typeof globalThis & {
    __arenaNextJsPostgresqlPool?: Pool;
  };
  const pool =
    globalForDb.__arenaNextJsPostgresqlPool ?? new Pool({ connectionString: databaseUrl });
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__arenaNextJsPostgresqlPool = pool;
  }
  cached = { pool, db: drizzle(pool) };
  return cached;
}
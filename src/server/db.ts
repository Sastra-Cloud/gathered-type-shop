import { Pool, type PoolClient } from "pg";
const g = globalThis as unknown as { shopPool?: Pool };
export const pool =
  g.shopPool ??
  new Pool({ connectionString: process.env.DATABASE_URL, max: 12 });
if (process.env.NODE_ENV !== "production") g.shopPool = pool;
export async function transaction<T>(
  fn: (db: PoolClient) => Promise<T>,
): Promise<T> {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const r = await fn(db);
    await db.query("COMMIT");
    return r;
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}

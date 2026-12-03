import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pool, transaction } from "../src/server/db";
await transaction(async (db) => {
  await db.query("SELECT pg_advisory_xact_lock(90871321)");
  await db.query(
    "CREATE SCHEMA IF NOT EXISTS shop; CREATE TABLE IF NOT EXISTS shop.migrations(name text PRIMARY KEY,hash text NOT NULL,applied_at timestamptz NOT NULL DEFAULT now())",
  );
  for (const name of (await readdir("database"))
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    const sql = await readFile(`database/${name}`, "utf8");
    const hash = createHash("sha256").update(sql).digest("hex");
    const old = await db.query(
      "SELECT hash FROM shop.migrations WHERE name=$1",
      [name],
    );
    if (old.rowCount) {
      if (old.rows[0].hash !== hash)
        throw Error(`Applied migration ${name} changed`);
      continue;
    }
    await db.query(sql);
    await db.query("INSERT INTO shop.migrations(name,hash) VALUES($1,$2)", [
      name,
      hash,
    ]);
    console.log(`Applied ${name}`);
  }
});
await pool.end();

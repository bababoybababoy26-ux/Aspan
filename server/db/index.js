import "dotenv/config";
import pg from "pg";
import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
export const demo = process.argv.includes("--demo");
export const secret = demo ? randomUUID() : process.env.JWT_SECRET;
if (!demo && (!process.env.DATABASE_URL || !secret || secret.length < 32))
  throw Error("Configure DATABASE_URL and JWT_SECRET (32+ characters)");
const pool = demo
  ? new (await import("@electric-sql/pglite")).PGlite(
      process.argv.includes("--memory") ? undefined : "./.local",
    )
  : new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      options: "-c timezone=UTC",
    });
export async function query(sql, params = []) {
  return (await pool.query(sql, params)).rows;
}
async function script(name) {
  const sql = readFileSync(new URL(name + ".sql", import.meta.url), "utf8");
  if (demo) await pool.exec(sql);
  else await pool.query(sql);
}
await script("schema");
if (!(await query("SELECT code FROM airports LIMIT 1")).length)
  await script("seed");
const email = demo ? "admin@aspan.test" : process.env.ADMIN_EMAIL;
const password = demo ? "Aspan2026" : process.env.ADMIN_PASSWORD;
if (email && password)
  await query(
    "INSERT INTO users(email,hash,admin) VALUES($1,$2,true) ON CONFLICT DO NOTHING",
    [email.toLowerCase(), await bcrypt.hash(password, 10)],
  );
export async function transaction(fn) {
  if (demo) return pool.transaction(fn);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

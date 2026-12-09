import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));

test("contains a PostgreSQL auth migration for the Better Auth tables", async () => {
  const migrationRoot = join(packageRoot, "drizzle", "auth");
  const entries = await readdir(migrationRoot);
  const sqlFile = entries.find((entry) => entry.endsWith(".sql"));

  assert.ok(sqlFile);
  const sql = await readFile(join(migrationRoot, sqlFile), "utf8");

  for (const table of ["user", "session", "account", "verification"]) {
    assert.match(sql, new RegExp(`CREATE TABLE[^;]*"auth"[.]"${table}"`));
  }
  // drizzle-kit 0.31 emits `CREATE SCHEMA "auth"`; older versions added IF NOT EXISTS.
  assert.match(sql, /CREATE SCHEMA (IF NOT EXISTS )?"auth"/);
});

async function readProductionMigrationSql() {
  const migrationRoot = join(packageRoot, "drizzle", "auth");
  const entries = (await readdir(migrationRoot)).filter((entry) =>
    entry.endsWith(".sql")
  );
  const contents = await Promise.all(
    entries.map((entry) => readFile(join(migrationRoot, entry), "utf8"))
  );
  return contents.join("\n");
}

// TEST-SYNCDB-001
test("contains Better Auth organization tables and the active organization column", async () => {
  const sql = await readProductionMigrationSql();

  for (const table of ["organization", "member", "invitation"]) {
    assert.match(sql, new RegExp(`CREATE TABLE[^;]*"auth"[.]"${table}"`));
  }
  assert.match(
    sql,
    /CREATE TABLE "auth"[.]"session"[^;]*"active_organization_id" text/
  );
});

// TEST-SYNCDB-002
test("contains call-tracking tables with a per-company idempotency key", async () => {
  const sql = await readProductionMigrationSql();

  assert.match(sql, /CREATE SCHEMA (IF NOT EXISTS )?"call_tracking"/);
  for (const table of ["device", "call_record"]) {
    assert.match(
      sql,
      new RegExp(`CREATE TABLE[^;]*"call_tracking"[.]"${table}"`)
    );
  }
  assert.match(
    sql,
    /CREATE UNIQUE INDEX "call_record_company_device_call_unique" ON "call_tracking"[.]"call_record"[^;]*"organization_id","device_id","device_call_id"/
  );
});

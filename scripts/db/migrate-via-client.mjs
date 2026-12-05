#!/usr/bin/env node
/**
 * Applies pending Prisma migrations through @prisma/client instead of the
 * Prisma CLI. The VPS runtime credential works with the client (the app uses
 * it every request) while the CLI rejects it (P1000), so migrations run here.
 *
 * Behaviour: reads each prisma migrations directory SQL file, compares against the
 * _prisma_migrations table, executes missing SQL in order, records each as
 * applied with a checksum. Dollar-quoted bodies ($$ ... $$) are kept intact.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Migrations from this name onward are the current series: they must actually
// execute when they are pending. Only migrations older than this are recorded
// as applied without running, and only on a database whose schema already
// exists but whose history table does not.
const CURRENT_SERIES_START = "20261117";

function splitStatements(sql) {
  const statements = [];
  let current = "";
  let inDollar = null;
  for (let i = 0; i < sql.length; i += 1) {
    const char = sql[i];
    if (inDollar) {
      current += char;
      if (char === "$" && sql.startsWith(inDollar, i)) {
        current += sql.slice(i + 1, i + inDollar.length);
        i += inDollar.length - 1;
        inDollar = null;
      }
      continue;
    }
    if (char === "$") {
      const match = sql.slice(i).match(/^\$[A-Za-z0-9_]*\$/);
      if (match) {
        inDollar = match[0];
        current += match[0];
        i += match[0].length - 1;
        continue;
      }
    }
    if (char === ";") {
      if (current.trim()) statements.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  if (current.trim()) statements.push(current.trim());
  return statements.filter((statement) => !/^\s*--/.test(statement) || statement.includes("\n"));
}

async function main() {
  const dir = "prisma/migrations";
  if (!existsSync(dir)) throw new Error("MIGRATIONS_DIR_NOT_SHIPPED");

  let applied = new Set();
  let tablesExist = false;
  try {
    const rows = await prisma.$queryRawUnsafe(
      "SELECT migration_name FROM \"_prisma_migrations\" WHERE finished_at IS NOT NULL",
    );
    applied = new Set(rows.map((row) => row.migration_name));
  } catch {
    // The history table is absent. If the schema itself exists, this database
    // was built without recorded history: baseline every migration before the
    // current series, then apply only today's additions. Never replay 63
    // CREATE TABLE statements onto live tables.
    try {
      // regclass cannot be deserialized by the Prisma client; cast to text or
      // this probe throws and every existing database is treated as empty.
      const probe = await prisma.$queryRawUnsafe("SELECT to_regclass('\"Tenant\"')::text AS t");
      tablesExist = Boolean(probe?.[0]?.t);
    } catch {
      tablesExist = false;
    }
    console.log(tablesExist
      ? "MIGRATION_APPLIER: no history table but schema exists -> baselining pre-2026-11-17 migrations."
      : "MIGRATION_APPLIER: empty database; applying the full history.");
    await prisma.$executeRawUnsafe(
      'CREATE TABLE IF NOT EXISTS "_prisma_migrations" ("id" VARCHAR(36) PRIMARY KEY, "checksum" VARCHAR(64) NOT NULL, "migration_name" VARCHAR(255) NOT NULL, "started_at" TIMESTAMP(3), "finished_at" TIMESTAMP(3), "logs" TEXT, "rolled_back_at" TIMESTAMP(3), "applied_steps_count" INTEGER NOT NULL DEFAULT 0)',
    );
  }

  const pending = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .filter((name) => !applied.has(name));

  if (tablesExist) {
    const baseline = pending.filter((name) => name < CURRENT_SERIES_START);
    for (const name of baseline) {
      const file = `${dir}/${name}/migration.sql`;
      if (!existsSync(file)) continue;
      const checksum = createHash("sha256").update(readFileSync(file, "utf8")).digest("hex");
      await prisma.$executeRawUnsafe(
        'INSERT INTO "_prisma_migrations" ("id","checksum","migration_name","started_at","finished_at","applied_steps_count") VALUES ($1,$2,$3,now(),now(),1) ON CONFLICT DO NOTHING',
        createHash("sha256").update(`${name}-id`).digest("hex").slice(0, 32),
        checksum,
        name,
      );
    }
    console.log(`MIGRATION_APPLIER: baselined ${baseline.length} historical migrations; only today's series will be applied.`);
  }
  const remaining = tablesExist ? pending.filter((name) => name >= CURRENT_SERIES_START) : pending;
  console.log(`MIGRATION_APPLIER: ${remaining.length} to apply.`);
  for (const name of remaining) {
    const file = `${dir}/${name}/migration.sql`;
    if (!existsSync(file)) continue;
    const sql = readFileSync(file, "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    console.log(`MIGRATION_APPLIER: applying ${name}`);
    for (const statement of splitStatements(sql)) {
      await prisma.$executeRawUnsafe(statement);
    }
    await prisma.$executeRawUnsafe(
      'INSERT INTO "_prisma_migrations" ("id","checksum","migration_name","started_at","finished_at","applied_steps_count") VALUES ($1,$2,$3,now(),now(),1) ON CONFLICT DO NOTHING',
      createHash("sha256").update(`${name}-id`).digest("hex").slice(0, 32),
      checksum,
      name,
    );
  }
  const total = await prisma.$queryRawUnsafe('SELECT count(*)::int AS n FROM "_prisma_migrations" WHERE finished_at IS NOT NULL');
  console.log(`MIGRATION_APPLIER: done. Recorded migrations: ${total[0]?.n ?? "?"}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error("MIGRATION_APPLIER_FAILED", error instanceof Error ? error.message : error);
    await prisma.$disconnect();
    process.exit(1);
  });

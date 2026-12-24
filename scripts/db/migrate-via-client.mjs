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
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import {
  CURRENT_SERIES_START,
  normalizeSqlForPostgres,
  shouldSkipStatement,
  splitPending,
} from "./migration-series.mjs";
import { splitStatements } from "./statement-splitter.mjs";

const prisma = new PrismaClient();

/**
 * PostgreSQL requires CASCADE to drop a table referenced by foreign keys,
 * whereas SQLite's PRAGMA foreign_keys=OFF allowed the legacy "redefine table"
 * migrations to drop the old table and rename the new one. Before dropping,
 * capture every inbound FK on the old table so it can be restored after the
 * rename; this preserves the schema contract of the historical migrations.
 */
async function dropTablePreservingInboundForeignKeys(statement) {
  const match = statement.match(/^DROP TABLE\s+"([^"]+)"\s*$/i);
  if (!match) return null;
  const table = match[1];
  const inbound = await prisma.$queryRawUnsafe(
    `SELECT conname, conrelid::regclass::text AS table_name, pg_get_constraintdef(oid) AS definition
       FROM pg_constraint
      WHERE contype = 'f' AND confrelid = to_regclass($1)`,
    `"${table}"`,
  );
  await prisma.$executeRawUnsafe(`DROP TABLE "${table}" CASCADE`);
  return inbound;
}

async function renameRebuiltPrimaryKey(statement) {
  const match = statement.match(/^ALTER TABLE\s+"new_([^"]+)"\s+RENAME TO\s+"([^"]+)"/i);
  if (!match) return;
  const table = match[2];
  const legacyName = `new_${match[1]}_pkey`;
  await prisma.$executeRawUnsafe(
    `DO $$ BEGIN
       IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${legacyName}')
          AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${table}_pkey') THEN
         ALTER TABLE "${table}" RENAME CONSTRAINT "${legacyName}" TO "${table}_pkey";
       END IF;
     END $$`,
  );
}

async function restoreInboundForeignKeys(restores) {
  for (const fk of restores) {
    const existing = await prisma.$queryRawUnsafe(
      "SELECT 1 FROM pg_constraint WHERE conname = $1",
      fk.conname,
    );
    if (existing.length) continue;
    await prisma.$executeRawUnsafe(
      `ALTER TABLE ${fk.table_name} ADD CONSTRAINT "${fk.conname}" ${fk.definition}`,
    );
  }
}

async function main() {
  const dir = "prisma/migrations";
  if (!existsSync(dir)) throw new Error("MIGRATIONS_DIR_NOT_SHIPPED");

  let applied = new Set();
  let tablesExist = false;
  let historyExists = true;
  try {
    const rows = await prisma.$queryRawUnsafe(
      "SELECT migration_name FROM \"_prisma_migrations\" WHERE finished_at IS NOT NULL",
    );
    applied = new Set(rows.map((row) => row.migration_name));
  } catch {
    historyExists = false;
  }
  if (!historyExists) {
    // The history table is absent. Probe the schema:
    //  - schema exists (built by db push): baseline pre-series migrations and
    //    apply only today's series, never replaying historical CREATE TABLEs;
    //  - no schema at all: clean PostgreSQL baseline from the current Prisma
    //    schema (the historical SQLite-era chain is not linearly replayable).
    try {
      // regclass cannot be deserialized by the Prisma client; cast to text or
      // this probe throws and every existing database is treated as empty.
      const probe = await prisma.$queryRawUnsafe("SELECT to_regclass('\"Tenant\"')::text AS t");
      tablesExist = Boolean(probe?.[0]?.t);
    } catch {
      tablesExist = false;
    }
    if (!tablesExist) {
      console.log("MIGRATION_APPLIER: empty database; running clean PostgreSQL baseline.");
      await prisma.$disconnect();
      execFileSync(process.execPath, ["scripts/db/baseline-clean-postgres.mjs"], {
        env: process.env,
        stdio: "inherit",
      });
      return;
    }
    console.log("MIGRATION_APPLIER: no history table but schema exists -> baselining pre-2026-11-17 migrations.");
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
    const { baseline } = splitPending(pending, true);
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
  const { remaining } = splitPending(pending, tablesExist);
  console.log(`MIGRATION_APPLIER: ${remaining.length} to apply.`);
  for (const name of remaining) {
    const file = `${dir}/${name}/migration.sql`;
    if (!existsSync(file)) continue;
    const rawSql = readFileSync(file, "utf8");
    const sql = normalizeSqlForPostgres(rawSql);
    // Checksum is always the original file bytes so the recorded history stays
    // consistent with `prisma migrate deploy` and existing installations.
    const checksum = createHash("sha256").update(rawSql).digest("hex");
    console.log(`MIGRATION_APPLIER: applying ${name}`);
    const inboundForeignKeys = [];
    for (const statement of splitStatements(sql)) {
      if (shouldSkipStatement(statement)) continue;
      const captured = await dropTablePreservingInboundForeignKeys(statement);
      if (captured) {
        inboundForeignKeys.push(...captured);
        continue;
      }
      await prisma.$executeRawUnsafe(statement);
      await renameRebuiltPrimaryKey(statement);
    }
    await restoreInboundForeignKeys(inboundForeignKeys);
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

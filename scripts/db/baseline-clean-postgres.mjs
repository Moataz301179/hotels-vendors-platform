#!/usr/bin/env node
/**
 * Create a clean PostgreSQL database at the current Prisma schema, install the
 * PostgreSQL-only controls that Prisma's schema language cannot express, and
 * record the full historical migration list in `_prisma_migrations` with the
 * original file checksums.
 *
 * Why a baseline instead of replaying every migration file:
 *  - the early migrations are SQLite-era SQL (`DATETIME`, `PRAGMA ...`),
 *  - `20260502000000_add_tenant_rbac_schema` re-creates tables already created
 *    by `20260501082822_init`, so the historical chain is not linearly
 *    replayable on PostgreSQL.
 * Existing installations already have their own `_prisma_migrations` history
 * and use the incremental applier (`migrate-via-client.mjs`) or
 * `prisma migrate deploy` for new migrations; this script refuses to touch a
 * database that already has a schema or migration history.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { assertIntegrationTarget } from "../neon-recovery-acceptance.mjs";
import { splitStatements, stripLeadingComments } from "./statement-splitter.mjs";

const prisma = new PrismaClient();

const sha256 = (text) => createHash("sha256").update(text).digest("hex");

async function executeScript(sql) {
  for (const statement of splitStatements(sql)) {
    if (!stripLeadingComments(statement)) continue;
    await prisma.$executeRawUnsafe(statement);
  }
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  // Local disposable PostgreSQL is always allowed; remote targets require the
  // dedicated isolated recovery URL + confirmation (same guard as integration
  // tests) and production-looking URLs are rejected.
  assertIntegrationTarget(url);

  const history = await prisma.$queryRawUnsafe(
    `SELECT to_regclass('public."_prisma_migrations"')::text AS t`,
  );
  const tenant = await prisma.$queryRawUnsafe(
    `SELECT to_regclass('public."Tenant"')::text AS t`,
  );
  if (history[0]?.t || tenant[0]?.t) {
    throw new Error(
      "REFUSING_TO_BASELINE_NON_EMPTY_DATABASE: use migrate-via-client.mjs or `prisma migrate deploy` for existing installations",
    );
  }

  const schemaSql = execFileSync(
    "npx",
    ["prisma", "migrate", "diff", "--from-empty", "--to-schema-datamodel", "prisma/schema.prisma", "--script"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );
  console.log("POSTGRES_BASELINE: applying current Prisma schema SQL");
  await executeScript(schemaSql);

  const controlsSql = readFileSync("prisma/postgres-controls.sql", "utf8");
  console.log("POSTGRES_BASELINE: applying PostgreSQL-only controls");
  await executeScript(controlsSql);

  await prisma.$executeRawUnsafe(
    'CREATE TABLE IF NOT EXISTS "_prisma_migrations" ("id" VARCHAR(36) PRIMARY KEY, "checksum" VARCHAR(64) NOT NULL, "migration_name" VARCHAR(255) NOT NULL, "started_at" TIMESTAMP(3), "finished_at" TIMESTAMP(3), "logs" TEXT, "rolled_back_at" TIMESTAMP(3), "applied_steps_count" INTEGER NOT NULL DEFAULT 0)',
  );

  const dir = "prisma/migrations";
  const names = existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
    : [];
  let recorded = 0;
  for (const name of names) {
    const file = `${dir}/${name}/migration.sql`;
    if (!existsSync(file)) continue;
    const raw = readFileSync(file, "utf8");
    const checksum = sha256(raw);
    const id = sha256(`${name}-id`).slice(0, 32);
    await prisma.$executeRawUnsafe(
      'INSERT INTO "_prisma_migrations" ("id","checksum","migration_name","started_at","finished_at","applied_steps_count") VALUES ($1,$2,$3,now(),now(),1) ON CONFLICT ("id") DO NOTHING',
      id,
      checksum,
      name,
    );
    recorded += 1;
  }
  console.log(`POSTGRES_BASELINE: complete. Recorded ${recorded} historical migrations.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error("POSTGRES_BASELINE_FAILED", error instanceof Error ? error.message : error);
    await prisma.$disconnect();
    process.exit(1);
  });

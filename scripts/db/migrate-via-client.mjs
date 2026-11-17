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
  try {
    const rows = await prisma.$queryRawUnsafe(
      "SELECT migration_name FROM \"_prisma_migrations\" WHERE finished_at IS NOT NULL",
    );
    applied = new Set(rows.map((row) => row.migration_name));
  } catch {
    console.log("MIGRATION_APPLIER: _prisma_migrations missing; treating every migration as pending.");
  }

  const pending = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .filter((name) => !applied.has(name));

  console.log(`MIGRATION_APPLIER: ${pending.length} pending of ${readdirSync(dir).filter((n) => !n.includes(".")).length} migrations.`);
  for (const name of pending) {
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

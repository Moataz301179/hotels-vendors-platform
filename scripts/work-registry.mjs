#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const registryPath = path.join(repoRoot, "docs", "work-registry.md");

const HEADER = [
  "Branch",
  "Owner",
  "Task",
  "Machine",
  "Worktree path",
  "Status",
  "Base SHA",
  "Last merge from main",
  "Deploy target",
];

const FLAGS = new Map([
  ["branch", "Branch"],
  ["owner", "Owner"],
  ["task", "Task"],
  ["machine", "Machine"],
  ["worktree", "Worktree path"],
  ["status", "Status"],
  ["base-sha", "Base SHA"],
  ["last-merge", "Last merge from main"],
  ["deploy-target", "Deploy target"],
]);

function parseArgs(argv) {
  const values = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const eq = arg.indexOf("=");
    if (eq !== -1) {
      values[arg.slice(2, eq)] = arg.slice(eq + 1);
      continue;
    }
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      values[key] = "";
    } else {
      values[key] = next;
      i += 1;
    }
  }
  return values;
}

function escapeCell(value) {
  return String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function formatRow(cells) {
  return `| ${cells.map(escapeCell).join(" | ")} |`;
}

async function readRegistry() {
  try {
    return await readFile(registryPath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return [
        "# Work registry",
        "",
        formatRow(HEADER),
        formatRow(HEADER.map(() => "---")),
        "",
      ].join("\n");
    }
    throw error;
  }
}

function parseRows(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().startsWith("|"))
    .filter((line) => !/^\|\s*-{2,}/.test(line.trim()));
}

function list(text) {
  const rows = parseRows(text);
  if (rows.length === 0) {
    console.log("Work registry is empty.");
    return;
  }
  const widths = [];
  const cells = rows.map((row) =>
    row
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim()),
  );
  for (const row of cells) {
    row.forEach((cell, index) => {
      widths[index] = Math.max(widths[index] ?? 0, cell.length);
    });
  }
  for (const row of cells) {
    console.log(
      row
        .map((cell, index) => cell.padEnd(widths[index] ?? cell.length))
        .join(" | ")
        .trimEnd(),
    );
  }
}

async function add(values) {
  const unknown = Object.keys(values).filter((key) => !FLAGS.has(key));
  if (unknown.length > 0) {
    throw new Error(`Unknown flag(s): ${unknown.map((key) => `--${key}`).join(", ")}`);
  }
  if (!values.branch) throw new Error("--branch is required");
  if (!values.task) throw new Error("--task is required");

  const row = HEADER.map((heading) => {
    for (const [flag, label] of FLAGS) {
      if (label === heading) return values[flag] ?? "";
    }
    return "";
  });
  const text = await readRegistry();
  const lines = text.split(/\r?\n/);
  let lastTableLine = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].trim().startsWith("|")) lastTableLine = i;
  }
  if (lastTableLine === -1) {
    lines.push("", formatRow(HEADER), formatRow(HEADER.map(() => "---")));
    lastTableLine = lines.length - 1;
  }
  lines.splice(lastTableLine + 1, 0, formatRow(row));
  await writeFile(registryPath, lines.join("\n"), "utf8");
  console.log(`Added registry row for ${values.branch} (${values.task}).`);
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (command === "list") {
    list(await readRegistry());
    return;
  }
  if (command === "add") {
    await add(parseArgs(rest));
    return;
  }
  console.error("Usage: node scripts/work-registry.mjs <add|list> [flags]");
  console.error("  add --branch <name> --owner <name> --task <id> ...");
  process.exitCode = 2;
}

main().catch((error) => {
  console.error(`work-registry: ${error.message}`);
  process.exitCode = 1;
});

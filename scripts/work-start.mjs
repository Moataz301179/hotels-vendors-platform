#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const DEFAULT_MAX_COMMITS_BEHIND = 30;
const DEFAULT_MAX_DAYS_BEHIND = 1;

function usage() {
  console.error(
    "Usage: node scripts/work-start.mjs --branch <name> --task <id> [--max-days <n>] [--max-commits <n>]",
  );
  console.error("Read-only: inspects git state and prints the base sha for the registry.");
}

function parseArgs(argv) {
  const values = {};
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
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
  if (!values.branch && positional[0]) values.branch = positional[0];
  if (!values.task && positional[1]) values.task = positional[1];
  return values;
}

function git(args, options = {}) {
  const result = spawnSync("git", args, {
    cwd: process.cwd(),
    encoding: "utf8",
    ...options,
  });
  if (result.error) throw result.error;
  return result;
}

function gitText(args) {
  const result = git(args);
  if (result.status !== 0) {
    throw new Error(
      `git ${args.join(" ")} failed: ${(result.stderr || result.stdout).trim()}`,
    );
  }
  return result.stdout.trim();
}

function fail(message) {
  console.error(`work-start: ${message}`);
  process.exitCode = 1;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.branch || !args.task) {
    usage();
    process.exitCode = 2;
    return;
  }

  const maxDays = Number(args["max-days"] ?? DEFAULT_MAX_DAYS_BEHIND);
  const maxCommits = Number(args["max-commits"] ?? DEFAULT_MAX_COMMITS_BEHIND);
  if (!Number.isFinite(maxDays) || maxDays < 0) {
    fail("--max-days must be a non-negative number");
    return;
  }
  if (!Number.isInteger(maxCommits) || maxCommits < 0) {
    fail("--max-commits must be a non-negative integer");
    return;
  }

  const currentBranch = gitText(["rev-parse", "--abbrev-ref", "HEAD"]);
  if (currentBranch !== args.branch) {
    fail(
      `requested branch "${args.branch}" but the current branch is "${currentBranch}"`,
    );
    return;
  }

  const originMain = git(["rev-parse", "--verify", "--quiet", "origin/main"]);
  if (originMain.status !== 0) {
    fail("origin/main is not available; fetch it before starting work");
    return;
  }

  const isDescendant = git(["merge-base", "--is-ancestor", "origin/main", "HEAD"]);
  if (isDescendant.status !== 0) {
    fail(`${args.branch} is not a descendant of origin/main`);
    return;
  }

  const behindCount = Number(
    gitText(["rev-list", "--count", "HEAD..origin/main"]),
  );
  const baseSha = gitText(["merge-base", "HEAD", "origin/main"]);

  let behindDays = 0;
  let newestMissing = "";
  if (behindCount > 0) {
    const line = gitText([
      "log",
      "-1",
      "--format=%ct %H",
      "HEAD..origin/main",
    ]);
    const [timestamp, sha] = line.split(" ");
    newestMissing = sha ?? "";
    behindDays = (Date.now() / 1000 - Number(timestamp)) / 86400;
  }

  console.log(`Task:            ${args.task}`);
  console.log(`Branch:          ${currentBranch}`);
  console.log(`Descendant:      yes (origin/main is an ancestor)`);
  console.log(`Commits behind:  ${behindCount}`);
  console.log(`Days behind:     ${behindDays.toFixed(2)}`);
  console.log(`Newest missing:  ${newestMissing || "none"}`);
  console.log(`Base SHA:        ${baseSha}`);
  console.log("");
  console.log("Record this base sha in docs/work-registry.md.");

  const tooOld = behindDays > maxDays;
  const tooMany = behindCount > maxCommits;
  if (tooOld || tooMany) {
    const reasons = [];
    if (tooOld) reasons.push(`${behindDays.toFixed(2)} days > ${maxDays}`);
    if (tooMany) reasons.push(`${behindCount} commits > ${maxCommits}`);
    fail(
      `branch is too far behind origin/main (${reasons.join(", ")}); merge main before starting`,
    );
  }
}

try {
  main();
} catch (error) {
  console.error(`work-start: ${error.message}`);
  process.exitCode = 1;
}

#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";

function usage() {
  console.error("Usage: node scripts/unbacked-up-report.mjs [repo-path]");
  console.error("Defaults to the current directory. Read-only: uses git inspection only.");
}

function runGit(repo, args) {
  return spawnSync("git", ["--no-optional-locks", "-C", repo, ...args], {
    encoding: "utf8",
    env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
  });
}

function gitText(repo, args) {
  const result = runGit(repo, args);
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `git ${args.join(" ")} failed in ${repo}: ${(result.stderr || result.stdout).trim()}`,
    );
  }
  return result.stdout.trim();
}

function escapeCell(value) {
  return String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function printTable(headings, rows) {
  if (rows.length === 0) {
    console.log("(none)");
    return;
  }
  const widths = headings.map((heading, index) =>
    Math.max(
      heading.length,
      ...rows.map((row) => String(row[index] ?? "").length),
    ),
  );
  const format = (row) =>
    row
      .map((cell, index) => String(cell ?? "").padEnd(widths[index]))
      .join(" | ")
      .trimEnd();
  console.log(format(headings));
  console.log(widths.map((width) => "-".repeat(width)).join("-+-"));
  for (const row of rows) console.log(format(row));
}

function localBranchesNotOnOrigin(repo) {
  const raw = gitText(repo, [
    "for-each-ref",
    "--format=%(refname:short)",
    "refs/heads",
  ]);
  const branches = raw ? raw.split(/\r?\n/).filter(Boolean) : [];
  const rows = [];
  for (const branch of branches) {
    const result = runGit(repo, [
      "rev-list",
      "--count",
      branch,
      "--not",
      "--remotes=origin",
    ]);
    if (result.status !== 0) continue;
    const count = Number(result.stdout.trim());
    if (count > 0) rows.push([branch, `${count} commit(s) not on origin`]);
  }
  return rows;
}

function parseWorktrees(repo) {
  const raw = gitText(repo, ["worktree", "list", "--porcelain"]);
  const records = [];
  let record = {};
  for (const line of raw.split(/\r?\n/)) {
    if (line === "") {
      if (record.path) records.push(record);
      record = {};
      continue;
    }
    const space = line.indexOf(" ");
    const key = space === -1 ? line : line.slice(0, space);
    const value = space === -1 ? "" : line.slice(space + 1);
    if (key === "worktree") record.path = value;
    else if (key === "HEAD") record.head = value.slice(0, 7);
    else if (key === "branch") record.branch = value.replace("refs/heads/", "");
    else if (key === "detached") record.detached = true;
  }
  if (record.path) records.push(record);
  return records;
}

function worktreesWithChanges(repo) {
  const rows = [];
  for (const worktree of parseWorktrees(repo)) {
    const result = runGit(worktree.path, ["status", "--porcelain"]);
    if (result.error || result.status !== 0) {
      rows.push([
        worktree.path,
        worktree.branch ?? "(detached)",
        "unavailable",
        (result.stderr || result.error?.message || "status failed").trim(),
      ]);
      continue;
    }
    const changed = result.stdout.split(/\r?\n/).filter(Boolean);
    if (changed.length > 0) {
      rows.push([
        worktree.path,
        worktree.branch ?? "(detached)",
        `${changed.length} uncommitted path(s)`,
        changed.slice(0, 3).join(", ") + (changed.length > 3 ? ", ..." : ""),
      ]);
    }
  }
  return rows;
}

function stashes(repo) {
  const raw = gitText(repo, ["stash", "list", "--format=%gd|%H|%gs"]);
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [ref, sha, subject] = line.split("|");
      return [ref, `${String(sha ?? "").slice(0, 7)} ${subject ?? ""}`.trim()];
    });
}

function main() {
  const repoArg = process.argv[2];
  if (repoArg === "--help" || repoArg === "-h") {
    usage();
    return;
  }
  const repo = path.resolve(repoArg ?? process.cwd());

  const inside = runGit(repo, ["rev-parse", "--is-inside-work-tree"]);
  if (inside.status !== 0 || inside.stdout.trim() !== "true") {
    console.error(`unbacked-up-report: ${repo} is not a git work tree`);
    process.exitCode = 2;
    return;
  }

  const branchRows = localBranchesNotOnOrigin(repo);
  const worktreeRows = worktreesWithChanges(repo);
  const stashRows = stashes(repo);

  console.log(`Repository: ${repo}`);
  console.log("");

  console.log("Local branches with commits not on origin:");
  printTable(["Branch", "Detail"], branchRows);
  console.log("");

  console.log("Worktrees with uncommitted paths:");
  printTable(
    ["Worktree path", "Branch", "Detail", "Sample paths"],
    worktreeRows,
  );
  console.log("");

  console.log("Stashes:");
  printTable(["Ref", "Commit / subject"], stashRows);
  console.log("");

  const total = branchRows.length + worktreeRows.length + stashRows.length;
  if (total > 0) {
    console.error(
      `unbacked-up-report: FAIL - ${total} unbacked-up item(s) found ` +
        `(${branchRows.length} branch(es), ${worktreeRows.length} worktree(s), ${stashRows.length} stash(es))`,
    );
    process.exitCode = 1;
    return;
  }

  console.log("unbacked-up-report: PASS - no unbacked-up work found");
}

try {
  main();
} catch (error) {
  console.error(`unbacked-up-report: ${error.message}`);
  process.exitCode = 1;
}

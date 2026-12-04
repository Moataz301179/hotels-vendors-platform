#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";

const DEFAULT_FORBIDDEN = ["app", "components", "lib", "prisma", "mobile"];

function usage() {
  console.error(
    "Usage: node scripts/verify-deliverable.mjs --branch <name> --report <path> [--forbidden a,b]",
  );
  console.error(
    "Checks commits ahead of the branch base, a non-empty report, and untouched forbidden paths.",
  );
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
  if (!values.report && positional[1]) values.report = positional[1];
  return values;
}

function git(args) {
  return spawnSync("git", args, { cwd: process.cwd(), encoding: "utf8" });
}

function gitText(args) {
  const result = git(args);
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `git ${args.join(" ")} failed: ${(result.stderr || result.stdout).trim()}`,
    );
  }
  return result.stdout.trim();
}

function normalizePath(value) {
  return value.replace(/\\/g, "/").replace(/^\.\//, "");
}

function touchesForbidden(changedPath, forbidden) {
  const candidate = normalizePath(changedPath);
  return forbidden.some((entry) => {
    const prefix = normalizePath(entry).replace(/\/+$/, "");
    return candidate === prefix || candidate.startsWith(`${prefix}/`);
  });
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.branch || !args.report) {
    usage();
    process.exitCode = 2;
    return;
  }

  const forbidden = args.forbidden
    ? args.forbidden.split(",").map((entry) => entry.trim()).filter(Boolean)
    : DEFAULT_FORBIDDEN;

  const checks = [];
  const record = (name, ok, detail) => {
    checks.push({ name, ok });
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${detail}`);
  };

  try {
    if (git(["rev-parse", "--verify", "--quiet", "origin/main"]).status !== 0) {
      record("origin/main", false, "origin/main is not available; fetch it first");
    } else {
      const branch = git(["rev-parse", "--verify", "--quiet", `${args.branch}^{commit}`]);
      if (branch.status !== 0) {
        record("branch exists", false, `${args.branch} is not a commit in this repository`);
      } else {
        const branchSha = branch.stdout.trim();
        const base = gitText(["merge-base", "origin/main", branchSha]);
        const ahead = Number(
          gitText(["rev-list", "--count", `${base}..${branchSha}`]),
        );

        record(
          "commits ahead of base",
          ahead > 0,
          ahead > 0
            ? `${ahead} commit(s) ahead of base ${base.slice(0, 7)}`
            : `no commits ahead of base ${base.slice(0, 7)}`,
        );

        const changedRaw = gitText([
          "diff",
          "--name-only",
          `${base}..${branchSha}`,
        ]);
        const changed = changedRaw ? changedRaw.split(/\r?\n/).filter(Boolean) : [];
        const touched = changed.filter((file) => touchesForbidden(file, forbidden));
        record(
          "forbidden paths untouched",
          touched.length === 0,
          touched.length === 0
            ? `no changes under ${forbidden.join(", ")}`
            : `touched forbidden path(s): ${touched.slice(0, 10).join(", ")}${
                touched.length > 10 ? ` (+${touched.length - 10} more)` : ""
              }`,
        );

        const reportPath = normalizePath(args.report);
        const blob = git(["cat-file", "-s", `${branchSha}:${reportPath}`]);
        if (blob.status === 0 && Number(blob.stdout.trim()) > 0) {
          record(
            "report file",
            true,
            `${reportPath} exists in ${args.branch} (${blob.stdout.trim()} bytes)`,
          );
        } else {
          const current = gitText(["rev-parse", "--abbrev-ref", "HEAD"]);
          const diskPath = path.resolve(reportPath);
          let diskSize = 0;
          try {
            diskSize = statSync(diskPath).size;
          } catch {
            diskSize = 0;
          }
          if (current === args.branch && diskSize > 0) {
            record(
              "report file",
              true,
              `${reportPath} exists on disk (${diskSize} bytes, uncommitted)`,
            );
          } else {
            record(
              "report file",
              false,
              `${reportPath} is missing or empty on ${args.branch}`,
            );
          }
        }
      }
    }
  } catch (error) {
    record("verify deliverable", false, error.message);
  }

  const failed = checks.filter((check) => !check.ok);
  console.log("");
  if (failed.length > 0) {
    console.error(
      `verify-deliverable: FAIL - missing item(s): ${failed.map((check) => check.name).join(", ")}`,
    );
    process.exitCode = 1;
    return;
  }
  console.log("verify-deliverable: PASS - all checks passed");
}

try {
  main();
} catch (error) {
  console.error(`verify-deliverable: ${error.message}`);
  process.exitCode = 1;
}

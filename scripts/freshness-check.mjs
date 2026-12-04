#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const DEFAULT_MAX_COMMITS_BEHIND = 30;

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

function main() {
  const rawThreshold =
    process.env.FRESHNESS_MAX_COMMITS_BEHIND ??
    process.env.MAX_COMMITS_BEHIND ??
    String(DEFAULT_MAX_COMMITS_BEHIND);
  const threshold = Number(rawThreshold);
  if (!Number.isInteger(threshold) || threshold < 0) {
    console.error(
      `freshness-check: invalid commit threshold "${rawThreshold}" (expected a non-negative integer)`,
    );
    process.exitCode = 2;
    return;
  }

  if (git(["rev-parse", "--verify", "--quiet", "origin/main"]).status !== 0) {
    console.error(
      "freshness-check: origin/main is not available; fetch it before running this check",
    );
    process.exitCode = 2;
    return;
  }

  const branch = gitText(["rev-parse", "--abbrev-ref", "HEAD"]);
  const head = gitText(["rev-parse", "--short", "HEAD"]);
  const main = gitText(["rev-parse", "--short", "origin/main"]);
  const behind = Number(gitText(["rev-list", "--count", "HEAD..origin/main"]));
  const ahead = Number(gitText(["rev-list", "--count", "origin/main..HEAD"]));

  console.log(`Branch:   ${branch} (${head})`);
  console.log(`Main:     origin/main (${main})`);
  console.log(`Ahead:    ${ahead} commit(s)`);
  console.log(`Behind:   ${behind} commit(s)`);
  console.log(`Threshold: ${threshold} commit(s) behind`);

  if (behind > threshold) {
    console.error(
      `freshness-check: FAIL - branch is ${behind} commits behind origin/main (threshold ${threshold})`,
    );
    process.exitCode = 1;
    return;
  }

  console.log("freshness-check: PASS");
}

try {
  main();
} catch (error) {
  console.error(`freshness-check: ${error.message}`);
  process.exitCode = 1;
}

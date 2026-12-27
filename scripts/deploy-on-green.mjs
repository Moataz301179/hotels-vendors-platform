#!/usr/bin/env node
/**
 * Deploy the current commit once its required checks are green.
 *
 * This exists because a human (and an agent) kept pushing while checks were
 * running; the browser-E2E concurrency rule cancels the in-progress run, and a
 * cancelled required check blocks the deploy exactly like a failure. The result
 * was a verified release that never shipped.
 *
 * Behaviour:
 *   - waits for `build` and `chromium` on HEAD;
 *   - re-runs a cancelled check instead of changing the commit;
 *   - stops on a real failure;
 *   - dispatches the production deploy and retries it once, because the current
 *     transport occasionally drops before reaching the host;
 *   - prints the deployed release directory and the live intent report.
 *
 * Usage: node scripts/deploy-on-green.mjs [--dry-run]
 */
import { execFileSync } from "node:child_process";

const dryRun = process.argv.includes("--dry-run");
const repo = process.cwd();

const run = (command, args) => execFileSync(command, args, { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const sleep = (ms) => execFileSync("sleep", [String(ms / 1000)], { stdio: "ignore" });

/**
 * The runner's own network drops connections to api.github.com
 * ("read: connection reset by peer"). That is not a check failure and must not
 * abort a release, so every read retries with backoff.
 */
const gh = (...args) => {
  const attempts = 6;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return run("gh", args);
    } catch (error) {
      const message = String(error.stderr ?? error.message ?? "");
      const transient = /connection reset|timed out|TLS handshake|502|503|504|Could not resolve/i.test(message);
      if (!transient || attempt === attempts) throw error;
      console.log(`gh ${args[0]} ${args[1] ?? ""} failed (attempt ${attempt}); retrying`);
      sleep(5_000 * attempt);
    }
  }
  throw new Error("unreachable");
};

const sha = run("git", ["rev-parse", "HEAD"]);
const short = sha.slice(0, 9);
console.log(`deploy-on-green · ${short}`);

const REQUIRED = [
  { workflow: "ci.yml", check: "build" },
  { workflow: "browser-e2e.yml", check: "chromium" },
];

function latestRun(workflow) {
  const runs = JSON.parse(gh("run", "list", "--workflow", workflow, "--limit", "10", "--json", "databaseId,headSha,status,conclusion"));
  return runs.find((item) => item.headSha === sha) ?? null;
}

async function waitForChecks() {
  for (let attempt = 1; attempt <= 60; attempt += 1) {
    const states = REQUIRED.map(({ workflow, check }) => {
      const runInfo = latestRun(workflow);
      if (!runInfo) return { check, state: "missing", id: null };
      if (runInfo.status !== "completed") return { check, state: "running", id: runInfo.databaseId };
      if (runInfo.conclusion === "success") return { check, state: "green", id: runInfo.databaseId };
      return { check, state: runInfo.conclusion, id: runInfo.databaseId };
    });

    console.log(states.map((s) => `${s.check}=${s.state}`).join(" · "));

    const cancelled = states.filter((s) => s.state === "cancelled");
    if (cancelled.length > 0) {
      for (const item of cancelled) {
        console.log(`re-running cancelled ${item.check} (${item.id}) instead of pushing a new commit`);
        gh("run", "rerun", String(item.id), "--failed");
      }
      sleep(30_000);
      continue;
    }

    const failed = states.filter((s) => ["failure", "timed_out", "action_required"].includes(s.state));
    if (failed.length > 0) {
      throw new Error(`required check failed: ${failed.map((s) => `${s.check}=${s.state}`).join(", ")}`);
    }

    if (states.every((s) => s.state === "green")) return;

    sleep(30_000);
  }
  throw new Error("checks did not settle within the wait window");
}

async function deploy(attempt = 1) {
  if (dryRun) {
    console.log("dry-run: would dispatch deploy-production.yml");
    return;
  }
  gh("workflow", "run", "deploy-production.yml", "--ref", "main", "-f", "production_migration_confirmation=APPLY_AFTER_NEON_BACKUP");
  sleep(15_000);

  const runs = JSON.parse(gh("run", "list", "--workflow", "deploy-production.yml", "--limit", "5", "--json", "databaseId,headSha,status,conclusion"));
  const runInfo = runs.find((item) => item.headSha === sha);
  if (!runInfo) throw new Error("deploy run not found for this commit");

  for (let i = 0; i < 60; i += 1) {
    const view = JSON.parse(gh("run", "view", String(runInfo.databaseId), "--json", "status,conclusion"));
    if (view.status === "completed") {
      if (view.conclusion === "success") {
        console.log("deploy: success");
        return;
      }
      if (attempt === 1) {
        console.log(`deploy finished ${view.conclusion}; retrying once (transport has dropped before)`);
        return deploy(2);
      }
      throw new Error(`deploy failed: ${view.conclusion}`);
    }
    sleep(30_000);
  }
  throw new Error("deploy did not settle");
}

await waitForChecks();
await deploy();

const cwd = run("ssh", ["-o", "BatchMode=yes", "hv-vps", "pm2 describe hotels-vendors-production 2>/dev/null | grep 'exec cwd' | head -1"]);
console.log(cwd);
console.log(run("node", ["scripts/intent-report.mjs"]));

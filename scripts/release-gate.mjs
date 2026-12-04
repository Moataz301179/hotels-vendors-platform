#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const PLACEHOLDERS = new Set([
  "",
  "-",
  "?",
  "n/a",
  "na",
  "none",
  "pending",
  "tbd",
  "todo",
]);

function usage() {
  console.error(
    "Usage: node scripts/release-gate.mjs --sha <sha> --note <release-note.md>",
  );
  console.error(
    "Read-only: checks ancestry, a dry merge into origin/main, and release note fields.",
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
  if (!values.sha && positional[0]) values.sha = positional[0];
  if (!values.note && positional[1]) values.note = positional[1];
  return values;
}

function git(args, options = {}) {
  return spawnSync("git", args, {
    cwd: process.cwd(),
    encoding: "utf8",
    ...options,
  });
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

function normalizeKey(raw) {
  return raw
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function parseReleaseNote(text) {
  const fields = [];
  for (const line of text.split(/\r?\n/)) {
    let working = line.trim();
    if (!working) continue;
    working = working.replace(/^[-*+]\s+/, "");
    working = working.replace(/^\|/, "").replace(/\|$/, "");
    const separator = working.search(/[:=|]/);
    if (separator === -1) continue;
    const key = normalizeKey(working.slice(0, separator));
    const value = working
      .slice(separator + 1)
      .replace(/^\s*\|\s*/, "")
      .trim()
      .replace(/^["']|["']$/g, "");
    fields.push({ key, value });
  }
  return fields;
}

function findField(fields, predicate) {
  const found = fields.find(
    (field) =>
      predicate(field.key) && !PLACEHOLDERS.has(field.value.toLowerCase()),
  );
  return found ?? null;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.sha) {
    usage();
    process.exitCode = 2;
    return;
  }

  const checks = [];
  const record = (name, ok, detail) => {
    checks.push({ name, ok, detail });
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${detail}`);
  };

  try {
    if (git(["rev-parse", "--verify", "--quiet", "origin/main"]).status !== 0) {
      record("origin/main", false, "origin/main is not available; fetch it first");
    } else {
      const resolved = git(["rev-parse", "--verify", "--quiet", `${args.sha}^{commit}`]);
      if (resolved.status !== 0) {
        record("sha exists", false, `${args.sha} is not a commit in this repository`);
      } else {
        const sha = resolved.stdout.trim();
        const short = sha.slice(0, 7);
        record("sha exists", true, `${short} (${sha})`);

        const descendant = git(["merge-base", "--is-ancestor", "origin/main", sha]);
        record(
          "descendant of origin/main",
          descendant.status === 0,
          descendant.status === 0
            ? `${short} contains origin/main`
            : `${short} does not descend from origin/main`,
        );

        if (descendant.status === 0) {
          const base = gitText(["merge-base", "origin/main", sha]);
          const merged = git(["merge-tree", base, "origin/main", sha]);
          const output = `${merged.stdout ?? ""}\n${merged.stderr ?? ""}`;
          const conflictMarkers = /(^|\n)(<{7}|={7}|>{7})( |$)/m.test(output);
          const conflict = /(^|\n)CONFLICT\b/m.test(output) || conflictMarkers;
          if (merged.error) {
            record("dry merge into main", false, merged.error.message);
          } else if (merged.status !== 0 && !conflict) {
            record(
              "dry merge into main",
              false,
              `merge-tree failed: ${output.trim().split(/\r?\n/).slice(-3).join(" ")}`,
            );
          } else {
            record(
              "dry merge into main",
              !conflict,
              conflict
                ? "conflicts detected in the dry merge"
                : "zero conflicts in the dry merge",
            );
          }
        }
      }
    }

    if (!args.note) {
      record(
        "release note fields",
        false,
        "no release note supplied; pass --note <path>",
      );
    } else {
      let text;
      try {
        text = readFileSync(args.note, "utf8");
      } catch (error) {
        record("release note fields", false, `cannot read ${args.note}: ${error.message}`);
        text = null;
      }
      if (text !== null) {
        const fields = parseReleaseNote(text);
        const reviewer = findField(
          fields,
          (key) =>
            key.includes("reviewer") &&
            !key.includes("backup") &&
            (key.includes("pass") ||
              key.includes("approv") ||
              key.trim() === "reviewer"),
        );
        const backup = findField(fields, (key) => key.includes("backup"));
        const exactSha = findField(
          fields,
          (key) => key.includes("sha") || key.trim() === "commit",
        );
        const rollback = findField(fields, (key) => key.includes("rollback"));

        const missing = [];
        if (!reviewer) missing.push("reviewer pass");
        if (!backup) missing.push("backup id");
        if (!exactSha) missing.push("exact sha");
        if (!rollback) missing.push("rollback path");

        let shaMatches = true;
        if (exactSha && args.sha) {
          const expected = gitText(["rev-parse", "--verify", `${args.sha}^{commit}`]).toLowerCase();
          const value = exactSha.value.toLowerCase();
          shaMatches = value.includes(expected) || value.includes(expected.slice(0, 7));
        }

        if (missing.length > 0) {
          record(
            "release note fields",
            false,
            `missing or empty: ${missing.join(", ")}`,
          );
        } else if (!shaMatches) {
          record(
            "release note fields",
            false,
            `exact sha field does not match ${args.sha}`,
          );
        } else {
          record(
            "release note fields",
            true,
            `reviewer pass, backup id, exact sha, rollback path present`,
          );
        }
      }
    }
  } catch (error) {
    record("release gate", false, error.message);
  }

  const failed = checks.filter((check) => !check.ok);
  console.log("");
  if (failed.length > 0) {
    console.error(`release-gate: FAIL - ${failed.length} check(s) failed`);
    process.exitCode = 1;
    return;
  }
  console.log("release-gate: PASS - all checks passed");
}

try {
  main();
} catch (error) {
  console.error(`release-gate: ${error.message}`);
  process.exitCode = 1;
}

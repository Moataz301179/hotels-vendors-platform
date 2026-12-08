#!/usr/bin/env node
// Writes the release proof the verifier reads from the live site at /deploy-proof.json.
// Fields: commit, mainSha, ancestryExit, revListCount, builtAt.
// The ancestry test is the same command the deploy gate runs:
//   git merge-base --is-ancestor <mainSha> <commit>
// Exits non-zero when origin/main is not an ancestor, so a caller can refuse the build.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? dflt : args[i + 1];
};

const repo = opt("repo", process.cwd());
const out = resolve(repo, opt("out", "public/deploy-proof.json"));

const git = (...a) => execFileSync("git", ["-C", repo, ...a], { encoding: "utf8" }).trim();

try {
  git("fetch", "origin", "--quiet");
} catch {
  // Offline build: keep whatever origin ref is already present rather than failing here.
}

const commit = opt("commit", git("rev-parse", "HEAD"));
const mainSha = opt("main", git("rev-parse", "origin/main"));

let ancestryExit = 0;
try {
  execFileSync("git", ["-C", repo, "merge-base", "--is-ancestor", mainSha, commit], { stdio: "ignore" });
} catch (error) {
  ancestryExit = typeof error.status === "number" ? error.status : 1;
}

const revListCount = Number(git("rev-list", "--count", `${mainSha}..${commit}`));
const builtAt = opt("built-at", new Date().toISOString());

const proof = { commit, mainSha, ancestryExit, revListCount, builtAt };
writeFileSync(out, JSON.stringify(proof, null, 2) + "\n");

console.log(
  `deploy-proof written: ${out} commit=${commit} mainSha=${mainSha} ancestryExit=${ancestryExit} revListCount=${revListCount}`
);
process.exit(ancestryExit === 0 ? 0 : 1);

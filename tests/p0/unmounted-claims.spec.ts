import { existsSync, readFileSync } from "node:fs";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/* Four components carry claims we cannot support and are not mounted anywhere.
   They are dead code today, so the site is honest; the risk is a future remount
   that quietly puts the claim back on a page. This guard fails the day one of
   them is imported again, and names the file so the copy review happens first.
   The CTA sweep that keeps the footer clean is separate (primary-nav-routes). */
const CLAIM_BEARING = [
  "components/marketing/trust-security-grid.tsx",
  "components/marketing/interactive-sandbox.tsx",
  "components/marketing/audience-router.tsx",
  "components/marketing/legal-disclaimer.tsx",
];

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx|ts|jsx|js)$/.test(entry)) out.push(full);
  }
  return out;
}

const appFiles = existsSync("app") ? walk("app") : [];

describe("claim-bearing components stay unmounted", () => {
  it("still exist, so the guard cannot pass by deletion", () => {
    for (const file of CLAIM_BEARING) {
      expect(existsSync(file), file).toBe(true);
    }
  });

  it("are imported by no app route or layout", () => {
    for (const file of CLAIM_BEARING) {
      const name = file.split("/").pop()!.replace(/\.tsx?$/, "");
      const hits = appFiles.filter((f) => {
        const text = readFileSync(f, "utf8");
        return (
          new RegExp(`["'\`][^"'\`]*/${name}["'\`]`).test(text) ||
          new RegExp(`\\b${name}\\b`).test(text)
        );
      });
      expect(hits, `${name} is imported by ${hits.join(", ")}`).toEqual([]);
    }
  });

  it("keeps the unverified funding-line claim out of the live tree", () => {
    const live = ["app", "components/marketing"]
      .flatMap((dir) => (existsSync(dir) ? walk(dir) : []))
      .filter((f) => !CLAIM_BEARING.includes(f))
      .filter((f) => readFileSync(f, "utf8").includes("Suez Canal Bank"));
    expect(live).toEqual([]);
  });
});

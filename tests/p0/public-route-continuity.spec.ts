import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

// Real route table from app/: route groups "(x)" are stripped; [param] / [[...catchall]] segments are kept.
type Route = { path: string; file: string };
function walk(dir: string, prefix = ""): Route[] {
  const out: Route[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, prefix + (/^\(.*\)$/.test(name) ? "" : `/${name}`)));
    else if (/^page\.(t|j)sx?$/.test(name)) out.push({ path: prefix || "/", file: full });
  }
  return out;
}
const table = walk("app");

function find(path: string): Route | undefined {
  const exact = table.find((r) => r.path === path);
  if (exact) return exact;
  // Catch-all only counts when it sits under a NON-EMPTY prefix of the path (a root catch-all must not match everything).
  return table.find((r) => {
    const i = r.path.search(/\/\[\[?\.\.\./);
    if (i <= 0) return false;
    const base = r.path.slice(0, i);
    return base.length > 1 && (path === base || path.startsWith(`${base}/`));
  });
}

// Source of a page plus the local components it imports (one level), so links rendered by child components count.
function closure(file: string): string {
  const src = readFileSync(file, "utf8");
  const parts = [src];
  for (const m of src.matchAll(/from\s+["'](@\/[^"']+|\.{1,2}\/[^"']+)["']/g)) {
    const spec = m[1];
    const base = spec.startsWith("@/") ? spec.slice(2) : join(dirname(file), spec);
    for (const ext of [".tsx", ".ts", "/index.tsx"]) {
      if (existsSync(base + ext)) {
        parts.push(readFileSync(base + ext, "utf8"));
        break;
      }
    }
  }
  return parts.join("\n");
}

const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");

describe("public role journeys stay reachable", () => {
  it("the mounted header links to routes that exist", () => {
    for (const href of ["/login", "/register", "/auth/continue"]) {
      expect(nav).toContain(`href="${href}"`);
      expect(find(href), `${href} has no page under app/`).toBeDefined();
    }
  });

  it("header Create account -> /register -> hotel and supplier signup hrefs, each a real page", () => {
    const register = find("/register");
    expect(register, "/register page missing").toBeDefined();
    const source = closure(register!.file);
    // Explicit hrefs, not just /register: the register step must actually offer both role paths.
    expect(source, "register step does not link /hotels/signup").toMatch(/["'`]\/hotels\/signup["'`]/);
    expect(source, "register step does not link /register/supplier").toMatch(/["'`]\/register\/supplier["'`]/);
    for (const href of ["/hotels/signup", "/register/supplier", "/hovin"]) {
      expect(find(href), `${href} has no page under app/`).toBeDefined();
    }
  });
});

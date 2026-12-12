import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(join(process.cwd(), "app/(auth)/register/page.tsx"), "utf8");

describe("signed-in workspace continuation", () => {
  it("uses the single-purpose auth shell for choose=1 instead of the public registration shell", () => {
    expect(source).toContain("if (choosing)");
    expect(source).toContain("hv-auth-page");
    expect(source).toContain("Your sign-in is already valid.");
    expect(source).toContain("You do not need to create another account or sign in again.");
  });

  it("keeps the public role chooser separate and reachable at /register", () => {
    expect(source).toContain('href: \'/hotels/signup\'');
    expect(source).toContain('href: \'/suppliers/signup\'');
    expect(source).toContain("<SiteNav />");
  });
});

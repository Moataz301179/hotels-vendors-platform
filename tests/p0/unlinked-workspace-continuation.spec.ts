import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const register = readFileSync(join(root, "app/(auth)/register/page.tsx"), "utf8");
const continuation = readFileSync(join(root, "components/v2/auth-continue-client.tsx"), "utf8");
const dashboard = readFileSync(join(root, "app/(app)/dashboard/page.tsx"), "utf8");

describe("signed-in workspace continuation", () => {
  it("redirects legacy choose=1 links to controlled completion instead of showing a picker", () => {
    expect(register).toContain("if (choosing) redirect('/auth/complete')");
    expect(register).not.toContain("WorkspaceChoice");
  });

  it("keeps role choice before authentication on public registration", () => {
    expect(register).toContain("href: '/hotels/signup'");
    expect(register).toContain("href: '/suppliers/signup'");
    expect(register).toContain("<SiteNav />");
  });

  it("has no fallback route that can reopen the post-auth picker", () => {
    for (const source of [register, continuation, dashboard]) {
      expect(source).not.toContain("/register?choose=1");
    }
    expect(continuation).toContain("'/auth/complete'");
    expect(dashboard).toContain('href="/auth/complete"');
  });
});

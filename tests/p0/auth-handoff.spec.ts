import { loginContinueUrl } from "@/lib/auth/return-path";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decideHandoff } from "@/lib/auth/handoff";

describe("authentication handoff", () => {
  it("sends a signed-in person without a workspace to /auth/complete (hard error, no picker)", () => {
    // Owner rule 2026-12-21: role is bound at signup, not post-auth.
    // An unlinked Clerk session cannot self-provision and never gets a picker.
    expect(decideHandoff({ signedIn: true, actor: null, publicRoleDeclared: false }).href).toBe("/auth/complete");
    expect(decideHandoff({ signedIn: true, actor: null, publicRoleDeclared: true }).href).toBe("/auth/complete");
  });

  it("opens onboarding for a pending organization and the workspace for an active one", () => {
    expect(decideHandoff({ signedIn: true, actor: { status: "PENDING_VERIFICATION" }, publicRoleDeclared: true }).href).toBe("/onboarding");
    expect(decideHandoff({ signedIn: true, actor: { status: "ACTIVE" }, publicRoleDeclared: true, returnTo: "/orders?view=approval" }).href).toBe("/orders?view=approval");
  });

  it("keeps an anonymous session on the sign-in page", () => {
    expect(decideHandoff({ signedIn: false, actor: null, publicRoleDeclared: false }).href).toBe("/login?redirect_url=%2Fauth%2Fcontinue");
  });

  it("never routes a signed-in orphan to a post-auth role picker", () => {
    const sources = [
      readFileSync(join(process.cwd(), "components/v2/auth-continue-client.tsx"), "utf8"),
      readFileSync(join(process.cwd(), "app/(auth)/register/page.tsx"), "utf8"),
      readFileSync(join(process.cwd(), "app/(app)/dashboard/page.tsx"), "utf8"),
    ].join("\n");
    expect(sources).not.toContain("register?choose=1");
    expect(sources).toContain("/auth/complete");
  });

  it("keeps workspace opening read-only, without post-auth provisioning calls", () => {
    const route = readFileSync(join(process.cwd(), "app/api/v2/auth/workspace/route.ts"), "utf8");
    expect(route).toContain("getExistingOnboardingActor");
    expect(route).toContain("ROLE_NOT_BOUND_AT_SIGNUP");
    expect(route).not.toContain("getOnboardingActor(");
    expect(route).not.toContain("updateUserMetadata");
    expect(route).not.toContain("users.create");
  });

  it("does not catch Next.js redirects in the provision-complete page", () => {
    const page = readFileSync(join(process.cwd(), "app/(auth)/auth/complete/page.tsx"), "utf8");
    const tryBlock = page.slice(page.indexOf("try {"), page.indexOf("} catch"));
    expect(tryBlock).not.toContain("redirect(");
  });
});

describe("login destination", () => {
  it("defaults direct login to the dashboard, keeping onboarding ahead of the destination", () => {
    const url = new URL(loginContinueUrl(), "https://example.test");
    expect(url.pathname).toBe("/auth/continue");
    const returnTo = url.searchParams.get("returnTo");
    expect(returnTo).toBe("/dashboard");
    const session = { signedIn: true, publicRoleDeclared: false, returnTo };
    expect(decideHandoff({ ...session, actor: { status: "ACTIVE" } }).href).toBe("/dashboard");
    expect(decideHandoff({ ...session, actor: { status: "PENDING_VERIFICATION" } }).href).toBe("/onboarding");
    expect(decideHandoff({ ...session, actor: null }).href).toBe("/auth/complete");
  });
  it("preserves an explicit local destination and falls back for ambiguous or external inputs", () => {
    expect(loginContinueUrl("/orders?view=approval")).toBe("/auth/continue?returnTo=%2Forders%3Fview%3Dapproval");
    expect(loginContinueUrl("/")).toBe("/auth/continue?returnTo=%2F");
    expect(loginContinueUrl(["/a", "/b"])).toBe(loginContinueUrl());
    expect(loginContinueUrl("https://example.test")).toBe(loginContinueUrl());
  });
});

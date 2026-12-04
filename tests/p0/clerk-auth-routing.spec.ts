import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { safeReturnPath } from "@/lib/auth/return-path";

const root = process.cwd();

describe("Clerk authentication routing", () => {
  it("keeps post-auth navigation on this origin", () => {
    expect(safeReturnPath("/orders?view=approval")).toBe("/orders?view=approval");
    expect(safeReturnPath("https://example.test")).toBe("/dashboard");
    expect(safeReturnPath("//example.test")).toBe("/dashboard");
    expect(safeReturnPath("/\\example.test")).toBe("/dashboard");
  });

  it("uses Clerk redirect OAuth flows and role-safe completion paths", () => {
    const signup = readFileSync(join(root, "components/v2/actor-signup.tsx"), "utf8");
    const loginComponent = readFileSync(join(root, "components/v2/clerk-login.tsx"), "utf8");
    const selectionAction = readFileSync(join(root, "components/marketing/marketplace-selection-action.tsx"), "utf8");
    const marketplaceDirectory = readFileSync(join(root, "components/marketing/marketplace-directory.tsx"), "utf8");
    const completion = readFileSync(join(root, "app/(auth)/auth/continue/page.tsx"), "utf8");
    const handoff = readFileSync(join(root, "app/api/v2/auth/handoff/route.ts"), "utf8");

    expect(signup).toContain("unsafeMetadata={{ platformRole: role }}");
    expect(signup).toContain('forceRedirectUrl="/auth/continue"');
    expect(signup).toContain('oauthFlow="redirect"');
    expect(loginComponent).toContain("forceRedirectUrl={continueUrl}");
    expect(loginComponent).toContain("transferable={false}");
    expect(loginComponent).toContain("withSignUp={false}");
    expect(loginComponent).toContain('oauthFlow="redirect"');
    expect(loginComponent).toContain("router.replace(continueUrl)");
    expect(loginComponent).toContain("path={clerkSignInPath(pathname)}");
    expect(selectionAction).toContain("forceRedirectUrl={continueUrl}");
    expect(selectionAction).not.toContain("forceRedirectUrl={target}");
    expect(marketplaceDirectory).toContain("forceRedirectUrl={continueUrl}");
    expect(marketplaceDirectory).not.toContain("forceRedirectUrl={href}");
    expect(completion).toContain("AuthContinueClient");
    expect(handoff).toContain("getOnboardingActor()");
    expect(handoff).toContain("decideHandoff");
  });
});

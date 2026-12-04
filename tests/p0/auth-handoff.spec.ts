import { describe, expect, it } from "vitest";
import { decideHandoff } from "@/lib/auth/handoff";
import { authContinuePath, clerkCallbackContinuePath, clerkSignInPath } from "@/lib/auth/clerk-routing";

describe("authentication handoff", () => {
  it("mounts Clerk on its actual callback route and preserves the protected destination", () => {
    expect(clerkSignInPath("/sign-in/sso-callback")).toBe("/sign-in");
    expect(clerkSignInPath("/login")).toBe("/login");
    expect(authContinuePath("/workspace/marketplace/basket")).toBe(
      "/auth/continue?returnTo=%2Fworkspace%2Fmarketplace%2Fbasket",
    );
    expect(clerkCallbackContinuePath(
      "http://127.0.0.1:3000/auth/continue?returnTo=%2Fworkspace%2Fmarketplace%2Fbasket",
    )).toBe("/auth/continue?returnTo=%2Fworkspace%2Fmarketplace%2Fbasket");
    expect(clerkCallbackContinuePath("https://example.test/workspace")).toBeNull();
  });

  it("sends a signed-in person without a workspace to organization choice", () => {
    expect(decideHandoff({ signedIn: true, actor: null, publicRoleDeclared: false }).href).toBe("/register?choose=1");
    expect(decideHandoff({ signedIn: true, actor: null, publicRoleDeclared: true }).href).toBe("/register?choose=1&reason=unlinked");
  });

  it("opens onboarding for a pending organization and the workspace for an active one", () => {
    expect(decideHandoff({ signedIn: true, actor: { status: "PENDING_VERIFICATION" }, publicRoleDeclared: true }).href).toBe("/onboarding");
    expect(decideHandoff({ signedIn: true, actor: { status: "ACTIVE" }, publicRoleDeclared: true, returnTo: "/orders?view=approval" }).href).toBe("/orders?view=approval");
  });

  it("keeps an anonymous session on the sign-in page", () => {
    expect(decideHandoff({ signedIn: false, actor: null, publicRoleDeclared: false }).href).toBe("/login?redirect_url=%2Fauth%2Fcontinue");
  });
});

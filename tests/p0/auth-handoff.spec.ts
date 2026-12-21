import { describe, expect, it } from "vitest";
import { decideHandoff } from "@/lib/auth/handoff";

describe("authentication handoff", () => {
  it("sends a signed-in person without a workspace to /auth/complete (hard error, no picker)", () => {
    // Owner rule 2026-12-21: role is bound at signup, not post-auth.
    // An unlinked Clerk session cannot self-provision — it hits a support
    // redirect, not a picker that can create the wrong workspace type.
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
});

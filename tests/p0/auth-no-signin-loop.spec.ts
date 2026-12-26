import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decideHandoff } from "@/lib/auth/handoff";

/* The owner opened the administrator desk from HOVIN on 2026-12-26 and landed
   back on the sign-in page instead of the desk. The cause was a guard that
   treated "Clerk session exists but no workspace resolved" the same as "no
   session at all": it redirected to /login, Clerk signed the same person
   straight back in, the callback returned to the guard, and the browser
   ping-ponged. These contracts keep a signed-in session out of the sign-in
   page no matter how actor resolution fails. */

const v2auth = readFileSync("lib/v2-auth.ts", "utf8");
const complete = readFileSync("app/(auth)/auth/complete/page.tsx", "utf8");

describe("a signed-in session never bounces back to sign-in", () => {
  it("sends an unresolved actor to the completion route, not the login page", () => {
    const start = v2auth.indexOf("export async function requireActorRole");
    expect(start).toBeGreaterThan(-1);
    const guard = v2auth.slice(start, start + 800);
    // The session state decides the destination.
    expect(guard).toContain("const { userId } = await auth();");
    expect(guard).toContain('redirect(userId ? "/auth/complete" : "/login");');
    // The old unconditional bounce must be gone.
    expect(guard).not.toContain('if (!user) redirect("/login");');
  });

  it("keeps the completion route terminal: provision, redirect, or explain", () => {
    // It may only ask for sign-in when Clerk genuinely has no session.
    const signInRedirects = complete.match(/redirect\("\/login[^"]*"\)/g) ?? [];
    expect(signInRedirects).toHaveLength(1);
    // The only sign-in ask is guarded by the missing session itself.
    expect(complete).toContain('if (!userId) redirect("/login?redirect_url=%2Fauth%2Fcomplete");');
    // And it always names a real next state for a signed-in visitor.
    expect(complete).toContain('redirect(actor.status === "PENDING_VERIFICATION" ? "/onboarding" : "/dashboard")');
    expect(complete).toContain("Workspace cannot be provisioned automatically.");
  });

  it("never routes a resolved session to sign-in from the handoff decision", () => {
    const signedIn = decideHandoff({
      signedIn: true,
      actor: { status: "ACTIVE" },
      publicRoleDeclared: false,
      returnTo: "/admin",
    });
    expect(signedIn.href).toBe("/admin");

    const unlinked = decideHandoff({
      signedIn: true,
      actor: null,
      publicRoleDeclared: false,
      returnTo: "/admin",
    });
    expect(unlinked.href).toBe("/auth/complete");
    expect(unlinked.href).not.toContain("/login");

    const pending = decideHandoff({
      signedIn: true,
      actor: { status: "PENDING_VERIFICATION" },
      publicRoleDeclared: true,
      returnTo: "/admin",
    });
    expect(pending.href).toBe("/onboarding");
  });

  it("only a session-less visitor is sent to sign in", () => {
    const anonymous = decideHandoff({
      signedIn: false,
      actor: null,
      publicRoleDeclared: false,
      returnTo: "/admin",
    });
    expect(anonymous.href).toContain("/login");
  });
});

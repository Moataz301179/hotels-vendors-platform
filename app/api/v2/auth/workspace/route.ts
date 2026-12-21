import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getExistingOnboardingActor } from "@/lib/v2-auth";

/**
 * Opens an existing workspace for an already-authenticated public actor.
 *
 * Security boundary (owner directive 2026-12-21): this endpoint never creates
 * an organization, role, permission or user record. The signup role is selected
 * before Clerk authentication on /hotels/signup or /suppliers/signup and is
 * provisioned only by the controlled /auth/complete handoff. A post-auth role
 * switch is therefore impossible here, not merely rejected after the fact.
 */
export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const body = await request.json().catch(() => null) as { role?: unknown } | null;
  const role = body?.role;
  if (role !== "HOTEL" && role !== "SUPPLIER") {
    return NextResponse.json({ error: "WORKSPACE_ROLE_REQUIRED" }, { status: 400 });
  }

  // Resolve an existing bound actor first. Platform/partner roles (notably an
  // ADMIN account that originally started as a hotel) have their own dashboard
  // and must never be dragged through a public HOTEL/SUPPLIER signup path.
  const existingActor = await getExistingOnboardingActor(role).catch(() => null);
  if (existingActor && !["HOTEL", "SUPPLIER"].includes(existingActor.platformRole)) {
    return NextResponse.json({
      href: existingActor.status === "PENDING_VERIFICATION" ? "/onboarding" : "/dashboard",
      platformRole: existingActor.platformRole,
      existingWorkspace: true,
    });
  }

  // Read the signup-bound role without provisioning. currentUser() is already
  // authenticated by Clerk; this comparison protects against opening the other
  // public workspace type with an existing session.
  const clerkUser = await currentUser().catch(() => null);
  const signupRole = String(
    (clerkUser?.unsafeMetadata as Record<string, unknown> | null)?.platformRole || "",
  ).toUpperCase();
  if (!signupRole) {
    return NextResponse.json({
      error: "ROLE_NOT_BOUND_AT_SIGNUP",
      detail: "This session has no role recorded at signup. Start a hotel or vendor signup to bind the workspace type.",
    }, { status: 409 });
  }
  if (signupRole !== role) {
    return NextResponse.json({
      error: "ROLE_MISMATCH",
      detail: `Signup recorded role "${signupRole}" — this session cannot open the ${role} workspace.`,
    }, { status: 403 });
  }

  const actor = existingActor;
  if (!actor) {
    return NextResponse.json({
      error: "WORKSPACE_NOT_PROVISIONED",
      detail: "No matching workspace is provisioned for this identity. Complete the controlled signup handoff or contact support.",
    }, { status: 409 });
  }
  if (actor.platformRole !== role) {
    return NextResponse.json({
      error: "ROLE_MISMATCH",
      detail: `This identity belongs to a ${actor.platformRole} workspace.`,
    }, { status: 403 });
  }

  return NextResponse.json({
    href: actor.status === "PENDING_VERIFICATION" ? "/onboarding" : "/dashboard",
  });
}

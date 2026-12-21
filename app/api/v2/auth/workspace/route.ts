import { NextResponse } from "next/server";
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { getOnboardingActor } from "@/lib/v2-auth";
import { prisma } from "@/lib/prisma";

const publicRoles = ["HOTEL", "SUPPLIER"] as const;

/**
 * Creates the tenant/role/user record for an authenticated public signup.
 *
 * The chosen role is passed explicitly to getOnboardingActor on every read.
 * Clerk's currentUser() is cached for the lifetime of a request; reading the
 * freshly written unsafeMetadata back through it returned the pre-write value
 * and made this endpoint answer 409 for both choices.
 */
export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await request.json().catch(() => null) as { role?: unknown } | null;
  const role = body?.role;
  if (role !== "HOTEL" && role !== "SUPPLIER") return NextResponse.json({ error: "WORKSPACE_ROLE_REQUIRED" }, { status: 400 });

  // Security guard 1: refuse if this Clerk identity already has a workspace.
  // (2026-12-21, owner directive: no post-auth role switch.)
  const existingForEmail = await (async () => {
    const cu = await currentUser().catch(() => null);
    const primary = cu?.emailAddresses.find(a => a.id === cu.primaryEmailAddressId);
    if (!primary) return null;
    return prisma.user.findUnique({
      where: { email: primary.emailAddress.toLowerCase() },
      select: { id: true, platformRole: true },
    }).catch(() => null);
  })();
  if (existingForEmail) {
    return NextResponse.json({
      error: "WORKSPACE_ALREADY_PROVISIONED",
      platformRole: existingForEmail.platformRole,
    }, { status: 409 });
  }

  // Security guard 2: refuse if the Clerk metadata role does not match the
  // requested role. These were set at signup by ActorSignup and cannot be
  // changed post-auth.
  const clerkUserMeta = await currentUser().then(cu =>
    String((cu?.unsafeMetadata as Record<string, unknown> | null)?.platformRole || "").toUpperCase()
  );
  if (clerkUserMeta && clerkUserMeta !== role) {
    return NextResponse.json({
      error: "ROLE_MISMATCH",
      detail: `Signup recorded role "${clerkUserMeta}" — cannot provision as "${role}" post-auth.`,
    }, { status: 403 });
  }

  let existing;
  let created;
  try {
    existing = await getOnboardingActor(role);
    if (existing) {
      return NextResponse.json({ href: existing.status === "PENDING_VERIFICATION" ? "/onboarding" : "/dashboard" });
    }

    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, { unsafeMetadata: { platformRole: role } });
    created = await getOnboardingActor(role);
  } catch {
    return NextResponse.json({ error: "IDENTITY_SERVICE_UNAVAILABLE" }, { status: 503 });
  }

  if (!created || !publicRoles.includes(created.platformRole as typeof publicRoles[number])) {
    // A pre-existing row for this email that cannot be bound is a conflict,
    // not a transient failure. The client shows a specific recovery path.
    const clerkUser = await currentUser().catch(() => null);
    const primary = clerkUser?.emailAddresses.find(address => address.id === clerkUser.primaryEmailAddressId);
    const email = primary?.emailAddress.toLowerCase();
    const conflicting = email
      ? await prisma.user.findUnique({ where: { email }, select: { id: true } }).catch(() => null)
      : null;
    return NextResponse.json({ error: conflicting ? "WORKSPACE_ROLE_CONFLICT" : "WORKSPACE_NOT_CREATED" }, { status: 409 });
  }
  return NextResponse.json({ href: "/onboarding" });
}

import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getExistingOnboardingActor } from "@/lib/v2-auth";
import { recordIdentityConflict } from "@/lib/auth/identity-conflict";

/**
 * Called only after a signed-in session has no public workspace. It records a
 * conflict for authorized review; it never provisions a role or moves records.
 */
export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await request.json().catch(() => null) as { role?: unknown } | null;
  if (body?.role !== "HOTEL" && body?.role !== "SUPPLIER") {
    return NextResponse.json({ error: "PUBLIC_ROLE_REQUIRED" }, { status: 400 });
  }
  const user = await currentUser();
  const primary = user?.emailAddresses.find((email) => email.id === user.primaryEmailAddressId);
  if (!primary?.emailAddress || primary.verification?.status !== "verified") {
    return NextResponse.json({ error: "VERIFIED_EMAIL_REQUIRED" }, { status: 403 });
  }
  const existing = await prisma.user.findUnique({
    where: { email: primary.emailAddress.toLowerCase() },
    select: { id: true, platformRole: true, tenantId: true, clerkUserId: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "NO_EXISTING_IDENTITY_CONFLICT" }, { status: 409 });
  }
  if (existing.clerkUserId && existing.clerkUserId !== userId) {
    return NextResponse.json({ error: "IDENTITY_REVIEW_REQUIRED" }, { status: 409 });
  }
  if (existing.platformRole === body.role) {
    const actor = await getExistingOnboardingActor(body.role).catch(() => null);
    return NextResponse.json({ roleMatches: true, href: actor?.status === "PENDING_VERIFICATION" ? "/onboarding" : "/dashboard" });
  }

  const review = await recordIdentityConflict({
    clerkUserId: userId,
    email: primary.emailAddress,
    requestedRole: body.role,
    existingUserId: existing.id,
    existingRole: existing.platformRole,
    tenantId: existing.tenantId,
    requestedMetadata: { source: "auth/complete" },
  });
  return NextResponse.json({
    error: "IDENTITY_REVIEW_REQUIRED",
    reviewId: review.reviewId,
    replay: review.replay,
    supportEmail: "support@hotelsvendors.com",
    detail: "This identity matches an existing workspace of another type. No role or record was changed. Authorized support must review the conflict.",
  }, { status: 409 });
}

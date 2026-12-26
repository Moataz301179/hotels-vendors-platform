import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

export async function GET() {
  const user = await getActor();
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  return NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, platformRole: user.platformRole, tenantId: user.tenantId },
  });
}

/**
 * Self-service account deletion.
 *
 * Apple requires an app that lets a person create an account to let that same
 * person delete it from inside the app (App Store Review Guideline 5.1.1(v)).
 * Providing a support email is not sufficient. This handler is that path for
 * both the phone and the web.
 *
 * Deletion is a deliberate, confirmed action:
 * - the caller must send { confirm: "DELETE" }, so a stray tap cannot destroy
 *   an account;
 * - personal identifiers are removed in place and the row is soft-deleted, so
 *   commercial records that reference it stay intact and auditable;
 * - the Clerk identity is removed last, which ends the session everywhere;
 * - the deletion is written to the tamper-evident audit log.
 *
 * An administrator account is refused here: the platform must never be left
 * without an operator through a self-service call. An administrator is removed
 * by another administrator.
 */
export async function DELETE(request: Request) {
  const user = await getActor();
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const body = await request.json().catch(() => null) as { confirm?: unknown } | null;
  if (body?.confirm !== "DELETE") {
    return NextResponse.json({ error: "CONFIRMATION_REQUIRED", detail: 'Send { "confirm": "DELETE" } to delete the account.' }, { status: 400 });
  }

  if (user.platformRole === "ADMIN") {
    return NextResponse.json(
      { error: "ADMIN_DELETION_REQUIRES_OPERATOR", detail: "An administrator account is removed by another administrator." },
      { status: 409 },
    );
  }

  const deletedAt = new Date();
  const anonymisedEmail = `deleted-${user.id}@invalid.hotelsvendors`;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        status: "INACTIVE",
        deletedAt,
        email: anonymisedEmail,
        name: "Deleted account",
        phone: null,
        passwordHash: null,
        inviteToken: null,
        marketingConsent: false,
      },
    });
    await appendAuditEntry({
      entityName: "USER",
      entityId: user.id,
      actionType: "DELETE",
      tenantId: user.tenantId,
      actorId: user.id,
      actorRole: user.platformRole,
      changes: { reason: "self-service account deletion", previousRole: user.platformRole },
    }, tx);
  });

  // The identity is removed last: if this fails the account is already
  // unusable, and the audit entry records the deletion regardless.
  if (user.clerkUserId) {
    try {
      const { clerkClient } = await import("@clerk/nextjs/server");
      const client = await clerkClient();
      await client.users.deleteUser(user.clerkUserId);
    } catch {
      // Swallow: the local account is deleted and cannot be used again.
    }
  }

  return NextResponse.json({ deleted: true });
}

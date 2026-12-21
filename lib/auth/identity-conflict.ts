import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

/**
 * Record a sign-in identity that collides with an existing workspace of another
 * type. It never re-roles, deletes, merges or exposes the existing account's
 * records. Support/Admin resolves it only after independent identity review.
 */
export async function recordIdentityConflict(input: {
  clerkUserId: string;
  email: string;
  requestedRole: "HOTEL" | "SUPPLIER";
  existingUserId: string;
  existingRole: string;
  tenantId: string;
  requestedMetadata?: Prisma.InputJsonValue;
}): Promise<{ reviewId: string; replay: boolean }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await prisma.identityConflictReview.findFirst({
    where: {
      clerkUserId: input.clerkUserId,
      email: normalizedEmail,
      requestedRole: input.requestedRole,
      status: "PENDING_REVIEW",
    },
    select: { id: true },
  });
  if (existing) return { reviewId: existing.id, replay: true };

  const created = await prisma.identityConflictReview.create({
    data: {
      tenantId: input.tenantId,
      userId: input.existingUserId,
      clerkUserId: input.clerkUserId,
      email: normalizedEmail,
      requestedRole: input.requestedRole,
      existingRole: input.existingRole,
      requestedMetadata: input.requestedMetadata ?? {},
      status: "PENDING_REVIEW",
      reason: "SIGNUP_ROLE_CONFLICT",
    },
    select: { id: true },
  });
  await appendAuditEntry({
    entityName: "USER",
    entityId: input.existingUserId,
    actionType: "IDENTITY_CONFLICT_REVIEW",
    tenantId: input.tenantId,
    actorId: null,
    actorRole: null,
    changes: {
      reviewId: created.id,
      clerkUserId: input.clerkUserId,
      requestedRole: input.requestedRole,
      existingRole: input.existingRole,
      outcome: "PENDING_REVIEW",
      dataMoved: false,
    },
  });
  return { reviewId: created.id, replay: false };
}

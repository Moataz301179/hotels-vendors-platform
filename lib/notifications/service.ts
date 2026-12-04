import { prisma } from "@/lib/prisma";

export type NotificationEvent = "onboarding.action_required" | "DOCS_PENDING_SIGN_OFF" | "financing.disbursed";

export async function emitNotification(params: {
  tenantId: string;
  userId: string;
  type: NotificationEvent;
  title: string;
  body?: string;
  entityType?: string;
  entityId?: string;
  dedupeKey: string;
}) {
  const existing = await prisma.notification.findFirst({
    where: { tenantId: params.tenantId, userId: params.userId, type: params.type, entityId: params.dedupeKey, readAt: null },
  }).catch(() => null);
  if (existing) return existing;
  return prisma.notification.create({
    data: {
      tenantId: params.tenantId,
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body || null,
      entityType: params.entityType || null,
      entityId: params.dedupeKey, // dedupe key stored in entityId for deterministic dedup
    },
  });
}

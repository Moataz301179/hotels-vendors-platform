import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { getActor } from "@/lib/v2-auth";

/** Helper: ensure user is authenticated and is tenant member */
function ensureActor(allowedRoles: readonly string[] = ["ADMIN", "HOTEL", "FACTORING"]) {
  return async (req: Request) => {
    const actor = await getActor();
    if (!actor) throw new Error("UNAUTHENTICATED");
    if (!allowedRoles.includes(actor.platformRole)) throw new Error("AUTHORIZED_REQUIRED");
    return actor;
  };
}

/** Terms & Conditions CRUD helpers */
export interface TermInfo {
  id: string;
  version: string;
  title: string;
  effectiveFrom: Date;
  effectiveTo?: Date;
  status: string;
}

/** Get active T&C for a tenant/hotel */
export async function getActiveTerm(actor: { tenantId: string; hotelId?: string }): Promise<TermInfo | null> {
  const term = await prisma.termsAndConditions.findFirst({
    where: {
      tenantId: actor.tenantId,
      deletedAt: null,
      status: "ACTIVE",
      ...(actor.hotelId ? { hotelId: actor.hotelId } : { hotelId: null }),
    },
    orderBy: [{ effectiveFrom: "desc" }, { version: "desc" }],
  });

  if (!term) return null;
  return {
    id: term.id,
    version: term.version,
    title: term.title,
    effectiveFrom: term.effectiveFrom,
    effectiveTo: term.effectiveTo,
    status: term.status,
  };
}

/** Record a consent signoff in audit */
export async function recordConsentSignoff(
  tenantId: string,
  termsId: string,
  signerId: string,
  scope: string,
  ipAddress?: string,
  userAgent?: string
) {
  await prisma.consentSignoff.create({
    data: {
      tenantId,
      termsAndConditionsId: termsId,
      signedBy: signerId,
      signedAt: new Date(),
      scope,
      ...(ipAddress ? { ipAddress } : {}),
      ...(userAgent ? { userAgent } : {}),
    },
  });

  await appendAuditEntry({
    entityName: "CONSENT_SIGNOFF",
    entityId: signerId,
    actionType: "SIGNED",
    tenantId,
    actorId: signerId,
    actorRole: null,
    changes: { termsId, scope, ipAddress, userAgent },
  });
}

/** List recent consent signoffs */
export async function listConsentSignoffs(tenantId: string, opts: { userId?: string; scope?: string } = {}) {
  const where: Record<string, unknown> = { tenantId, deletedAt: null };
  if (opts.userId) where.signedBy = opts.userId;
  if (opts.scope) where.scope = opts.scope;

  return await prisma.consentSignoff.findMany({
    where,
    select: { id: true, signedBy: true, signedAt: true, scope: true, status: true, termsAndConditionsId: true },
    orderBy: { signedAt: "desc" },
  });
}
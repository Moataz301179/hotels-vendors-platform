import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

const completionSchema = z.object({
  commercialReg: z.string().trim().min(2, "Commercial registration is required.").max(100),
});

/**
 * Post-approval profile completion: the organisation's commercial registration.
 * The tax ID is captured at onboarding and tax-ID verification is a separate
 * admin decision. ETA document UUIDs are issued per invoice by the ETA bridge
 * (`Invoice.etaUuid`), never entered as a generic profile variable here.
 */
export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "SUPPLIER"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "PROFILE_ROLE_REQUIRED" }, { status: 403 });
  }
  const parsed = completionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_FAILED", issues: parsed.error.issues }, { status: 400 });
  const commercialReg = parsed.data.commercialReg;

  try {
    await prisma.$transaction(async (tx) => {
      if (actor.platformRole === "HOTEL") {
        const hotel = await tx.hotel.findFirst({
          where: { tenantId: actor.tenantId, ...(actor.hotelId ? { id: actor.hotelId } : {}), deletedAt: null },
          select: { id: true },
        });
        if (!hotel) throw new Error("PROFILE_NOT_FOUND");
        await tx.hotel.update({ where: { id: hotel.id }, data: { commercialReg } });
      } else {
        const supplier = await tx.supplier.findFirst({
          where: { tenantId: actor.tenantId, ...(actor.supplierId ? { id: actor.supplierId } : {}), deletedAt: null },
          select: { id: true },
        });
        if (!supplier) throw new Error("PROFILE_NOT_FOUND");
        await tx.supplier.update({ where: { id: supplier.id }, data: { commercialReg } });
      }
      await appendAuditEntry({
        entityName: "ONBOARDING", entityId: actor.id, actionType: "UPDATED", tenantId: actor.tenantId,
        actorId: actor.id, actorRole: actor.platformRole,
        changes: { kind: "PROFILE_IDENTIFIERS", commercialReg },
      }, tx);
    });
    return NextResponse.json({ ok: true, commercialReg });
  } catch (error) {
    if (error instanceof Error && error.message === "PROFILE_NOT_FOUND") {
      return NextResponse.json({ error: "PROFILE_NOT_FOUND" }, { status: 409 });
    }
    throw error;
  }
}

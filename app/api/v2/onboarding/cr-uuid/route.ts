import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

const crUuidSchema = z.object({
  cr: z.string().trim().min(1).max(100),
  uuid: z.string().trim().min(1).max(100),
});

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }

  const parsed = crUuidSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_FAILED", issues: parsed.error.issues }, { status: 400 });

  const { cr, uuid } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      // Record CR on the organization record (hotel or supplier)
      if (actor.platformRole === "HOTEL" && actor.hotelId) {
        await tx.hotel.update({
          where: { id: actor.hotelId },
          data: { commercialReg: cr },
        });
      } else if (actor.platformRole === "SUPPLIER" && actor.supplierId) {
        await tx.supplier.update({
          where: { id: actor.supplierId },
          data: { commercialReg: cr },
        });
      }

      // Record ETA tax UUID on the user record
      await tx.user.update({
        where: { id: actor.id },
        data: { uuid },
      });

      await appendAuditEntry({
        entityName: "ONBOARDING",
        entityId: actor.id,
        actionType: "UPDATED",
        tenantId: actor.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: { platformRole: actor.platformRole, commercialReg: cr, uuid },
      });
    });

    return NextResponse.json({ ok: true, cr, uuid });
  } catch (error) {
    return NextResponse.json({ error: "UNABLE_TO_RECORD" }, { status: 500 });
  }
}

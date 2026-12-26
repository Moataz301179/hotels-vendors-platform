import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

/**
 * Administrator authority over a supplier account.
 *
 * Verification is performed by the tools; this route is the human authority
 * that remains: suspend a supplier from trading, reinstate it, or remove it.
 * Every action carries a written reason and an audit entry, and none of them
 * can grant verification — reinstating an account does not make it verified,
 * because only the tools can do that.
 */
const bodySchema = z.object({
  action: z.enum(["SUSPEND", "REINSTATE", "REMOVE"]),
  reason: z.string().trim().min(10).max(500),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "ADMIN") return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 });

  const parsedParams = z.object({ id: z.string().min(1).max(64) }).safeParse(await params);
  if (!parsedParams.success) return NextResponse.json({ error: "SUPPLIER_ID_INVALID" }, { status: 400 });

  const parsedBody = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsedBody.success) {
    return NextResponse.json({ error: "action and a written reason of at least 10 characters are required." }, { status: 400 });
  }

  const supplier = await prisma.supplier.findFirst({
    where: { id: parsedParams.data.id, deletedAt: null },
    select: { id: true, tenantId: true, status: true, isVerified: true, name: true },
  });
  if (!supplier) return NextResponse.json({ error: "SUPPLIER_NOT_FOUND" }, { status: 404 });

  const { action, reason } = parsedBody.data;
  const now = new Date();

  const data =
    action === "SUSPEND"
      ? { status: "SUSPENDED" as const, isVerified: false, verificationNote: `Suspended by the platform: ${reason}`, verificationDecidedAt: now, verificationDecidedBy: actor.id }
      : action === "REINSTATE"
        ? { status: "ACTIVE" as const, verificationNote: `Reinstated by the platform: ${reason}` }
        : { status: "SUSPENDED" as const, isVerified: false, deletedAt: now, verificationNote: `Removed by the platform: ${reason}` };

  await prisma.$transaction(async (tx) => {
    await tx.supplier.update({ where: { id: supplier.id }, data });
    if (action !== "REINSTATE") {
      await tx.tenant.update({
        where: { id: supplier.tenantId },
        data: { verificationStatus: "REJECTED", verifiedAt: null, verifiedBy: actor.id },
      });
    }
    await appendAuditEntry({
      entityName: "SUPPLIER",
      entityId: supplier.id,
      actionType: "ADMIN_OVERRIDE",
      tenantId: supplier.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: {
        action,
        reason,
        from: { status: supplier.status, isVerified: supplier.isVerified },
        to: { status: action === "REMOVE" ? "REMOVED" : action === "SUSPEND" ? "SUSPENDED" : "ACTIVE" },
      },
    }, tx);
  });

  return NextResponse.json({ supplierId: supplier.id, action, applied: true });
}

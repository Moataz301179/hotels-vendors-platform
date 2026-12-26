import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { runVerificationTools } from "@/lib/suppliers/verification-tools";

const paramsSchema = z.object({ id: z.string().min(1).max(64) });

/**
 * Runs the verification tools against one supplier and applies the result.
 *
 * This is not an approval. No human judgement is recorded: the tools inspect
 * the tax identity, the registration, the legal name, the supplier's own
 * website over the network, the contact domain and the documents on file, and
 * the outcome follows from what they saw.
 *
 * A REJECTED outcome means an identifier is malformed — a reviewer could not
 * correct a wrong tax number by deciding differently. An ESCALATE outcome is
 * recorded as the reason the account is still pending, so the administrator
 * sees why without re-running anything.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "ADMIN") return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 });

  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) return NextResponse.json({ error: "SUPPLIER_ID_INVALID" }, { status: 400 });

  const supplier = await prisma.supplier.findFirst({
    where: { id: parsed.data.id, deletedAt: null },
    select: {
      id: true, name: true, legalName: true, taxId: true, commercialReg: true,
      email: true, phone: true, website: true, tenantId: true, isVerified: true, status: true,
    },
  });
  if (!supplier) return NextResponse.json({ error: "SUPPLIER_NOT_FOUND" }, { status: 404 });

  const outcome = await runVerificationTools(supplier);
  const decidedAt = new Date();

  await prisma.$transaction(async (tx) => {
    if (outcome.decision === "VERIFIED") {
      await tx.supplier.update({
        where: { id: supplier.id },
        data: {
          isVerified: true,
          status: supplier.status === "PENDING" ? "ACTIVE" : supplier.status,
          verificationNote: outcome.summary,
          verificationDecidedAt: decidedAt,
          verificationDecidedBy: "verification-tools",
        },
      });
      await tx.tenant.update({
        where: { id: supplier.tenantId },
        data: { verificationStatus: "VERIFIED", verifiedAt: decidedAt, verifiedBy: "verification-tools" },
      });
    } else if (outcome.decision === "REJECTED") {
      await tx.supplier.update({
        where: { id: supplier.id },
        data: {
          isVerified: false,
          verificationNote: outcome.summary,
          verificationDecidedAt: decidedAt,
          verificationDecidedBy: "verification-tools",
        },
      });
      await tx.tenant.update({
        where: { id: supplier.tenantId },
        data: { verificationStatus: "REJECTED", verifiedAt: null, verifiedBy: "verification-tools" },
      });
    } else {
      // Escalated: the account stays exactly as it was, but the reason is
      // recorded so a person reads it instead of repeating the run.
      await tx.supplier.update({
        where: { id: supplier.id },
        data: { verificationNote: outcome.summary, verificationDecidedAt: decidedAt, verificationDecidedBy: "verification-tools" },
      });
    }

    await appendAuditEntry({
      entityName: "SUPPLIER",
      entityId: supplier.id,
      actionType: outcome.decision === "VERIFIED" ? "AUTO_APPROVE" : outcome.decision === "REJECTED" ? "REJECT" : "STATUS_CHANGED",
      tenantId: supplier.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: {
        tool: "supplier-verification-tools",
        outcome: outcome.decision,
        summary: outcome.summary,
        checks: outcome.checks,
      },
    }, tx);
  });

  return NextResponse.json({ supplierId: supplier.id, ...outcome });
}

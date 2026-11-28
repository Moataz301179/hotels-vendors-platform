import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getOnboardingActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

const Schema = z.object({
  signerName: z.string().trim().min(2).max(120),
  signerTitle: z.string().trim().max(120).optional(),
  accepted: z.literal(true),
});

export async function POST(req: Request) {
  const u = await getOnboardingActor();
  if (!u) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "SIGNER_NAME_AND_ACCEPTANCE_REQUIRED" }, { status: 400 });

  const statement = "I confirm I am authorized to act on behalf of this organization and accept the platform onboarding authority terms.";
  const signedAt = new Date();
  const receiptHash = createHash("sha256").update(JSON.stringify({ tenantId: u.tenantId, userId: u.id, signerName: parsed.data.signerName, signerTitle: parsed.data.signerTitle || null, signedAt: signedAt.toISOString(), statement })).digest("hex");

  const result = await prisma.$transaction(async (tx) => {
    const receipt = await tx.authorityReceipt.create({
      data: {
        tenantId: u.tenantId,
        userId: u.id,
        platformRole: u.platformRole,
        signerName: parsed.data.signerName,
        signerTitle: parsed.data.signerTitle || null,
        signerEmail: u.email,
        statement,
        receiptHash,
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
        userAgent: req.headers.get("user-agent") || null,
        signedAt,
      },
    });
    const progress = await tx.onboardingProgress.upsert({
      where: { userId: u.id },
      create: {
        userId: u.id,
        tenantId: u.tenantId,
        platformRole: u.platformRole,
        overallStatus: "ACTIVE_ELIGIBLE",
        completedAt: signedAt,
        authoritySignedAt: signedAt,
        authoritySignedBy: parsed.data.signerName,
        authoritySignature: receiptHash,
        authorityReceiptId: receipt.id,
        eligibilityStatus: "ACTIVE_ELIGIBLE",
      },
      update: {
        overallStatus: "ACTIVE_ELIGIBLE",
        completedAt: signedAt,
        authoritySignedAt: signedAt,
        authoritySignedBy: parsed.data.signerName,
        authoritySignature: receiptHash,
        authorityReceiptId: receipt.id,
        eligibilityStatus: "ACTIVE_ELIGIBLE",
      },
    });
    await appendAuditEntry({
      entityName: "ONBOARDING_PROGRESS",
      entityId: progress.id,
      actionType: "STATUS_CHANGED",
      tenantId: u.tenantId,
      actorId: u.id,
      actorRole: u.platformRole,
      changes: { overallStatus: "ACTIVE_ELIGIBLE", authorityReceiptId: receipt.id, receiptHash },
    }, tx);
    return { receipt, progress };
  });

  return NextResponse.json({ ok: true, receipt: result.receipt, progress: result.progress }, { status: 201 });
}

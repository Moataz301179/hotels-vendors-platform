import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, success, error } from "@/lib/api-utils";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { createHash } from "crypto";
import { z } from "zod";

const SignSchema = z.object({
  accepted: z.literal(true),
  signedByName: z.string().min(2).max(120),
  documentVersion: z.string().max(32).default("v1"),
});

function asStepState(value: unknown): Record<string, { completed?: boolean; completedAt?: string; data?: Record<string, unknown> }> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, { completed?: boolean; completedAt?: string; data?: Record<string, unknown> }>;
}

export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  const body = await request.json();
  const parsed = SignSchema.parse(body);

  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, name: true, email: true, tenantId: true, platformRole: true },
  });
  if (!user) return error("User not found", 404);

  const progress = await prisma.onboardingProgress.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      tenantId: user.tenantId,
      platformRole: user.platformRole,
      overallStatus: "IN_PROGRESS",
      stepState: {},
    },
    update: {},
  });

  const state = asStepState(progress.stepState);
  const documentHash = createHash("sha256")
    .update(JSON.stringify({ tenantId: user.tenantId, userId: user.id, version: parsed.documentVersion, signedByName: parsed.signedByName }))
    .digest("hex");

  const receipt = await (prisma as unknown as { authorityReceipt: { create: (args: unknown) => Promise<{id:string}> } }).authorityReceipt.create({
    data: {
      tenantId: user.tenantId,
      userId: user.id,
      onboardingId: progress.id,
      platformRole: user.platformRole,
      status: "SIGNED",
      documentVersion: parsed.documentVersion,
      documentHash,
      signedByName: parsed.signedByName,
      signedByEmail: user.email,
      signatureEvidence: { accepted: true, at: new Date().toISOString() },
      ipAddress: request.headers.get("x-forwarded-for") || undefined,
      userAgent: request.headers.get("user-agent") || undefined,
    },
  });

  state["authority_signoff"] = { completed: true, completedAt: new Date().toISOString(), data: { receiptId: receipt.id } };

  // Compute eligibility (same rule as progress route)
  const stepsByRole: Record<string, string[]> = {
    HOTEL: ["profile_complete","phone_verified","kyc_level1","property_added","authority_signoff","eta_setup","first_order"],
    SUPPLIER: ["profile_complete","phone_verified","kyc_level1","product_listed","authority_signoff","oliv_activated"],
    SHIPPING: ["profile_complete","phone_verified","zones_selected","documents_uploaded","authority_signoff"],
    FACTORING: ["profile_complete","phone_verified","kyc_level2","authority_signoff"],
    ADMIN: ["profile_complete","authority_signoff"],
  };
  const steps = stepsByRole[user.platformRole as string] || stepsByRole.HOTEL;
  const required = steps.filter((s) => !["eta_setup","first_order","oliv_activated"].includes(s));
  const allRequiredComplete = required.every((s) => state[s]?.completed === true);
  const eligibility = allRequiredComplete ? "ACTIVE_ELIGIBLE" : "DOCS_PENDING_SIGN_OFF";
  const overallStatus = eligibility;

  await prisma.onboardingProgress.update({
    where: { userId: user.id },
    data: {
      stepState: state,
      authoritySignedAt: new Date(),
      authoritySignedBy: user.id,
      authorityReceiptId: receipt.id,
      eligibilityStatus: eligibility,
      overallStatus: overallStatus as "ACTIVE_ELIGIBLE" | "DOCS_PENDING_SIGN_OFF" | "IN_PROGRESS",
      completedAt: eligibility === "ACTIVE_ELIGIBLE" ? new Date() : null,
    },
  });

  await appendAuditEntry({
    tenantId: user.tenantId,
    entityName: "AUTHORITY_RECEIPT",
    entityId: receipt.id,
    actionType: "CREATE",
    actorId: auth.userId,
    changes: { onboardingId: progress.id, eligibilityStatus: eligibility, documentVersion: parsed.documentVersion },
  });

  return success({ receipt, eligibilityStatus: eligibility, overallStatus });
}, { rateLimit: "api" });

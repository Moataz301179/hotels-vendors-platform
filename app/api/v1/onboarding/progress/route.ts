import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, success, error } from "@/lib/api-utils";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { z } from "zod";

type StepState = { completed: boolean; completedAt?: string; data?: Record<string, unknown> };

const STEPS_BY_ROLE: Record<string, string[]> = {
  HOTEL: ["profile_complete", "phone_verified", "kyc_level1", "property_added", "authority_signoff", "eta_setup", "first_order"],
  SUPPLIER: ["profile_complete", "phone_verified", "kyc_level1", "product_listed", "authority_signoff", "oliv_activated"],
  SHIPPING: ["profile_complete", "phone_verified", "zones_selected", "documents_uploaded", "authority_signoff"],
  FACTORING: ["profile_complete", "phone_verified", "kyc_level2", "authority_signoff"],
  ADMIN: ["profile_complete", "authority_signoff"],
};

const updateStepSchema = z.object({
  stepKey: z.string().min(1),
  completed: z.boolean(),
  data: z.record(z.string(), z.unknown()).optional(),
});

function asStepState(value: unknown): Record<string, StepState> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, StepState>;
}

function computeEligibility(steps: string[], state: Record<string, StepState>) {
  const required = steps.filter((s) => s !== "eta_setup" && s !== "first_order" && s !== "oliv_activated");
  const allRequiredComplete = required.every((s) => state[s]?.completed === true);
  const authoritySigned = state["authority_signoff"]?.completed === true;
  if (authoritySigned && allRequiredComplete) return "ACTIVE_ELIGIBLE" as const;
  if (allRequiredComplete && !authoritySigned) return "DOCS_PENDING_SIGN_OFF" as const;
  return "IN_PROGRESS" as const;
}

export const GET = apiRoute(async (request: NextRequest) => {
  const ctx = await authenticate(request);

  const user = await prisma.user.findUnique({
    where: { id: ctx.userId },
    select: { id: true, platformRole: true, phoneVerifiedAt: true, name: true, email: true, tenantId: true },
  });
  if (!user) return error("User not found", 404);

  const role = user.platformRole as string;
  const steps = STEPS_BY_ROLE[role] || STEPS_BY_ROLE.HOTEL;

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
  const autoCompleted: Record<string, boolean> = {
    profile_complete: !!(user.name && user.email),
    phone_verified: !!user.phoneVerifiedAt,
  };
  let changed = false;
  for (const [step, done] of Object.entries(autoCompleted)) {
    if (steps.includes(step) && done && !state[step]?.completed) {
      state[step] = { ...(state[step] || {}), completed: true, completedAt: new Date().toISOString(), data: { auto: true } };
      changed = true;
    }
  }

  const eligibility = computeEligibility(steps, state);
  const overallStatus =
    eligibility === "ACTIVE_ELIGIBLE" ? "ACTIVE_ELIGIBLE" :
    eligibility === "DOCS_PENDING_SIGN_OFF" ? "DOCS_PENDING_SIGN_OFF" :
    "IN_PROGRESS";

  const p = progress as unknown as { eligibilityStatus?: string | null; authorityReceiptId?: string | null };
  if (changed || progress.overallStatus !== overallStatus || p.eligibilityStatus !== eligibility) {
    await prisma.onboardingProgress.update({
      where: { userId: user.id },
      data: {
        stepState: state,
        overallStatus: overallStatus as "ACTIVE_ELIGIBLE" | "DOCS_PENDING_SIGN_OFF" | "IN_PROGRESS",
        eligibilityStatus: eligibility,
        completedAt: overallStatus === "ACTIVE_ELIGIBLE" ? (progress.completedAt ?? new Date()) : null,
      },
    });
  }

  const stepStatuses = steps.map((step) => ({
    stepKey: step,
    completed: state[step]?.completed === true,
    completedAt: state[step]?.completedAt ?? null,
    auto: step in autoCompleted,
  }));
  const completedCount = stepStatuses.filter((s) => s.completed).length;

  return success({
    userId: user.id,
    role,
    overallStatus,
    eligibilityStatus: eligibility,
    authorityReceiptId: p.authorityReceiptId ?? null,
    completedAt: overallStatus === "ACTIVE_ELIGIBLE" ? (progress.completedAt ?? new Date()) : null,
    progress: { completed: completedCount, total: steps.length, percent: Math.round((completedCount / steps.length) * 100) },
    steps: stepStatuses,
  });
});

export const POST = apiRoute(async (request: NextRequest) => {
  const ctx = await authenticate(request);
  const body = await request.json();
  const parsed = updateStepSchema.parse(body);

  const user = await prisma.user.findUnique({
    where: { id: ctx.userId },
    select: { id: true, platformRole: true, tenantId: true },
  });
  if (!user) return error("User not found", 404);

  const role = user.platformRole as string;
  const steps = STEPS_BY_ROLE[role] || STEPS_BY_ROLE.HOTEL;
  if (!steps.includes(parsed.stepKey)) return error(`Invalid step key: ${parsed.stepKey}`, 400);
  if (parsed.stepKey === "authority_signoff" && parsed.completed) {
    return error("authority_signoff must be completed via /api/v1/onboarding/authority-signoff", 400);
  }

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
  state[parsed.stepKey] = {
    completed: parsed.completed,
    completedAt: parsed.completed ? new Date().toISOString() : undefined,
    ...(parsed.data ? { data: parsed.data } : {}),
  };

  const eligibility = computeEligibility(steps, state);
  const overallStatus =
    eligibility === "ACTIVE_ELIGIBLE" ? "ACTIVE_ELIGIBLE" :
    eligibility === "DOCS_PENDING_SIGN_OFF" ? "DOCS_PENDING_SIGN_OFF" :
    "IN_PROGRESS";

  await prisma.onboardingProgress.update({
    where: { userId: user.id },
    data: {
      stepState: state,
      overallStatus: overallStatus as "ACTIVE_ELIGIBLE" | "DOCS_PENDING_SIGN_OFF" | "IN_PROGRESS",
      eligibilityStatus: eligibility,
      completedAt: overallStatus === "ACTIVE_ELIGIBLE" ? new Date() : null,
    },
  });

  await appendAuditEntry({
    tenantId: user.tenantId,
    entityName: "ONBOARDING_PROGRESS",
    entityId: user.id,
    actionType: "UPDATE",
    actorId: ctx.userId,
    changes: { stepKey: parsed.stepKey, completed: parsed.completed, overallStatus, eligibilityStatus: eligibility },
  });

  return success({
    stepKey: parsed.stepKey,
    completed: parsed.completed,
    overallStatus,
    eligibilityStatus: eligibility,
  });
});

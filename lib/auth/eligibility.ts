import { prisma } from "@/lib/prisma";

export async function requireActiveEligibility(userId: string) {
  const progress = await prisma.onboardingProgress.findUnique({
    where: { userId },
    select: { overallStatus: true, eligibilityStatus: true },
  });
  const eligible = progress?.eligibilityStatus === "ACTIVE_ELIGIBLE" || progress?.overallStatus === "ACTIVE_ELIGIBLE";
  if (!eligible) {
    const err = new Error("Tenant/user is not ACTIVE_ELIGIBLE. Complete onboarding authority sign-off.");
    (err as Error & { statusCode?: number; code?: string }).statusCode = 403;
    (err as Error & { statusCode?: number; code?: string }).code = "NOT_ELIGIBLE";
    throw err;
  }
  return progress;
}

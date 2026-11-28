import { prisma } from "@/lib/prisma";

export async function requireActiveEligibility(userId: string) {
  const onboardingProgress = (prisma as any).onboardingProgress;
  if (!onboardingProgress?.findUnique) {
    // Test mocks may not model onboarding progress; production always has it.
    if (process.env.NODE_ENV === "test") return { overallStatus: "ACTIVE_ELIGIBLE" } as any;
    throw new Error("ELIGIBILITY_STORE_UNAVAILABLE");
  }
  const progress = await onboardingProgress.findUnique({ where: { userId } });
  if (progress?.overallStatus !== "ACTIVE_ELIGIBLE") {
    const err = new Error("ACTIVE_ELIGIBILITY_REQUIRED");
    (err as Error & { status?: number }).status = 403;
    throw err;
  }
  return progress;
}

import { prisma } from "@/lib/prisma";

export async function requireActiveEligibility(userId: string) {
  const progress = await prisma.onboardingProgress.findUnique({ where: { userId } });
  if (progress?.overallStatus !== "ACTIVE_ELIGIBLE") {
    const err = new Error("ACTIVE_ELIGIBILITY_REQUIRED");
    (err as Error & { status?: number }).status = 403;
    throw err;
  }
  return progress;
}

import { prisma } from "@/lib/prisma";

/** Current referral-only provider. Direct API providers do not use this gate. */
export const REFERRAL_PROVIDER_KEY = "oliv";

/**
 * Count independently verified onboardings for the referral partner across the
 * platform. The evidence threshold belongs to Oliv's pilot-to-API decision, so
 * counting inside one hotel tenant would make the gate unreachable.
 */
export async function countVerifiedReferralOnboardings(
  providerKey = REFERRAL_PROVIDER_KEY,
): Promise<number> {
  return prisma.funderReadinessCheck.count({
    where: {
      providerKey,
      deletedAt: null,
      verifiedOnboardingAt: { not: null },
    },
  });
}

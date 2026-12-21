import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ count: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { funderReadinessCheck: { count: m.count } } }));

import { countVerifiedReferralOnboardings } from "@/lib/funding/verified-onboardings";

beforeEach(() => {
  vi.clearAllMocks();
  m.count.mockResolvedValue(3);
});

describe("Oliv verified-onboarding evidence", () => {
  it("counts verified Oliv onboardings platform-wide", async () => {
    await expect(countVerifiedReferralOnboardings()).resolves.toBe(3);
    expect(m.count).toHaveBeenCalledWith({
      where: {
        providerKey: "oliv",
        deletedAt: null,
        verifiedOnboardingAt: { not: null },
      },
    });
    expect(m.count.mock.calls[0][0].where).not.toHaveProperty("tenantId");
  });

  it("supports a future referral provider without changing the gate logic", async () => {
    await countVerifiedReferralOnboardings("another_referral_partner");
    expect(m.count.mock.calls[0][0].where.providerKey).toBe("another_referral_partner");
  });
});

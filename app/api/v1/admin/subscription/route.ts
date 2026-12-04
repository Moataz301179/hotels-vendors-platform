import { NextRequest, NextResponse } from "next/server";
import { getAICreditsBalance, createSubscription, getUsageHistory, SUBSCRIPTION_TIERS } from "@/lib/ai/credits";
import { apiRoute, authenticate, requirePermission } from "@/lib/api-utils";

export const GET = apiRoute(async (request: NextRequest) => {
  try {
    const auth = await authenticate(request);
    await requirePermission(auth, "admin:read");
    const userId = auth.userId;
    const tenantId = auth.tenantId;

    const balance = await getAICreditsBalance(userId, tenantId);
    const history = await getUsageHistory(userId, tenantId, 30);

    return NextResponse.json({
      success: true,
      data: {
        balance,
        tiers: SUBSCRIPTION_TIERS,
        recentUsage: history.slice(0, 20),
        usageSummary: {
          totalCreditsUsed: history.reduce((a, u) => a + u.creditsCost, 0),
          featureBreakdown: history.reduce((acc, u) => {
            acc[u.feature] = (acc[u.feature] || 0) + u.creditsCost;
            return acc;
          }, {} as Record<string, number>),
        },
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch subscription info" }, { status: 500 });
  }
}, { rateLimit: "api" });

export const POST = apiRoute(async (request: NextRequest) => {
  try {
    const auth = await authenticate(request);
    await requirePermission(auth, "admin:manage_platform");
    const { tier, paymentReference } = await request.json();
    const userId = auth.userId;
    const tenantId = auth.tenantId;

    if (!tier || !SUBSCRIPTION_TIERS[tier as keyof typeof SUBSCRIPTION_TIERS]) {
      return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
    }

    if (tier === "FREE") {
      return NextResponse.json({ error: "Cannot subscribe to FREE tier" }, { status: 400 });
    }

    const result = await createSubscription({
      userId,
      tenantId,
      tier: tier as keyof typeof SUBSCRIPTION_TIERS,
      paymentReference,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: `Successfully subscribed to ${tier} tier`,
    });
  } catch {
    return NextResponse.json({ error: "Failed to create subscription" }, { status: 500 });
  }
}, { rateLimit: "api" });

import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import {
  manualApprovalOverride,
  retryEtaSubmission,
  type OverrideContext,
} from "@/lib/admin/override-tools";

/**
 * Platform admin operational triage surface.
 *
 * POST /api/v2/admin/override/actions
 * Body: { action: "MANUAL_APPROVAL" | "ETA_RETRY", ... }
 *
 * The two underlying functions already enforce tenant isolation, permission,
 * dual-signoff for manual approval, 20+ character audit reason, transactional
 * write, and audit append. This route only wraps them with HTTP semantics so
 * the operators who own production order health finally have a working
 * console surface. It is intentionally a POST-only endpoint, scoped to the
 * ADMIN role via getActor, and never exposed for automation.
 */

export async function POST(request: Request) {
  let actor;
  try {
    actor = await getActor();
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  if (!actor) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  if (actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "ADMIN_ONLY" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";
  const ctx: OverrideContext = {
    auth: {
      userId: actor.id,
      platformRole: actor.platformRole,
      tenantId: actor.tenantId,
    },
    userId: actor.id,
    tenantId: actor.tenantId,
    platformRole: actor.platformRole,
  };

  if (action === "MANUAL_APPROVAL") {
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    const reason = typeof body.reason === "string" ? body.reason : "";
    const coAuthorizerId = typeof body.coAuthorizerId === "string" ? body.coAuthorizerId : "";
    if (!orderId || !reason || !coAuthorizerId) {
      return NextResponse.json(
        { error: "orderId, reason (20+ chars), coAuthorizerId are required" },
        { status: 400 },
      );
    }
    const result = await manualApprovalOverride(ctx, { orderId, reason, coAuthorizerId, waivePaymentGuarantee: false });
    return NextResponse.json(result, { status: result.success ? 200 : 400 });
  }

  if (action === "ETA_RETRY") {
    const deadLetterJobId = typeof body.deadLetterJobId === "string" ? body.deadLetterJobId : "";
    const forceRetry = body.forceRetry === true;
    if (!deadLetterJobId) {
      return NextResponse.json({ error: "deadLetterJobId is required" }, { status: 400 });
    }
    const result = await retryEtaSubmission(ctx, { deadLetterJobId, forceRetry });
    return NextResponse.json(result, { status: result.success ? 200 : 400 });
  }

  return NextResponse.json({ error: "UNSUPPORTED_ACTION" }, { status: 400 });
}

import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import {
  approvePayable,
  reconcilePayable,
  revalidatePayable,
  getPayableDetail,
  PAYABLE_APPROVER_ROLES,
  PAYABLE_READ_ROLES,
} from "@/lib/accounting/payables";

/** Read one Accounts Payable record (tenant + property scoped) with invoice/payment/audit context. */
export async function GET(_request: Request, context: { params: Promise<{ payableId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const allowed = actor.platformRole === "ADMIN" || (actor.platformRole === "HOTEL" && PAYABLE_READ_ROLES.has(actor.role));
  if (!allowed) return NextResponse.json({ error: "PAYABLE_ROLE_REQUIRED" }, { status: 403 });
  const { payableId } = await context.params;
  const hotelId = actor.platformRole === "HOTEL" ? actor.hotelId ?? null : null;
  const payable = await getPayableDetail({ payableId, tenantId: actor.tenantId, hotelId });
  if (!payable) return NextResponse.json({ error: "PAYABLE_NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ payable }, { headers: { "Cache-Control": "private, no-store" } });
}

/** APPROVE (finance approver) or RECONCILE (reflect confirmed payments/credit notes). */
export async function PATCH(request: Request, context: { params: Promise<{ payableId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const action = body?.action;
  if (action !== "APPROVE" && action !== "RECONCILE" && action !== "REVALIDATE") return NextResponse.json({ error: "PAYABLE_ACTION_REQUIRED" }, { status: 400 });

  const isAdmin = actor.platformRole === "ADMIN";
  if (action === "APPROVE" && !isAdmin && !(actor.platformRole === "HOTEL" && PAYABLE_APPROVER_ROLES.has(actor.role))) {
    return NextResponse.json({ error: "PAYABLE_APPROVER_ROLE_REQUIRED" }, { status: 403 });
  }
  if ((action === "RECONCILE" || action === "REVALIDATE") && !isAdmin && !(actor.platformRole === "HOTEL" && PAYABLE_READ_ROLES.has(actor.role))) {
    return NextResponse.json({ error: "PAYABLE_ROLE_REQUIRED" }, { status: 403 });
  }

  const { payableId } = await context.params;
  const hotelId = actor.platformRole === "HOTEL" ? actor.hotelId ?? null : null;
  try {
    const result = action === "APPROVE"
      ? await approvePayable({ payableId, tenantId: actor.tenantId, hotelId, actorId: actor.id, actorRole: actor.platformRole, note: typeof body?.note === "string" ? body.note.slice(0, 500) : null })
      : action === "REVALIDATE"
        ? await revalidatePayable({ payableId, tenantId: actor.tenantId, hotelId, actorId: actor.id, actorRole: actor.platformRole })
        : await reconcilePayable({ payableId, tenantId: actor.tenantId, hotelId, actorId: actor.id, actorRole: actor.platformRole });
    if (!result.ok) return NextResponse.json({ error: result.error, detail: result.detail }, { status: result.status });
    return NextResponse.json({ payable: result.payable, idempotent: Boolean(result.idempotent), reconciliation: result.reconciliation ?? null });
  } catch (error) {
    console.error("[payables] action failed:", error);
    return NextResponse.json({ error: "PAYABLE_ACTION_FAILED" }, { status: 500 });
  }
}

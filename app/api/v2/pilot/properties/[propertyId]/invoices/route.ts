import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { PilotError } from "@/lib/pilot/access";
import { pilotInvoiceSchema, recordPilotInvoice } from "@/lib/pilot/invoice-intake";

/**
 * Pilot invoice intake (photo/PDF relay fallback). The property is resolved
 * from the session actor; the period's external supplier invoices become the
 * price and receipt-gap baseline for the close pack.
 */
export async function POST(request: Request, { params }: { params: Promise<{ propertyId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:create");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_CREATE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }
  const parsed = pilotInvoiceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({
      error: "INVALID_INVOICE_INPUT",
      issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    }, { status: 400 });
  }
  try {
    const invoice = await recordPilotInvoice(actor, (await params).propertyId, parsed.data);
    return NextResponse.json({ invoice }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof PilotError) return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
    throw error;
  }
}

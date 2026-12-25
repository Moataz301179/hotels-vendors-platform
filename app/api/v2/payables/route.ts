import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { createPayableForInvoice, listPayables, PAYABLE_READ_ROLES } from "@/lib/accounting/payables";
import { PayableStatus } from "@prisma/client";

const VALID_STATUSES = new Set(Object.values(PayableStatus));

function canUsePayables(platformRole: string, role: string): boolean {
  if (platformRole === "ADMIN") return true;
  return platformRole === "HOTEL" && PAYABLE_READ_ROLES.has(role);
}

/** List or create Accounts Payable records. Tenant-scoped; supplier portal is refused. */
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!canUsePayables(actor.platformRole, actor.role)) return NextResponse.json({ error: "PAYABLE_ROLE_REQUIRED" }, { status: 403 });
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q");
  const due = url.searchParams.get("due");
  const take = Number(url.searchParams.get("take") ?? "50");
  const skip = Number(url.searchParams.get("skip") ?? "0");
  if (status && !VALID_STATUSES.has(status as PayableStatus)) return NextResponse.json({ error: "INVALID_PAYABLE_STATUS" }, { status: 400 });
  if (due && !["overdue","due_7d","all"].includes(due)) return NextResponse.json({ error: "INVALID_PAYABLE_DUE_FILTER" }, { status: 400 });
  const hotelId = actor.platformRole === "HOTEL" ? actor.hotelId ?? null : null;
  const result = await listPayables({ tenantId: actor.tenantId, hotelId, status, q, due: (due as "overdue"|"due_7d"|"all"|null), take: Number.isFinite(take) ? take : 50, skip: Number.isFinite(skip) ? skip : 0 });
  return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!canUsePayables(actor.platformRole, actor.role)) return NextResponse.json({ error: "PAYABLE_ROLE_REQUIRED" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const invoiceId = typeof body?.invoiceId === "string" ? body.invoiceId.trim() : "";
  const idempotencyKey = typeof body?.idempotencyKey === "string" ? body.idempotencyKey.slice(0, 200) : null;
  if (!invoiceId) return NextResponse.json({ error: "INVOICE_ID_REQUIRED" }, { status: 400 });
  try {
    const result = await createPayableForInvoice({
      tenantId: actor.tenantId,
      invoiceId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      idempotencyKey,
    });
    if (!result.ok) return NextResponse.json({ error: result.error, detail: result.detail }, { status: result.status });
    return NextResponse.json({ payable: result.payable, idempotent: Boolean(result.idempotent) }, { status: result.idempotent ? 200 : 201 });
  } catch (error) {
    console.error("[payables] create failed:", error);
    return NextResponse.json({ error: "PAYABLE_COULD_NOT_BE_CREATED" }, { status: 500 });
  }
}

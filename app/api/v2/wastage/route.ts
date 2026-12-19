import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import {
  recordWastage,
  isWastageRole,
  WASTAGE_REASONS,
  UNIT_COST_CATEGORIES,
  type WastageReason,
  type WasteCategory,
} from "@/lib/wastage/service";

/** Resolve a wastage record — the allowed reasons and categories are exposed
 *  to the client so the form and the server can never diverge. No money value
 *  is returned here; the cost basis is computed server-side at submit time. */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const allowed = actor.platformRole === "HOTEL" && isWastageRole(actor.role) && Boolean(actor.hotelId);
  return NextResponse.json({
    reasons: WASTAGE_REASONS,
    categories: UNIT_COST_CATEGORIES,
    allowed,
    captureRule: "EXPLICIT_REASON_AND_QUANTITY_REQUIRED",
  }, { headers: { "Cache-Control": "private, no-store" } });
}

interface WastageSubmitBody {
  productId?: unknown;
  quantity?: unknown;
  reason?: unknown;
  category?: unknown;
  notes?: unknown;
  clientSubmissionId?: unknown;
  capturedAt?: unknown;
}

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "HOTEL" || !isWastageRole(actor.role)) {
    return NextResponse.json({ error: "WASTAGE_ROLE_REQUIRED" }, { status: 403 });
  }
  const hotelId = actor.hotelId;
  if (!hotelId) return NextResponse.json({ error: "HOTEL_ASSIGNMENT_REQUIRED" }, { status: 403 });

  const body = await req.json().catch(() => null) as WastageSubmitBody | null;
  if (!body) return NextResponse.json({ error: "WASTAGE_BODY_REQUIRED" }, { status: 400 });
  if (typeof body.productId !== "string" || !body.productId.trim() || body.productId.length > 191) {
    return NextResponse.json({ error: "WASTAGE_PRODUCT_REQUIRED" }, { status: 400 });
  }
  if (typeof body.quantity !== "number" || !Number.isInteger(body.quantity) || body.quantity <= 0) {
    return NextResponse.json({ error: "WASTAGE_QUANTITY_REQUIRED" }, { status: 400 });
  }
  const reason = body.reason as WastageReason;
  const category = body.category as WasteCategory;
  if (typeof body.reason !== "string" || !WASTAGE_REASONS.includes(reason)) {
    return NextResponse.json({ error: "WASTAGE_REASON_INVALID", reasons: WASTAGE_REASONS }, { status: 400 });
  }
  if (typeof body.category !== "string" || !UNIT_COST_CATEGORIES.includes(category)) {
    return NextResponse.json({ error: "WASTAGE_CATEGORY_INVALID", categories: UNIT_COST_CATEGORIES }, { status: 400 });
  }
  if (typeof body.clientSubmissionId !== "string" || body.clientSubmissionId.trim().length === 0) {
    return NextResponse.json({ error: "WASTAGE_IDEMPOTENCY_KEY_REQUIRED" }, { status: 400 });
  }
  const capturedAt = body.capturedAt ? new Date(body.capturedAt as string) : new Date();
  if (Number.isNaN(capturedAt.getTime())) return NextResponse.json({ error: "WASTAGE_CAPTURE_TIME_INVALID" }, { status: 400 });

  const result = await recordWastage({
    tenantId: actor.tenantId,
    hotelId,
    reporter: { id: actor.id, platformRole: actor.platformRole, role: actor.role },
    productId: body.productId.trim(),
    quantity: body.quantity,
    reason,
    category,
    notes: typeof body.notes === "string" ? body.notes.slice(0, 500) : null,
    clientSubmissionId: body.clientSubmissionId.trim(),
    capturedAt,
  });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result, { status: result.replayed ? 200 : 201, headers: { "Cache-Control": "private, no-store" } });
}

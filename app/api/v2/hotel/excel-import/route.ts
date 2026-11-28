import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

const EXPECTED_EXCEL_HEADERS = [
  "sku", "name", "category", "unitOfMeasure", "unitPrice",
  "barcode", "gtin", "supplierSku", "unspsc",
];

function validateExcelHeaders(headers: string[]): { ok: true; matched: string[] } | { ok: false; missing: string[] } {
  const upper = headers.map(h => h.trim().toLowerCase());
  const missing: string[] = [];
  for (const expected of EXPECTED_EXCEL_HEADERS) {
    if (!upper.includes(expected)) missing.push(expected);
  }
  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, matched: EXPECTED_EXCEL_HEADERS };
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (actor.platformRole !== "HOTEL" && actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "HOTEL_ROLE_REQUIRED" }, { status: 403 });
  }
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "integration:manage");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "INTEGRATION_MANAGE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.filename !== "string") {
    return NextResponse.json({ error: "filename required" }, { status: 400 });
  }

  // Accept optional headers metadata (CSV or array) to validate structure
  let headers: string[] = [];
  if (body.headers && Array.isArray(body.headers)) {
    headers = body.headers;
  } else if (body.contentType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" || body.contentType === "text/csv") {
    // Stub: assume headers are valid if content type matches
  }

  const headerValidation: { ok: true; matched: string[] } | { ok: false; missing: string[] } = headers.length > 0
    ? validateExcelHeaders(headers)
    : { ok: true, matched: [] };

  if (!headerValidation.ok) {
    return NextResponse.json(
      { error: "INVALID_EXCEL_HEADERS", missing: headerValidation.missing, message: "Excel file headers do not match expected product schema." },
      { status: 400 }
    );
  }

  await appendAuditEntry({
    entityName: "HOTEL_EINVOICE_IMPORT",
    entityId: body.filename,
    actionType: "SUBMITTED",
    tenantId: actor.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    changes: {
      filename: body.filename,
      headers: headerValidation.matched.length > 0 ? headerValidation.matched : undefined,
      source: body.source ?? "EXCEL",
      expectedRows: body.expectedRows ?? 0,
      status: "QUEUED_STUB",
      message: "Excel import queued; stub import only. Human confirmation required.",
    },
  });

  return NextResponse.json({
    status: "QUEUED_STUB",
    filename: body.filename,
    headersValidated: headerValidation.matched,
    expectedRows: body.expectedRows ?? 0,
    source: body.source ?? "EXCEL",
    message: "Excel import queued; stub import only. Human confirmation required. Review in admin panel.",
  });
}

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "HOTEL" && actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "HOTEL_ROLE_REQUIRED" }, { status: 403 });
  }

  // List stubbed import requests for this tenant
  // (simulated - in production would query a dedicated import-requests table)
  return NextResponse.json({
    imports: [],
    message: "No stubbed import records found for this tenant.",
  });
}
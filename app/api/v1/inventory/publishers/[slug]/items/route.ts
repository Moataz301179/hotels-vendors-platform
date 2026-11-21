/**
 * POST /api/v1/inventory/publishers/[slug]/items
 *
 * Solver Layer B2 — internal publisher-matrix write. G9 requires the v1 path;
 * no v2 exemption is claimed. The endpoint writes anonymous matrix rows only:
 * no supplier/hotel identity, no source URL, no ETA UUID/tax id. Capacity and
 * cost are internal-only. Tenant identity comes exclusively from the session.
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import {
  assertSolverRowAnonymous,
  buildMatrixRow,
  deriveProductId,
  deriveProductKey,
  isFixtureBindable,
  mapDnaToProductCategory,
  matrixLogKeyInput,
  serializeMatrixRow,
  type MatrixRowInput,
} from "@/lib/procurement/solver/matrix";
import { insertPublisherLogKey, type LogKeyTx } from "@/lib/procurement/solver/log-keys";
import { buildProofFixtures, DNA_CATEGORIES } from "@/lib/procurement/solver/seed-fixtures";
import { getActor } from "@/lib/v2-auth";

const rowSchema = z
  .object({
    // Kept for callers to declare, but must equal the server-derived anonymous
    // id; it is never used verbatim as the stored productId.
    productId: z.string().min(1),
    productSku: z.string().min(1),
    capacity: z.number().int().nonnegative().optional(),
    // Decimal(12,2) as a string; no identity or URL can be smuggled in here.
    cost: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
    // Status-only shape is accepted, but a client may never set it true: the
    // solver has no server-side ETA status adapter yet (G4).
    etaCleared: z.boolean().optional(),
  })
  .strict();

const bodySchema = z
  .object({
    category: z.enum(DNA_CATEGORIES),
    publisherSlug: z.string().min(1),
    rows: z.array(rowSchema).min(1).max(100),
  })
  .strict();

type RouteContext = { params: Promise<{ slug: string }> };

function errorResponse(code: string, status: number) {
  return NextResponse.json(
    { error: code },
    { status, headers: { "Cache-Control": "private, no-store" } }
  );
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2002"
  );
}

export async function POST(request: Request, context: RouteContext) {
  const actor = await getActor();
  if (!actor) return errorResponse("UNAUTHENTICATED", 401);

  // Fail closed: every query below is scoped to the authenticated tenant.
  const tenantId = actor.tenantId;
  if (!tenantId || typeof tenantId !== "string" || tenantId.length < 5) {
    return errorResponse("TENANT_CONTEXT_REQUIRED", 403);
  }
  const ctx = { userId: actor.id, tenantId, platformRole: actor.platformRole };

  try {
    await requirePermission(ctx, "product:create");
  } catch {
    // Denied writes are still recorded, but no validation detail leaks out.
    await appendAuditEntry({
      entityName: "PRODUCT",
      entityId: "publisher-matrix",
      actionType: "REJECTED",
      tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { event: "SOLVER_MATRIX_WRITE_DENIED" },
      ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: request.headers.get("user-agent"),
    }).catch(() => undefined);
    return errorResponse("PERMISSION_DENIED", 403);
  }

  const { slug } = await context.params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    await appendAuditEntry({
      entityName: "PRODUCT",
      entityId: "publisher-matrix",
      actionType: "REJECTED",
      tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { event: "SOLVER_MATRIX_WRITE_REJECTED", reason: "INVALID_BODY" },
      ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: request.headers.get("user-agent"),
    }).catch(() => undefined);
    return errorResponse("INVALID_BODY", 400);
  }

  const body = parsed.data;
  // The path is authoritative for the publisher; a mismatching body slug is a
  // rejected write, never a silent redirect of the log key.
  if (body.publisherSlug !== slug) {
    await appendAuditEntry({
      entityName: "PRODUCT",
      entityId: "publisher-matrix",
      actionType: "REJECTED",
      tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { event: "SOLVER_MATRIX_WRITE_REJECTED", reason: "PUBLISHER_SLUG_MISMATCH" },
    }).catch(() => undefined);
    return errorResponse("PUBLISHER_SLUG_MISMATCH", 400);
  }

  // productId and ETA status are never trusted from the client. Reject a
  // caller-supplied identity mismatch or an ETA clearance assertion up front.
  for (const input of body.rows) {
    if (input.productId !== deriveProductId(tenantId, body.category, input.productSku)) {
      return errorResponse("PRODUCT_ID_MISMATCH", 400);
    }
    if (input.etaCleared === true) {
      return errorResponse("ETA_CLEARED_CLIENT_SUPPLIED", 400);
    }
  }

  const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const userAgent = request.headers.get("user-agent");

  // Fixtures are the anonymous matrix source. Only bindable (verified, active,
  // non-scraped) rows can be published; unverified stubs are never released (S1).
  const fixtures = new Map(
    buildProofFixtures(tenantId)
      .filter((fixture) => fixture.category === body.category)
      .map((fixture) => [fixture.sku, fixture])
  );

  try {
    const result = await prisma.$transaction(async (tx) => {
      let created = 0;
      let skipped = 0;

      for (const input of body.rows) {
        // Server-derived from the authenticated tenant + category + SKU; the
        // client value was only checked for explicit equality above.
        const productId = deriveProductId(tenantId, body.category, input.productSku);
        const fixture = fixtures.get(input.productSku);
        if (!fixture || !isFixtureBindable(fixture)) {
          await appendAuditEntry(
            {
              entityName: "PRODUCT",
              entityId: productId,
              actionType: "REJECTED",
              tenantId,
              actorId: actor.id,
              actorRole: actor.platformRole,
              changes: {
                event: "SOLVER_MATRIX_ROW_REJECTED",
                reason: fixture ? "UNVERIFIABLE_SUPPLIER" : "MATRIX_ROW_NOT_FOUND",
                publisherSlug: slug,
                dnaCategory: body.category,
                productSku: input.productSku,
              },
              ipAddress,
              userAgent,
            },
            tx
          );
          skipped += 1;
          continue;
        }

        const matrixInput: MatrixRowInput = {
          tenantId,
          supplierKey: fixture.supplierKey,
          productId,
          productSku: input.productSku,
          dnaCategory: body.category,
          productCategory: mapDnaToProductCategory(body.category),
          capacity: input.capacity ?? fixture.capacity,
          cost: input.cost ?? fixture.cost,
          // No server-side ETA status adapter exists yet: always store false.
          // Never etaUuid, taxId or ETA keys.
          etaCleared: false,
        };

        const row = buildMatrixRow(matrixInput, slug);
        assertSolverRowAnonymous(row);
        const { record } = await insertPublisherLogKey(
          tx as unknown as LogKeyTx,
          matrixLogKeyInput(row, slug),
          serializeMatrixRow(row)
        );
        const rowHash = record.rowHash;
        const productKey = deriveProductKey(productId);

        const existing = await tx.publisherItem.findUnique({
          where: { tenantId_rowHash: { tenantId, rowHash } },
          select: { id: true },
        });
        if (existing) {
          await appendAuditEntry(
            {
              entityName: "PRODUCT",
              entityId: rowHash,
              actionType: "NOOP",
              tenantId,
              actorId: actor.id,
              actorRole: actor.platformRole,
              changes: {
                event: "SOLVER_MATRIX_ROW_SKIPPED",
                reason: "ROW_HASH_ALREADY_PUBLISHED",
                publisherSlug: slug,
                dnaCategory: body.category,
                productSku: input.productSku,
              },
              ipAddress,
              userAgent,
            },
            tx
          );
          skipped += 1;
          continue;
        }

        try {
          await tx.publisherItem.upsert({
            where: { tenantId_rowHash: { tenantId, rowHash } },
            create: {
              tenantId,
              publisherSlug: slug,
              supplierKey: row.supplierKey,
              productId: row.productId,
              productSku: row.productSku,
              dnaCategory: row.dnaCategory,
              productCategory: row.productCategory,
              productKey,
              capacity: row.capacity,
              cost: row.cost,
              etaCleared: row.etaCleared,
              rowHash,
              // Server-derived; unique per (tenantId, dnaCategory, productKey).
              offerSerial: row.offerSerial,
            },
            update: {},
          });
          created += 1;
          await appendAuditEntry(
            {
              entityName: "PRODUCT",
              entityId: rowHash,
              actionType: "CREATED",
              tenantId,
              actorId: actor.id,
              actorRole: actor.platformRole,
              changes: {
                event: "SOLVER_MATRIX_ROW_ACCEPTED",
                publisherSlug: slug,
                dnaCategory: body.category,
                productSku: input.productSku,
                rowHash,
              },
              ipAddress,
              userAgent,
            },
            tx
          );
        } catch (error) {
          // A racing writer may win the productKey unique backstop; that is a
          // skip, never a duplicate insert.
          if (!isUniqueViolation(error)) throw error;
          await appendAuditEntry(
            {
              entityName: "PRODUCT",
              entityId: rowHash,
              actionType: "NOOP",
              tenantId,
              actorId: actor.id,
              actorRole: actor.platformRole,
              changes: {
                event: "SOLVER_MATRIX_ROW_SKIPPED",
                reason: "OFFER_SERIAL_ALREADY_PUBLISHED",
                publisherSlug: slug,
                dnaCategory: body.category,
                productSku: input.productSku,
              },
              ipAddress,
              userAgent,
            },
            tx
          );
          skipped += 1;
        }
      }
      return { created, skipped };
    });

    // `offerSerials` are deliberately not returned: they are internal-only.
    return NextResponse.json(
      { created: result.created, skipped: result.skipped },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    await appendAuditEntry({
      entityName: "PRODUCT",
      entityId: "publisher-matrix",
      actionType: "REJECTED",
      tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: {
        event: "SOLVER_MATRIX_WRITE_FAILED",
        reason: "SOLVER_MATRIX_WRITE_FAILED",
      },
      ipAddress,
      userAgent,
    }).catch(() => undefined);
    return errorResponse("PUBLISHER_MATRIX_WRITE_FAILED", 500);
  }
}

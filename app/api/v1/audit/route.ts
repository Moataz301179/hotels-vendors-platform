/**
 * Audit Log API — serves tamper-evident audit entries for the
 * authenticated tenant. Required for enterprise security reviews.
 *
 * GET /api/v1/audit — list entries (paginated, tenant-scoped)
 * GET /api/v1/audit/export — tamper-evident export (chain hash included)
 */

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success, error, validateQuery } from "@/lib/api-utils";
import { z } from "zod";
import { verifyAuditChain, exportAuditLog } from "@/lib/audit/tamper-proof";

const ListQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(500).default(50),
  cursor: z.string().optional(),
  entityName: z.string().optional(),
  entityId: z.string().optional(),
  actionType: z.string().optional(),
  userId: z.string().optional(),
});

/**
 * List audit log entries for the authenticated tenant.
 * Ordered by createdAt DESC (most recent first).
 */
export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "audit:read");

  const query = validateQuery(ListQuerySchema, request.nextUrl.searchParams);
  const { limit, cursor, entityName, entityId, actionType, userId } = query;

  const where: Record<string, unknown> = { tenantId: auth.tenantId };
  if (entityName) where.entityName = entityName;
  if (entityId) where.entityId = entityId;
  if (actionType) where.actionType = actionType;
  if (userId) where.actorId = userId;

  const entries = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    cursor: cursor ? { id: cursor } : undefined,
    select: {
      id: true,
      entityName: true,
      entityId: true,
      actionType: true,
      actorId: true,
      actorRole: true,
      changes: true,
      ipAddress: true,
      userAgent: true,
      createdAt: true,
      hash: true,
    },
  });

  const hasMore = entries.length > limit;
  const items = hasMore ? entries.slice(0, limit) : entries;

  return success({
    entries: items,
    nextCursor: hasMore ? items[items.length - 1].id : null,
    totalApproximate: await prisma.auditLog.count({ where }),
  });
});

/**
 * Export a tamper-evident audit log slice.
 * Returns entries + chain hash + verification status.
 * Suitable for external audit / compliance submission.
 */
export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "audit:read");

  const body = await request.json();
  const { startDate, endDate, entityName, entityId } = body as {
    startDate?: string;
    endDate?: string;
    entityName?: string;
    entityId?: string;
  };

  const exportResult = await exportAuditLog({
    startDate: startDate ? new Date(startDate) : undefined,
    endDate: endDate ? new Date(endDate) : undefined,
    entityName,
    entityId,
  });

  // Also verify the full chain for this tenant
  const tenantWhere = { tenantId: auth.tenantId };
  const tenantEntries = await prisma.auditLog.findMany({
    where: tenantWhere,
    orderBy: { createdAt: "asc" },
  });

  // Compute a tenant-scoped verification (subset of full chain)
  const { createHash } = await import("crypto");
  let tenantChainValid = true;
  let previousHash = "genesis";
  for (const entry of tenantEntries) {
    const payload = JSON.stringify({
      id: entry.id,
      entityName: entry.entityName,
      entityId: entry.entityId,
      actionType: entry.actionType,
      actorId: entry.actorId,
      actorRole: entry.actorRole,
      changes: entry.changes,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      createdAt: entry.createdAt.toISOString(),
      previousHash,
    });
    const expected = createHash("sha256").update(payload).digest("hex");
    if (entry.hash !== expected) {
      tenantChainValid = false;
      break;
    }
    previousHash = entry.hash;
  }

  return success({
    entries: exportResult.entries,
    chainHash: exportResult.chainHash,
    verified: exportResult.verified,
    tenantChainValid,
    tenantEntryCount: tenantEntries.length,
    exportedAt: new Date().toISOString(),
  });
});

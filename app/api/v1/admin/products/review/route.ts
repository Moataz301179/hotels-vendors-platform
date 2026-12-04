import { requireActiveEligibility } from "@/lib/auth/eligibility";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success, validateQuery } from "@/lib/api-utils";
import { z } from "zod";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

const QuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  status: z.enum(["DRAFT", "PENDING_REVIEW", "ACTIVE", "INACTIVE", "OUT_OF_STOCK", "DISCONTINUED"]).optional(),
});

export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "product:publish");
  const query = validateQuery(QuerySchema, request.nextUrl.searchParams);
  const where: Record<string, unknown> = {};
  if (auth.platformRole !== "ADMIN") where.tenantId = auth.tenantId;
  if (query.status) where.status = query.status;
  else where.status = { in: ["DRAFT", "PENDING_REVIEW"] };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      include: { supplier: { select: { id: true, name: true, tenantId: true } } },
    }),
    prisma.product.count({ where }),
  ]);
  return success({ products, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } });
}, { rateLimit: "api" });

const ActionSchema = z.object({
  productId: z.string().min(1),
  action: z.enum(["APPROVE_PUBLISH", "REJECT", "UNPUBLISH"]),
  reason: z.string().max(500).optional(),
});

export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "product:publish");
  await requirePermission(auth, "catalog:review");
  if (auth.platformRole !== "ADMIN") return Response.json({ success: false, error: "Admin required" }, { status: 403 });
  const body = ActionSchema.parse(await request.json());

  const existing = await prisma.product.findUnique({ where: { id: body.productId } });
  if (!existing) return Response.json({ success: false, error: "Product not found" }, { status: 404 });

  const data: Record<string, unknown> = {};
  if (body.action === "APPROVE_PUBLISH") {
    Object.assign(data, { status: "ACTIVE", isPublicReady: true, publicationStatus: "PUBLISHED", publishedAt: new Date() });
  } else if (body.action === "REJECT") {
    Object.assign(data, { status: "DRAFT", isPublicReady: false, publicationStatus: "REJECTED", publishedAt: null });
  } else if (body.action === "UNPUBLISH") {
    Object.assign(data, { status: "INACTIVE", isPublicReady: false, publicationStatus: "UNPUBLISHED", publishedAt: null });
  }

  const product = await prisma.product.update({ where: { id: body.productId }, data });
  await appendAuditEntry({
    tenantId: existing.tenantId,
    entityName: "PRODUCT",
    entityId: existing.id,
    actionType: "UPDATE",
    actorId: auth.userId,
    changes: { action: body.action, reason: body.reason, before: { status: existing.status, isPublicReady: (existing as unknown as {isPublicReady?:boolean}).isPublicReady }, after: { status: product.status, isPublicReady: (product as unknown as {isPublicReady?:boolean}).isPublicReady } },
  });
  return success({ product });
}, { rateLimit: "api" });

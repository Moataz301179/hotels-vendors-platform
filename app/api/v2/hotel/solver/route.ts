import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { allocateWithMLP } from "@/lib/solver/mlp-allocator";

const Schema = z.object({ sku: z.string().optional(), productName: z.string().optional(), quantity: z.number().int().positive(), maxUnitPrice: z.number().positive().optional() });

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) return NextResponse.json({ error: "HOTEL_ROLE_REQUIRED" }, { status: 403 });
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:create"); }
  catch (error) { if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_CREATE_PERMISSION_REQUIRED" }, { status: 403 }); throw error; }
  const body = Schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const products = await prisma.product.findMany({
    where: { tenantId: actor.tenantId, status: "ACTIVE", isPublicReady: true, publicationStatus: "PUBLISHED", deletedAt: null, ...(body.data.sku ? { sku: body.data.sku } : {}), ...(body.data.productName ? { name: { contains: body.data.productName, mode: "insensitive" as const } } : {}) },
    include: { supplier: { select: { id: true, name: true } } },
    take: 25,
  });
  const candidates = products.map((p) => ({ supplierId: p.supplierId, supplierName: p.supplier?.name || "Supplier", unitPrice: Number(p.unitPrice || 0), leadTimeDays: p.leadTimeDays || 2, reliability: 0.8, availableQty: Number(p.stockQuantity || 0) }));
  const result = allocateWithMLP({ sku: body.data.sku || body.data.productName || "item", quantity: body.data.quantity, maxUnitPrice: body.data.maxUnitPrice }, candidates);
  return NextResponse.json({ input: body.data, ...result, candidates: candidates.length });
}

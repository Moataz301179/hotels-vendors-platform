import { NextResponse } from 'next/server';
import { getActor } from '@/lib/v2-auth';
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from '@/lib/auth/rbac';
import { prisma } from '@/lib/prisma';
import { buildPlanningRecommendations } from '@/lib/planning/recommendations';

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') {
    try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; }
  }
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, 'order:read'); }
  catch (error) { if (error instanceof PermissionDeniedError) return NextResponse.json({ error: 'PERMISSION_DENIED' }, { status: 403 }); throw error; }

  const products = await prisma.product.findMany({
    where: { tenantId: actor.tenantId, deletedAt: null },
    select: { sku: true, name: true, stockQuantity: true, reorderPoint: true, updatedAt: true },
    take: 200,
  }).catch(() => []);

  const now = Date.now();
  const recommendations = buildPlanningRecommendations({
    items: products.map(p => ({
      sku: p.sku,
      name: p.name,
      onHand: p.stockQuantity ?? 0,
      parLevel: Math.max(p.reorderPoint ?? 0, 1),
      avgDailyUse: Math.max(0.1, (p.reorderPoint ?? 1) / 10),
      daysSinceLastMove: Math.max(0, Math.floor((now - new Date(p.updatedAt).getTime()) / 86400000)),
      leadTimeDays: 3,
    })),
  });

  return NextResponse.json({ ...recommendations, count: recommendations.items.length });
}

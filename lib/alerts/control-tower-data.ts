import { prisma } from '@/lib/prisma';

export async function getControlTowerData() {
  const [inProgress, delivered, carriers, escalations] = await Promise.all([
    prisma.order.findMany({
      where: { deletedAt: null, status: { in: ['PENDING_APPROVAL','APPROVED','CONFIRMED','IN_TRANSIT','PARTIALLY_DELIVERED','DISPUTED'] } },
      select: { id: true, orderNumber: true, status: true, total: true, currency: true, updatedAt: true, hotel: { select: { name: true } }, supplier: { select: { name: true } }, carrierAssignments: { select: { carrierProfile: { select: { user: { select: { name: true } } } } }, take: 1, orderBy: { assignedAt: 'desc' } } },
      orderBy: { updatedAt: 'desc' }, take: 20,
    }),
    prisma.order.findMany({
      where: { deletedAt: null, status: 'DELIVERED' },
      select: { id: true, orderNumber: true, status: true, total: true, currency: true, updatedAt: true, hotel: { select: { name: true } }, supplier: { select: { name: true } }, carrierAssignments: { select: { carrierProfile: { select: { user: { select: { name: true } } } } }, take: 1, orderBy: { assignedAt: 'desc' } } },
      orderBy: { updatedAt: 'desc' }, take: 20,
    }),
    prisma.carrierProfile.findMany({
      where: { deletedAt: null },
      select: { id: true, status: true, city: true, user: { select: { name: true, companyName: true } }, _count: { select: { orderAssignments: true } } },
      orderBy: { updatedAt: 'desc' }, take: 20,
    }).catch(() => []),
    prisma.alertEscalation.findMany({
      where: { status: 'OPEN' },
      orderBy: { detectedAt: 'desc' },
      take: 20,
    }).catch(() => []),
  ]);

  const mapOrder = (o: any) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    hotel: o.hotel?.name ?? 'Unknown hotel',
    supplier: o.supplier?.name ?? 'Unknown supplier',
    carrier: o.carrierAssignments?.[0]?.carrierProfile?.user?.name ?? null,
    updatedAt: o.updatedAt.toISOString(),
    total: o.total == null ? null : `${Number(o.total).toLocaleString()} ${o.currency}`,
  });

  const tracking = [...inProgress, ...delivered].sort((a,b)=>+new Date(b.updatedAt)-+new Date(a.updatedAt)).slice(0,20).map(mapOrder);

  return {
    generatedAt: new Date().toISOString(),
    ordersInProgress: inProgress.map(mapOrder),
    ordersDelivered: delivered.map(mapOrder),
    carriers: carriers.map((c: any) => ({
      id: c.id,
      name: c.user?.companyName || c.user?.name || 'Carrier',
      status: c.status,
      city: c.city,
      activeAssignments: c._count?.orderAssignments ?? 0,
    })),
    tracking,
    alerts: escalations.map((e: any) => ({
      id: String(e.id),
      severity: (e.escalationLevel === 'L3' ? 'critical' : e.escalationLevel === 'L2' ? 'warning' : 'action') as 'info' | 'warning' | 'critical' | 'action',
      title: `Deadline missed: ${e.eventType}`,
      detail: `Order ${e.orderId} · owner ${e.owner} · next ${e.nextStep} · overdue ${e.overdueMinutes} min`,
      href: '/orders',
    })),
  };
}

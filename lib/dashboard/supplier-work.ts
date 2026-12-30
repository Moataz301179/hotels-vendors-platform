import type { User } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getUserPermissions } from '@/lib/auth/rbac';
import { FinancialAccessDeniedError, requireFinancialAccess } from '@/lib/auth/financial-access';
import { resolvedProductEvidenceIds } from '@/lib/catalog/resolved-product-evidence';
import { orderActions } from '@/lib/v2-order-actions';

type Task = { id: string; kind: 'rfq' | 'order'; title: string; reason: string; href: string; urgent: boolean };
export type SupplierWork = { bound: boolean; commercialBlock: string | null; rfqBlock: string | null; orderBlock: string | null; items: Task[] };

async function unansweredRfqs(supplierId: string, tenantId: string): Promise<Task[]> {
  const grants = await prisma.rfqSupplierAccess.findMany({
    where: { supplierId, supplierTenantId: tenantId, revokedAt: null, respondedAt: null },
    select: { rfqId: true, hotelTenantId: true, productId: true },
  });
  if (!grants.length) return [];
  const byId = new Map(grants.map(g => [g.rfqId, g]));
  const rows = await prisma.rfqRequest.findMany({
    where: { id: { in: [...byId.keys()] }, deletedAt: null, status: { in: ['PENDING', 'QUOTED'] },
      OR: [{ responseDeadline: null }, { responseDeadline: { gt: new Date() } }] },
    select: { id: true, tenantId: true, productId: true },
    orderBy: [{ responseDeadline: 'asc' }, { id: 'asc' }],
  });
  const matched = rows.flatMap(row => {
    const grant = byId.get(row.id);
    const productId = grant?.productId ?? row.productId;
    return grant?.hotelTenantId === row.tenantId && productId ? [{ id: row.id, productId }] : [];
  });
  const products = await prisma.product.findMany({
    where: { id: { in: matched.map(row => row.productId) }, supplierId, status: 'ACTIVE', deletedAt: null, source: { not: 'FIXTURE' } },
    select: { id: true, sourceKey: true },
  });
  const eligible = await resolvedProductEvidenceIds(prisma, products);
  return matched.filter(row => eligible.has(row.productId)).map(row => ({
    id: row.id, kind: 'rfq', title: 'RFQ-' + row.id.slice(-8).toUpperCase(), reason: 'Prepare response',
    href: '/suppliers?rfq=' + encodeURIComponent(row.id) + '#vendor-rfq-title', urgent: false,
  }));
}

export async function supplierWork(user: User): Promise<SupplierWork> {
  const supplier = user.supplierId && await prisma.supplier.findFirst({
    where: { id: user.supplierId, tenantId: user.tenantId, deletedAt: null }, select: { id: true },
  });
  if (!supplier) {
    const reason = 'Complete your supplier profile to link this account.';
    return { bound: false, commercialBlock: reason, rfqBlock: reason, orderBlock: reason, items: [] };
  }
  const permissions = await getUserPermissions({ userId: user.id, tenantId: user.tenantId, platformRole: user.platformRole });
  let commercialBlock: string | null = null;
  try { await requireFinancialAccess(user); }
  catch (error) {
    if (!(error instanceof FinancialAccessDeniedError)) throw error;
    commercialBlock = error.code === 'PROFILE_IDENTIFIERS_REQUIRED'
      ? 'Complete the commercial registration on your account.'
      : 'Commercial submissions require a verified supplier and verified tax details.';
  }
  const read = permissions.includes('order:read');
  const confirm = permissions.includes('order:confirm');
  const dispatch = permissions.includes('order:update');
  const rfqBlock = commercialBlock ?? (read && permissions.includes('quote:submit') ? null : 'Your role needs order reading and quote submission permissions.');
  const orderBlock = read && (confirm || dispatch) ? null : 'Your role needs order reading and fulfilment permissions.';
  const [rfqs, orders] = await Promise.all([
    rfqBlock ? [] : unansweredRfqs(supplier.id, user.tenantId),
    orderBlock ? [] : prisma.order.findMany({
      where: { supplierId: supplier.id, deletedAt: null, status: { in: ['APPROVED', 'CONFIRMED'] } },
      select: { id: true, status: true, supplierId: true, tenantId: true, paymentGuaranteed: true, hotelId: true, orderNumber: true,
        invoices: { where: { deletedAt: null, etaStatus: 'ACCEPTED', etaUuid: { not: null }, digitalSignature: { not: null } }, select: { tenantId: true } } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
  ]);
  const items: Task[] = [...rfqs];
  for (const order of orders) {
    const [action] = orderActions(user, order);
    if (action === 'IN_TRANSIT' && (!order.hotelId || !order.invoices.some(invoice => invoice.tenantId === order.tenantId))) continue;
    if (!(action === 'SUPPLIER_ACCEPTED' && confirm || action === 'IN_TRANSIT' && dispatch)) continue;
    items.push({ id: order.id, kind: 'order', title: order.orderNumber,
      reason: action === 'IN_TRANSIT' ? 'Record dispatch' : 'Accept order',
      href: '/orders?order=' + encodeURIComponent(order.id), urgent: false });
  }
  return { bound: true, commercialBlock, rfqBlock, orderBlock, items };
}

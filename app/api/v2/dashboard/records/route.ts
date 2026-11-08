import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';

/**
 * Role-specific operational records for the workspace "Today" surface.
 *
 * The dashboard metrics route answers "how much"; this route answers "which
 * records" — the dense, scannable table a operator actually works from. Every
 * query is tenant-scoped (G1) and every row links to the record it names.
 *
 * Scope rule mirrors `app/api/v2/dashboard/route.ts`: supplier identities are
 * never a substitute for tenant scope, so a supplier is always constrained by
 * `tenantId` as well as `supplierId`.
 */

const money = (value: unknown): string => {
  const n = value == null ? 0 : Number(value);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-EG', { maximumFractionDigits: 2 }).format(n);
};

const pluralize = (count: number, unit: string): string => `${count} ${unit}${count === 1 ? '' : 's'}`;

const date = (value: Date | string | null | undefined): string => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

type Cell = { value: string; tone?: 'default' | 'muted' | 'urgent' };
type Row = { id: string; href: string; cells: Cell[] };
type Section = { key: string; title: string; columns: string[]; rows: Row[]; empty: string };

const URGENT_STATUSES = new Set(['DISPUTED', 'FAILED', 'OVERDUE', 'REJECTED']);

function statusCell(status: string): Cell {
  const tone: Cell['tone'] = URGENT_STATUSES.has(status) ? 'urgent' : 'default';
  return { value: status.replaceAll('_', ' ').toLowerCase(), tone };
}

export async function GET() {
  const user = await getActor();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

  const role = user.platformRole;
  const supplierScope = { supplierId: user.supplierId || '__unassigned__', tenantId: user.tenantId };
  const tenantScope = { tenantId: user.tenantId };
  const sections: Section[] = [];

  if (role === 'HOTEL') {
    const [orders, rfqs, quotes] = await Promise.all([
      prisma.order.findMany({
        where: { ...tenantScope, deletedAt: null },
        select: { id: true, orderNumber: true, status: true, total: true, currency: true, createdAt: true, estimatedDelivery: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      prisma.rfqRequest.findMany({
        where: { ...tenantScope, deletedAt: null },
        select: { id: true, itemName: true, status: true, requestedQty: true, unitOfMeasure: true, responseDeadline: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      prisma.procurementQuote.findMany({
        where: { ...tenantScope, deletedAt: null },
        select: { id: true, unitPrice: true, quantity: true, currency: true, validUntil: true, status: true, supplier: { select: { name: true } } },
        orderBy: { submittedAt: 'desc' },
        take: 25,
      }),
    ]);

    sections.push({
      key: 'orders',
      title: 'Purchase orders',
      columns: ['Order', 'Status', 'Total', 'Delivery', 'Opened'],
      empty: 'No purchase orders recorded yet. Approved sourcing work appears here.',
      rows: orders.map((o) => ({
        id: o.id,
        href: '/orders',
        cells: [
          { value: o.orderNumber },
          statusCell(o.status),
          { value: `${money(o.total)} ${o.currency}`, tone: 'muted' },
          { value: o.estimatedDelivery ? date(o.estimatedDelivery) : '—', tone: 'muted' },
          { value: date(o.createdAt), tone: 'muted' },
        ],
      })),
    });

    sections.push({
      key: 'rfqs',
      title: 'Sourcing requests',
      columns: ['Requirement', 'Status', 'Quantity', 'Response window', 'Raised'],
      empty: 'No sourcing requests yet. Requirements raised from the catalogue appear here.',
      rows: rfqs.map((r) => ({
        id: r.id,
        href: '/workspace/marketplace',
        cells: [
          { value: r.itemName ?? 'Untitled requirement' },
          statusCell(r.status),
          { value: `${r.requestedQty} ${r.unitOfMeasure ?? 'units'}`, tone: 'muted' },
          { value: r.responseDeadline ? date(r.responseDeadline) : '—', tone: 'muted' },
          { value: date(r.createdAt), tone: 'muted' },
        ],
      })),
    });

    sections.push({
      key: 'quotes',
      title: 'Responses to compare',
      columns: ['Vendor', 'Unit price', 'Quantity', 'Valid until', 'State'],
      empty: 'No vendor responses recorded yet. Submitted terms appear here for comparison.',
      rows: quotes.map((q) => ({
        id: q.id,
        href: '/workspace/marketplace',
        cells: [
          { value: q.supplier?.name ?? 'Vendor' },
          { value: `${money(q.unitPrice)} ${q.currency}` },
          { value: String(q.quantity), tone: 'muted' },
          { value: q.validUntil ? date(q.validUntil) : '—', tone: 'muted' },
          statusCell(q.status),
        ],
      })),
    });
  }

  if (role === 'SUPPLIER') {
    const [orders, products, rfqs] = await Promise.all([
      prisma.order.findMany({
        where: { ...supplierScope, deletedAt: null },
        select: { id: true, orderNumber: true, status: true, total: true, currency: true, deliveryDate: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      prisma.product.findMany({
        where: { ...supplierScope, deletedAt: null },
        select: { id: true, name: true, sku: true, stockQuantity: true, status: true, unitOfMeasure: true, unitPrice: true, currency: true },
        orderBy: { updatedAt: 'desc' },
        take: 25,
      }),
      prisma.rfqRequest.findMany({
        where: { ...supplierScope, deletedAt: null },
        select: { id: true, itemName: true, status: true, requestedQty: true, unitOfMeasure: true, responseDeadline: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ]);

    sections.push({
      key: 'orders',
      title: 'Orders to fulfil',
      columns: ['Order', 'Status', 'Total', 'Delivery date'],
      empty: 'No orders are assigned to your organization yet.',
      rows: orders.map((o) => ({
        id: o.id,
        href: '/orders',
        cells: [
          { value: o.orderNumber },
          statusCell(o.status),
          { value: `${money(o.total)} ${o.currency}`, tone: 'muted' },
          { value: o.deliveryDate ? date(o.deliveryDate) : '—', tone: 'muted' },
        ],
      })),
    });

    sections.push({
      key: 'products',
      title: 'Catalogue products',
      columns: ['Product', 'SKU', 'Stock', 'Unit price', 'State'],
      empty: 'No catalogue products recorded yet. Products you submit for review appear here.',
      rows: products.map((p) => ({
        id: p.id,
        href: '/suppliers',
        cells: [
          { value: p.name },
          { value: p.sku, tone: 'muted' },
          { value: `${p.stockQuantity} ${p.unitOfMeasure}`, tone: p.stockQuantity === 0 ? 'urgent' : 'muted' },
          { value: p.unitPrice == null ? '—' : `${money(p.unitPrice)} ${p.currency}`, tone: 'muted' },
          statusCell(p.status),
        ],
      })),
    });

    sections.push({
      key: 'rfqs',
      title: 'Assigned sourcing requests',
      columns: ['Requirement', 'Status', 'Quantity', 'Response window'],
      empty: 'No sourcing requests are assigned to your organization yet.',
      rows: rfqs.map((r) => ({
        id: r.id,
        href: '/suppliers',
        cells: [
          { value: r.itemName ?? 'Untitled requirement' },
          statusCell(r.status),
          { value: pluralize(r.requestedQty, r.unitOfMeasure ?? 'unit'), tone: 'muted' },
          { value: r.responseDeadline ? date(r.responseDeadline) : '—', tone: 'muted' },
        ],
      })),
    });
  }

  if (role === 'SHIPPING') {
    const shipments = await prisma.shipment.findMany({
      where: { ...tenantScope, deletedAt: null },
      select: { id: true, corridor: true, status: true, orderCount: true, truckType: true, estimatedArrival: true, originHub: true, destinationHub: true },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });

    sections.push({
      key: 'shipments',
      title: 'Shipments',
      columns: ['Corridor', 'Status', 'Orders', 'Vehicle', 'Arrival'],
      empty: 'No shipments recorded for your organization yet.',
      rows: shipments.map((s) => ({
        id: s.id,
        href: '/carrier/handoff',
        cells: [
          { value: s.corridor ?? `${s.originHub ?? '—'} → ${s.destinationHub ?? '—'}` },
          statusCell(s.status),
          { value: String(s.orderCount), tone: 'muted' },
          { value: s.truckType ?? '—', tone: 'muted' },
          { value: s.estimatedArrival ? date(s.estimatedArrival) : '—', tone: 'muted' },
        ],
      })),
    });
  }

  if (role === 'FACTORING') {
    const [requests, invoices] = await Promise.all([
      prisma.factoringRequest.findMany({
        where: { ...tenantScope, deletedAt: null },
        select: { id: true, status: true, requestedAmount: true, riskTier: true, requestedAt: true, maturityDate: true },
        orderBy: { requestedAt: 'desc' },
        take: 25,
      }),
      prisma.invoice.findMany({
        where: { ...tenantScope, deletedAt: null },
        select: { id: true, invoiceNumber: true, status: true, total: true, currency: true, issueDate: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ]);

    sections.push({
      key: 'requests',
      title: 'Funding requests',
      columns: ['Request', 'Status', 'Requested', 'Risk tier', 'Maturity'],
      empty: 'No funding requests have been released to your organization yet.',
      rows: requests.map((r) => ({
        id: r.id,
        href: '/funding',
        cells: [
          { value: r.id.slice(0, 8).toUpperCase() },
          statusCell(r.status),
          { value: r.requestedAmount == null ? '—' : money(r.requestedAmount) },
          { value: r.riskTier?.replaceAll('_', ' ').toLowerCase() ?? '—', tone: 'muted' },
          { value: r.maturityDate ? date(r.maturityDate) : '—', tone: 'muted' },
        ],
      })),
    });

    sections.push({
      key: 'invoices',
      title: 'Invoices under review',
      columns: ['Invoice', 'Status', 'Amount', 'Issued'],
      empty: 'No invoices are available for review yet.',
      rows: invoices.map((i) => ({
        id: i.id,
        href: '/funding/evidence',
        cells: [
          { value: i.invoiceNumber ?? i.id.slice(0, 8).toUpperCase() },
          statusCell(i.status),
          { value: `${money(i.total)} ${i.currency}`, tone: 'muted' },
          { value: i.issueDate ? date(i.issueDate) : '—', tone: 'muted' },
        ],
      })),
    });
  }

  if (role === 'ADMIN') {
    const [tenants, orders, suppliers, audit] = await Promise.all([
      prisma.tenant.findMany({
        where: { deletedAt: null },
        select: { id: true, name: true, type: true, status: true, verificationStatus: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      prisma.order.findMany({
        where: { deletedAt: null },
        select: { id: true, orderNumber: true, status: true, total: true, currency: true, tenant: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      prisma.supplier.findMany({
        where: { deletedAt: null },
        select: { id: true, name: true, city: true, status: true, isVerified: true, tier: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      prisma.auditLog.findMany({
        where: { tenantId: user.tenantId },
        select: { id: true, entityName: true, entityId: true, actionType: true, actorRole: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ]);

    sections.push({
      key: 'tenants',
      title: 'Organizations',
      columns: ['Organization', 'Type', 'Status', 'Verification', 'Joined'],
      empty: 'No organizations are registered yet.',
      rows: tenants.map((t) => ({
        id: t.id,
        href: '/admin?mode=trust',
        cells: [
          { value: t.name },
          { value: t.type.replaceAll('_', ' ').toLowerCase(), tone: 'muted' },
          statusCell(t.status),
          { value: t.verificationStatus?.replaceAll('_', ' ').toLowerCase() ?? '—', tone: 'muted' },
          { value: date(t.createdAt), tone: 'muted' },
        ],
      })),
    });

    sections.push({
      key: 'orders',
      title: 'Network purchase orders',
      columns: ['Order', 'Organization', 'Status', 'Total'],
      empty: 'No purchase orders are recorded on the network yet.',
      rows: orders.map((o) => ({
        id: o.id,
        href: '/admin?mode=health',
        cells: [
          { value: o.orderNumber },
          { value: o.tenant?.name ?? '—', tone: 'muted' },
          statusCell(o.status),
          { value: `${money(o.total)} ${o.currency}`, tone: 'muted' },
        ],
      })),
    });

    sections.push({
      key: 'suppliers',
      title: 'Vendor network',
      columns: ['Vendor', 'City', 'Status', 'Verified', 'Tier'],
      empty: 'No vendors are registered yet.',
      rows: suppliers.map((s) => ({
        id: s.id,
        href: '/admin?mode=trust',
        cells: [
          { value: s.name },
          { value: s.city ?? '—', tone: 'muted' },
          statusCell(s.status),
          { value: s.isVerified ? 'verified' : 'unverified', tone: s.isVerified ? 'default' : 'urgent' },
          { value: s.tier?.replaceAll('_', ' ').toLowerCase() ?? '—', tone: 'muted' },
        ],
      })),
    });

    sections.push({
      key: 'audit',
      title: 'Recent audit activity',
      columns: ['Record', 'Action', 'Actor role', 'When'],
      empty: 'No audit activity is recorded for your organization yet.',
      rows: audit.map((a) => ({
        id: a.id,
        href: '/audit',
        cells: [
          { value: a.entityName?.replaceAll('_', ' ').toLowerCase() ?? a.entityId?.slice(0, 8) ?? 'record' },
          { value: a.actionType?.replaceAll('_', ' ').toLowerCase() ?? '—', tone: 'muted' },
          { value: a.actorRole?.replaceAll('_', ' ').toLowerCase() ?? '—', tone: 'muted' },
          { value: date(a.createdAt), tone: 'muted' },
        ],
      })),
    });
  }

  return NextResponse.json({ role, sections });
}

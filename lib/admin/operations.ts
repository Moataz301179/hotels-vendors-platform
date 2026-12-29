import { OrderStatus, UserStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";
import { getPublicCatalogueCounts } from "@/lib/catalog/public-counts";

/**
 * Administrator operations read model.
 *
 * The admin desk could see money (invoices, payments, fees) and governance
 * (queues, audit), but not the transaction flow: how many orders exist, what
 * they were, when they moved, what came back, and who is in the system. This
 * module answers those questions from records that already exist.
 *
 * Boundaries, enforced here rather than in the UI:
 * - G1 tenant isolation stays intact. Order and return reads are limited to
 *   the hotel tenants a platform administrator actually manages, resolved by
 *   `managedHotelTenants`. There is no unscoped `findMany`.
 * - G2 authorization is the caller's job: every route that imports this must
 *   have already refused a non-ADMIN actor.
 * - Nothing is derived, estimated or synthesised. A count of zero means the
 *   record does not exist.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export type AdminOperationsScope = { tenantIds: string[]; tenants: Array<{ id: string; name: string }> } | null;

/** The hotel tenants this administrator governs, or null when the actor is not a platform tenant. */
export async function operationsScope(adminTenantId: string): Promise<AdminOperationsScope> {
  const tenants = await managedHotelTenants(adminTenantId);
  if (!tenants) return null;
  return { tenants, tenantIds: tenants.map((tenant) => tenant.id) };
}

const numeric = (value: unknown) => Number(value ?? 0);

/** A filter must be a real enum member; anything else is ignored, never passed to the query. */
const asOrderStatus = (value?: string) =>
  value && (Object.values(OrderStatus) as string[]).includes(value) ? (value as OrderStatus) : undefined;
const asUserStatus = (value?: string) =>
  value && (Object.values(UserStatus) as string[]).includes(value) ? (value as UserStatus) : undefined;

export async function operationsSummary(adminTenantId: string) {
  const scope = await operationsScope(adminTenantId);
  if (!scope) return null;
  const since = new Date(Date.now() - 30 * DAY_MS);
  const tenantFilter = { tenantId: { in: scope.tenantIds }, deletedAt: null } as const;

  const [orderStatusRows, ordersTotal, ordersLast30, returnStatusRows, userStatusRows, usersLast30, managedUsers] =
    await Promise.all([
      prisma.order.groupBy({
        by: ["status"],
        where: tenantFilter,
        _count: { _all: true },
        _sum: { total: true },
      }),
      prisma.order.count({ where: tenantFilter }),
      prisma.order.count({ where: { ...tenantFilter, createdAt: { gte: since } } }),
      prisma.returnRequest.groupBy({
        by: ["status"],
        where: { tenantId: { in: scope.tenantIds } },
        _count: { _all: true },
      }),
      prisma.user.groupBy({
        by: ["status"],
        where: { tenantId: { in: scope.tenantIds }, deletedAt: null },
        _count: { _all: true },
      }),
      prisma.user.count({ where: { tenantId: { in: scope.tenantIds }, deletedAt: null, createdAt: { gte: since } } }),
      prisma.user.count({ where: { tenantId: { in: scope.tenantIds }, deletedAt: null } }),
    ]);

  return {
    tenants: scope.tenants,
    orders: {
      total: ordersTotal,
      last30Days: ordersLast30,
      byStatus: orderStatusRows.map((row) => ({
        status: row.status,
        count: row._count._all,
        value: numeric(row._sum.total),
      })),
      value: orderStatusRows.reduce((sum, row) => sum + numeric(row._sum.total), 0),
    },
    returns: {
      total: returnStatusRows.reduce((sum, row) => sum + row._count._all, 0),
      byStatus: returnStatusRows.map((row) => ({ status: row.status, count: row._count._all })),
    },
    users: {
      total: managedUsers,
      last30Days: usersLast30,
      byStatus: userStatusRows.map((row) => ({ status: row.status, count: row._count._all })),
    },
  };
}

/**
 * The operator's morning screen.
 *
 * A B2B platform has to answer, in one place: how many suppliers exist and how
 * many are verified, what is waiting for a human decision, what has failed,
 * what demand is open, what came back, and how much activity the network is
 * carrying. Every figure is a count over records the platform already holds —
 * an empty platform reports zeros, never a placeholder.
 */
export async function operationsMonitor(adminTenantId: string) {
  const scope = await operationsScope(adminTenantId);
  if (!scope) return null;
  const tenantIds = scope.tenantIds;
  const since24h = new Date(Date.now() - DAY_MS);
  const scoped = { tenantId: { in: tenantIds } } as const;
  // Register figures come from the catalogue of record and the supplier
  // registry (the same source as /api/v1/public-counts), never from the
  // operational Product/Supplier tables — those hold only workspace activity
  // and reported 39/17 against a register of 2,943/326 (owner report
  // 2026-12-29; see docs/design/homepage-audit.md "Evidence counts correction").
  const registry = getPublicCatalogueCounts();
  // Seven day buckets for the desk's activity pulse — real order and audit
  // counts per day, oldest first. No synthetic curve.
  const dayStarts = Array.from({ length: 7 }, (_, index) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (6 - index));
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start, end };
  });

  const [
    hotelsTotal,
    suppliersTotal,
    suppliersVerified,
    suppliersPending,
    suppliersSuspended,
    productsPendingReview,
    productsActive,
    ordersTotal,
    ordersLast24h,
    ordersDelivered,
    ordersWaitingApproval,
    requestsOpen,
    requestsQuoted,
    returnsOpen,
    etaPending,
    etaFailed,
    usersActive,
    usersPending,
    usersSuspended,
    auditLast24h,
  ] = await Promise.all([
    prisma.tenant.count({ where: { type: "HOTEL_GROUP", deletedAt: null } }),
    prisma.supplier.count({ where: { deletedAt: null } }),
    prisma.supplier.count({ where: { deletedAt: null, isVerified: true, status: "ACTIVE" } }),
    prisma.supplier.count({ where: { deletedAt: null, status: "PENDING" } }),
    prisma.supplier.count({ where: { deletedAt: null, status: "SUSPENDED" } }),
    prisma.product.count({
      where: { deletedAt: null, source: "MANUAL", sourceProvider: "SUPPLIER_SUBMISSION", status: "INACTIVE" },
    }),
    prisma.product.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    prisma.order.count({ where: { ...scoped, deletedAt: null } }),
    prisma.order.count({ where: { ...scoped, deletedAt: null, createdAt: { gte: since24h } } }),
    prisma.order.count({ where: { ...scoped, deletedAt: null, status: "DELIVERED" } }),
    prisma.order.count({ where: { ...scoped, deletedAt: null, status: "PENDING_APPROVAL" } }),
    prisma.rfqRequest.count({ where: { ...scoped, status: "PENDING" } }),
    prisma.rfqRequest.count({ where: { ...scoped, status: "QUOTED" } }),
    prisma.returnRequest.count({
      where: { ...scoped, status: { in: ["REQUESTED", "APPROVED", "PICKED_UP"] } },
    }),
    prisma.etaDeadLetterJob.count({ where: { ...scoped, status: { in: ["PENDING", "RETRYING"] } } }),
    prisma.etaDeadLetterJob.count({ where: { ...scoped, status: "FAILED" } }),
    prisma.user.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    prisma.user.count({ where: { deletedAt: null, status: "PENDING_VERIFICATION" } }),
    prisma.user.count({ where: { deletedAt: null, status: "SUSPENDED" } }),
    prisma.auditLog.count({ where: { ...scoped, createdAt: { gte: since24h } } }),
  ]);

  const [orderSeries, auditSeries] = await Promise.all([
    Promise.all(dayStarts.map(({ start, end }) =>
      prisma.order.count({ where: { ...scoped, deletedAt: null, createdAt: { gte: start, lt: end } } }))),
    Promise.all(dayStarts.map(({ start, end }) =>
      prisma.auditLog.count({ where: { ...scoped, createdAt: { gte: start, lt: end } } }))),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    hotels: { total: hotelsTotal },
    registry: {
      products: registry.products,
      suppliers: registry.registrySuppliers,
      suppliersWithCatalogue: registry.suppliersWithCatalogueRows,
      areas: registry.areas,
      furniture: registry.groupCounts.Furniture ?? 0,
      tableware: registry.groupCounts.Tableware ?? 0,
      foodAndBeverage: registry.foodAndBeverage,
      produceSharePercent: registry.produceSharePercent,
      readAt: registry.readAt,
    },
    suppliers: {
      total: suppliersTotal,
      verified: suppliersVerified,
      pending: suppliersPending,
      suspended: suppliersSuspended,
    },
    catalog: { pendingReview: productsPendingReview, active: productsActive },
    orders: { total: ordersTotal, last24h: ordersLast24h, delivered: ordersDelivered },
    approvals: { waiting: ordersWaitingApproval },
    requests: { open: requestsOpen, quoted: requestsQuoted },
    returns: { open: returnsOpen },
    errors: { etaRetrying: etaPending, etaFailed },
    accounts: { active: usersActive, pending: usersPending, suspended: usersSuspended },
    activity: { last24h: auditLast24h, auditSeries, orderSeries },
  };
}

export type AdminOrderRow = {
  id: string;
  orderNumber: string;
  status: string;
  currency: string;
  total: number | null;
  createdAt: string;
  estimatedDelivery: string | null;
  hotel: string | null;
  supplier: string | null;
  tenant: string | null;
  lastEventAt: string | null;
  lastEvent: string | null;
};

export async function operationsOrders(
  adminTenantId: string,
  filters: { query?: string; status?: string } = {},
): Promise<{ orders: AdminOrderRow[]; tenants: Array<{ id: string; name: string }> } | null> {
  const scope = await operationsScope(adminTenantId);
  if (!scope) return null;

  const query = filters.query?.trim();
  const status = asOrderStatus(filters.status);
  const orders = await prisma.order.findMany({
    where: {
      tenantId: { in: scope.tenantIds },
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(query ? { orderNumber: { contains: query, mode: "insensitive" as const } } : {}),
    },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      currency: true,
      total: true,
      createdAt: true,
      estimatedDelivery: true,
      hotel: { select: { name: true } },
      supplier: { select: { name: true } },
      tenant: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  // Tracking: the most recent recorded event per order. This is the audit
  // trail the platform already writes on every transition — not a new feed.
  const events = orders.length
    ? await prisma.auditLog.findMany({
        where: { entityName: "ORDER", entityId: { in: orders.map((order) => order.id) } },
        select: { entityId: true, actionType: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      })
    : [];
  const latest = new Map<string, { actionType: string | null; createdAt: Date }>();
  for (const event of events) {
    if (!latest.has(event.entityId)) latest.set(event.entityId, event);
  }

  return {
    tenants: scope.tenants,
    orders: orders.map((order) => {
      const event = latest.get(order.id);
      return {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        currency: order.currency,
        total: order.total === null ? null : numeric(order.total),
        createdAt: order.createdAt.toISOString(),
        estimatedDelivery: order.estimatedDelivery ? order.estimatedDelivery.toISOString() : null,
        hotel: order.hotel?.name ?? null,
        supplier: order.supplier?.name ?? null,
        tenant: order.tenant?.name ?? null,
        lastEventAt: event ? event.createdAt.toISOString() : null,
        lastEvent: event?.actionType ?? null,
      };
    }),
  };
}

export async function operationsReturns(adminTenantId: string) {
  const scope = await operationsScope(adminTenantId);
  if (!scope) return null;

  const rows = await prisma.returnRequest.findMany({
    where: { tenantId: { in: scope.tenantIds } },
    select: {
      id: true,
      orderId: true,
      reason: true,
      status: true,
      requestedQty: true,
      approvedQty: true,
      amount: true,
      createdAt: true,
      resolvedAt: true,
      Order: { select: { orderNumber: true, tenant: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return {
    tenants: scope.tenants,
    returns: rows.map((row) => ({
      id: row.id,
      orderId: row.orderId,
      orderNumber: row.Order?.orderNumber ?? null,
      tenant: row.Order?.tenant?.name ?? null,
      reason: row.reason,
      status: row.status,
      requestedQty: row.requestedQty,
      approvedQty: row.approvedQty,
      amount: numeric(row.amount),
      createdAt: row.createdAt.toISOString(),
      resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    })),
  };
}

/**
 * Every user across the platform, with the status the account actually holds.
 * A platform administrator governs accounts in every organization, so this
 * read is intentionally platform-wide — but it selects identity and state
 * only, never commercial records.
 */
export async function operationsUsers(filters: { query?: string; status?: string } = {}) {
  const query = filters.query?.trim();
  const status = asUserStatus(filters.status);
  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(query
        ? {
            OR: [
              { email: { contains: query, mode: "insensitive" as const } },
              { name: { contains: query, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      platformRole: true,
      role: true,
      status: true,
      createdAt: true,
      lastActive: true,
      emailVerifiedAt: true,
      tenant: { select: { name: true, type: true } },
    },
    orderBy: [{ createdAt: "desc" }],
    take: 200,
  });

  return {
    users: users.map((user) => ({
      id: user.id,
      email: user.email,
      name: user.name,
      platformRole: user.platformRole,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt.toISOString(),
      lastActive: user.lastActive ? user.lastActive.toISOString() : null,
      emailVerified: Boolean(user.emailVerifiedAt),
      tenant: user.tenant?.name ?? null,
      tenantType: user.tenant?.type ?? null,
    })),
  };
}

/** Recorded events for one order, oldest first — the delivery/approval timeline. */
export async function operationsOrderActivity(adminTenantId: string, orderId: string) {
  const scope = await operationsScope(adminTenantId);
  if (!scope) return null;

  const order = await prisma.order.findFirst({
    where: { id: orderId, tenantId: { in: scope.tenantIds }, deletedAt: null },
    select: { id: true, orderNumber: true, tenantId: true },
  });
  if (!order) return null;

  const [events, receipts] = await Promise.all([
    prisma.auditLog.findMany({
      where: { entityName: "ORDER", entityId: order.id },
      select: { id: true, actionType: true, actorRole: true, createdAt: true, hash: true },
      orderBy: { createdAt: "asc" },
      take: 200,
    }),
    prisma.goodsReceiptNote.findMany({
      where: { orderId: order.id, deletedAt: null },
      select: { grnNumber: true, status: true, receivedAt: true, inspectedAt: true, acceptedAt: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return {
    order: { id: order.id, orderNumber: order.orderNumber },
    events: events.map((event) => ({
      id: event.id,
      action: event.actionType,
      actorRole: event.actorRole,
      at: event.createdAt.toISOString(),
      hashed: Boolean(event.hash),
    })),
    receipts: receipts.map((receipt) => ({
      grnNumber: receipt.grnNumber,
      status: receipt.status,
      receivedAt: receipt.receivedAt ? receipt.receivedAt.toISOString() : null,
      inspectedAt: receipt.inspectedAt ? receipt.inspectedAt.toISOString() : null,
      acceptedAt: receipt.acceptedAt ? receipt.acceptedAt.toISOString() : null,
    })),
  };
}

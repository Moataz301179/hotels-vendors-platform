import { appendAuditEntry } from '@/lib/audit/tamper-proof';

/**
 * Stock a supplier recorded feeds only that supplier's own answer to a sealed
 * request. A stock row matches a product by supplier and sku. No matching row
 * means no limit, no reduction and no restore: a supplier who has not recorded
 * stock is never blocked.
 *
 * Every change to a stock row is written together with an audit entry on the
 * order in the same transaction. The restore reads those entries, so it gives
 * back only what was taken and only once.
 */
type Db = {
  product: { findFirst: (args: any) => Promise<{ sku: string } | null> };
  supplierStock: {
    findFirst: (args: any) => Promise<{ id: string; quantity: number; creditPrice: unknown; cashPrice: unknown } | null>;
    updateMany: (args: any) => Promise<{ count: number }>;
  };
  auditLog: { findMany: (args: any) => Promise<Array<{ changes: unknown }>> };
};

export type StockRow = { id: string; quantity: number; creditPrice: number | null; cashPrice: number | null };

const num = (value: unknown) => (value === null || value === undefined ? null : Number(value));

export async function stockForProduct(db: Db, args: { supplierId: string; productId: string | null | undefined }): Promise<StockRow | null> {
  if (!args.productId) return null;
  const product = await db.product.findFirst({ where: { id: args.productId, supplierId: args.supplierId, deletedAt: null }, select: { sku: true } });
  if (!product?.sku) return null;
  const row = await db.supplierStock.findFirst({
    where: { supplierId: args.supplierId, sku: product.sku, deletedAt: null },
    orderBy: { capturedAt: 'desc' },
    select: { id: true, quantity: true, creditPrice: true, cashPrice: true },
  });
  return row ? { id: row.id, quantity: row.quantity, creditPrice: num(row.creditPrice), cashPrice: num(row.cashPrice) } : null;
}

type Tx = Db & Parameters<typeof appendAuditEntry>[1];
type OrderRef = { id: string; tenantId: string; actorId: string; actorRole: string };

export async function reduceStockForOrder(tx: any, args: OrderRef & { supplierId: string; productId: string; quantity: number }): Promise<'none' | 'reduced' | 'short'> {
  const row = await stockForProduct(tx as Db, args);
  if (!row) return 'none';
  const changed = await (tx as Db).supplierStock.updateMany({ where: { id: row.id, quantity: { gte: args.quantity } }, data: { quantity: { decrement: args.quantity } } });
  if (changed.count !== 1) return 'short';
  await appendAuditEntry({ entityName: 'ORDER', entityId: args.id, actionType: 'UPDATE', tenantId: args.tenantId, actorId: args.actorId, actorRole: args.actorRole,
    changes: { event: 'STOCK_REDUCED', stockId: row.id, quantity: args.quantity } }, tx as Tx);
  return 'reduced';
}

const eventOf = (entry: { changes: unknown }) => (entry.changes && typeof entry.changes === 'object' ? (entry.changes as Record<string, unknown>) : {});

export async function restoreStockForOrder(tx: any, args: OrderRef): Promise<'none' | 'restored' | 'already'> {
  const entries = (await (tx as Db).auditLog.findMany({ where: { entityName: 'ORDER', entityId: args.id }, select: { changes: true } })).map(eventOf);
  const taken = entries.find(entry => entry.event === 'STOCK_REDUCED');
  if (!taken) return 'none';
  if (entries.some(entry => entry.event === 'STOCK_RESTORED')) return 'already';
  await (tx as Db).supplierStock.updateMany({ where: { id: String(taken.stockId) }, data: { quantity: { increment: Number(taken.quantity) } } });
  await appendAuditEntry({ entityName: 'ORDER', entityId: args.id, actionType: 'UPDATE', tenantId: args.tenantId, actorId: args.actorId, actorRole: args.actorRole,
    changes: { event: 'STOCK_RESTORED', stockId: taken.stockId, quantity: taken.quantity } }, tx as Tx);
  return 'restored';
}

import { describe, expect, it } from 'vitest';
import { runThreeWayMatch } from '@/lib/accounting/matching';
import { buildInvoiceMatchResult } from '@/lib/accounting/invoice-match-service';

describe('invoice match wiring', () => {
  it('builds persisted match/exceptions from accounting engine result', () => {
    const result = buildInvoiceMatchResult({
      tenantId: 'tenant-1',
      invoiceId: 'inv-1',
      groups: [{
        orderId: 'ord-1',
        poLines: [{ id: 'po-1', orderId: 'ord-1', productId: 'prod-1', productCategory: 'Food', quantity: 10, unitPrice: 100, deliveryDate: '2026-11-20' }],
        grnLines: [{ id: 'grn-1', grnId: 'g-1', orderItemId: 'po-1', productId: 'prod-1', orderedQuantity: 10, receivedQuantity: 9, acceptedQuantity: 9, rejectedQuantity: 1, expiryDate: '2026-12-20' }],
        invoiceLines: [{ id: 'il-1', invoiceId: 'inv-1', orderId: 'ord-1', productId: 'prod-1', quantity: 10, unitPrice: 100, expiryDate: '2026-12-20' }],
      }],
      toleranceRules: { 'tenant-1': { Food: { category: 'Food', weightTolBps: 200, countTolBps: 0, priceTolBps: 0, minExpiryDays: 0 } } },
    });
    expect(result.passed).toBe(false);
    expect(result.blockedOrders).toEqual(['ord-1']);
    expect(result.exceptions[0]).toMatchObject({ invoiceId: 'inv-1', orderId: 'ord-1', field: 'QUANTITY' });
  });
});

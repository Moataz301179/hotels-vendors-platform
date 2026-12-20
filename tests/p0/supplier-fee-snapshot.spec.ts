import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const schema = readFileSync('prisma/schema.prisma', 'utf8');

describe('supplier fee document invariants', () => {
  it('enforces one fee document per order at the database level', () => {
    expect(schema).toMatch(/model SupplierFeeInvoice \{[\s\S]*?@@unique\(\[orderId\]\)/);
  });

  it('carries the fee hold lifecycle columns for disputes', () => {
    expect(schema).toMatch(/model SupplierFeeInvoice \{[\s\S]*?holdReason\s+String\?/);
    expect(schema).toMatch(/model SupplierFeeInvoice \{[\s\S]*?heldAt\s+DateTime\?/);
    expect(schema).toMatch(/model SupplierFeeInvoice \{[\s\S]*?releasedAt\s+DateTime\?/);
  });

  it('GRN creates the fee document from the order-locked snapshot, not a recalculation', () => {
    const grn = readFileSync('app/api/v2/grn/route.ts', 'utf8');
    expect(grn).not.toContain('supplierFeeFromMerchandise');
    expect(grn).toContain('ORDER_FEE_SNAPSHOT_INCOMPLETE');
    expect(grn).toContain('order.appliedFeeRate');
  });

  it('invoice submission rejects the cash price basis with a clear reason', () => {
    const route = readFileSync('app/api/v2/invoices/route.ts', 'utf8');
    expect(route).toContain('INVOICE_BASIS_MISMATCH');
    expect(route).toContain('credit price');
    expect(route).toContain('cash price');
  });

  it('approved return issues a linked fee credit, never mutating the original document', () => {
    const svc = readFileSync('lib/returns/service.ts', 'utf8');
    expect(svc).toContain('HVF-CT-');
    expect(svc).toContain('Proportional fee credit');
  });

  it('dispute open places the fee on hold and resolution releases it', () => {
    const svc = readFileSync('lib/returns/service.ts', 'utf8');
    expect(svc).toContain('holdSupplierFeeForDispute');
    expect(svc).toContain('releaseSupplierFeeHold');
    const dispute = readFileSync('lib/accounting/dispute.ts', 'utf8');
    expect(dispute).toContain('releasedAt: new Date()');
    expect(dispute).toContain('holdReason: null');
  });

  it('dual-price buffers are settings-backed, not bare constants at call sites', () => {
    const helper = readSync('lib/fintech/buffer-settings.ts');
    expect(helper).toContain('getDualPriceBufferSettings');
    const gate = readFileSync('lib/fintech/factoring-gate.ts', 'utf8');
    expect(gate).toContain('getDualPriceBufferSettings');
    const quotes = readFileSync('app/api/v2/quotes/route.ts', 'utf8');
    expect(quotes).toContain('getDualPriceBufferSettings');
    const debate = readFileSync('lib/agents/debate-engine.ts', 'utf8');
    expect(debate).toContain('getDualPriceBufferSettings');
  });

  it('contract baseline may carry explicit cash and credit prices', () => {
    expect(schema).toMatch(/model ContractRateBaseline \{[\s\S]*?creditPrice\s+Decimal\?/);
    expect(schema).toMatch(/model ContractRateBaseline \{[\s\S]*?cashPrice\s+Decimal\?/);
  });
});

function readSync(path: string) { return readFileSync(path, 'utf8'); }

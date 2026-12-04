import { describe, it, expect } from 'vitest';
import { allocateWithMLP } from '../../lib/solver/mlp-allocator';

describe('solver allocator', () => {
  it('allocates to best scored suppliers and reports unmet qty', () => {
    const res = allocateWithMLP({ sku:'x', quantity: 10 }, [
      { supplierId:'a', supplierName:'A', unitPrice:10, leadTimeDays:1, reliability:0.9, availableQty:4 },
      { supplierId:'b', supplierName:'B', unitPrice:12, leadTimeDays:2, reliability:0.8, availableQty:20 },
    ]);
    expect(res.allocations.reduce((s,a)=>s+a.allocatedQty,0)).toBe(10);
    expect(res.unmetQty).toBe(0);
    expect(res.allocations[0].allocatedQty).toBeGreaterThan(0);
  });
});

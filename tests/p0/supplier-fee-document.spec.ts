import { describe, expect, it } from 'vitest';
import { supplierFeeFromMerchandise, SUPPLIER_PLATFORM_FEE_PERCENT } from '@/lib/procurement/order-fee';

describe('supplier fee document',()=>{
  it('uses the owner-authorized two percent of merchandise subtotal',()=>{
    expect(SUPPLIER_PLATFORM_FEE_PERCENT).toBe(2);
    expect(supplierFeeFromMerchandise('1000.49')).toEqual({base:1000.49,rate:2,amount:20.01});
  });
  it('does not include VAT or delivery because only merchandise subtotal is passed',()=>expect(supplierFeeFromMerchandise(250)).toEqual({base:250,rate:2,amount:5}));
  it('refuses an unrepresentable missing subtotal instead of recording zero',()=>expect(()=>supplierFeeFromMerchandise(null)).toThrow('MERCHANDISE_SUBTOTAL_REQUIRED'));
});

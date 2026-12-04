import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ order: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { order: { findFirst: m.order } } }));
import { verifyGuaranteeEvidence } from '@/lib/fintech/guarantee-evidence';

const args = { orderId:'order-1', tenantId:'hotel-1', method:'FACTORING' as const, referenceCode:'FUNDER-987654' };

describe('funder guarantee evidence',()=>{
  beforeEach(()=>{vi.resetAllMocks();m.order.mockResolvedValue({id:'order-1',status:'SUPPLIER_ACCEPTED',supplierAcceptedAt:new Date('2026-12-04')});});
  it('requires a concrete funder reference',async()=>expect(await verifyGuaranteeEvidence({...args,referenceCode:''})).toMatchObject({ok:false,code:'GUARANTEE_REFERENCE_REQUIRED'}));
  it('requires the supplier-accepted order state',async()=>{m.order.mockResolvedValue({id:'order-1',status:'APPROVED',supplierAcceptedAt:null});expect(await verifyGuaranteeEvidence(args)).toMatchObject({ok:false,code:'SUPPLIER_ACCEPTED_ORDER_REQUIRED'});});
  it('accepts before an ETA invoice exists',async()=>expect(await verifyGuaranteeEvidence(args)).toEqual({ok:true,etaValidated:false,referenceCode:args.referenceCode,method:'FACTORING'}));
});

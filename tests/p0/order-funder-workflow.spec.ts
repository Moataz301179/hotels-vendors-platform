import { describe, expect, it } from 'vitest';
import {
  canAdminCorrectAssignment,
  canFunderDecideAssignment,
  canHotelApproverSelectFunder,
  canSupplierAcceptOrder,
  orderStatusAfterFunderDecision,
} from '@/lib/funding/order-guarantee-workflow';
import { getTransitionGate, validateStatusTransition } from '@/lib/auth/state-machine';

const acceptedOrder = { tenantId:'hotel-tenant', supplierId:'supplier', status:'SUPPLIER_ACCEPTED', paymentGuaranteed:false, supplierAcceptedAt:new Date('2026-12-04') };
const gm = { id:'gm', platformRole:'HOTEL', role:'GM', tenantId:'hotel-tenant' };

describe('supplier-accepted funder workflow',()=>{
  it('allows an authorized hotel approver when readiness is complete',()=>expect(canHotelApproverSelectFunder(gm,acceptedOrder,'READY_TO_APPLY')).toBe(true));
  it('blocks another hotel user',()=>expect(canHotelApproverSelectFunder({...gm,role:'DEPARTMENT_HEAD'},acceptedOrder,'READY_TO_APPLY')).toBe(false));
  it('blocks incomplete financing readiness',()=>expect(canHotelApproverSelectFunder(gm,acceptedOrder,'NOT_YET')).toBe(false));
  it('blocks suppliers and admins from selecting a funder',()=>{
    expect(canHotelApproverSelectFunder({id:'s',platformRole:'SUPPLIER',role:'OWNER',tenantId:'hotel-tenant'},acceptedOrder,'READY_TO_APPLY')).toBe(false);
    expect(canHotelApproverSelectFunder({id:'a',platformRole:'ADMIN',role:'OWNER',tenantId:'hotel-tenant'},acceptedOrder,'READY_TO_APPLY')).toBe(false);
  });
  it('lets only the assigned funder decide its pending assignment',()=>{
    expect(canFunderDecideAssignment({id:'f',platformRole:'FACTORING',role:'OWNER',tenantId:'funder',factoringCompanyId:'funder-a'},{factoringCompanyId:'funder-a',status:'PENDING'})).toBe(true);
    expect(canFunderDecideAssignment({id:'f',platformRole:'FACTORING',role:'OWNER',tenantId:'funder',factoringCompanyId:'funder-a'},{factoringCompanyId:'funder-b',status:'PENDING'})).toBe(false);
  });
  it('keeps admin corrections separate from assignment or approval',()=>{
    expect(canAdminCorrectAssignment({id:'a',platformRole:'ADMIN',role:'OWNER',tenantId:'h'})).toBe(true);
    expect(canHotelApproverSelectFunder({id:'a',platformRole:'ADMIN',role:'OWNER',tenantId:'hotel-tenant'},acceptedOrder,'READY_TO_APPLY')).toBe(false);
    expect(canFunderDecideAssignment({id:'a',platformRole:'ADMIN',role:'OWNER',tenantId:'h'},{factoringCompanyId:'funder-a',status:'PENDING'})).toBe(false);
  });
  it('requires supplier acceptance before confirmation',()=>{
    expect(canSupplierAcceptOrder({id:'s',platformRole:'SUPPLIER',role:'CLERK',tenantId:'supplier',supplierId:'supplier'},{...acceptedOrder,status:'APPROVED',supplierAcceptedAt:null})).toBe(true);
    expect(validateStatusTransition('APPROVED','SUPPLIER_ACCEPTED').valid).toBe(true);
    expect(validateStatusTransition('APPROVED','CONFIRMED').valid).toBe(false);
    expect(getTransitionGate('SUPPLIER_ACCEPTED','CONFIRMED')?.requires.paymentGuarantee).toBe(true);
  });
  it('returns decline to supplier accepted and acceptance to confirmed',()=>{
    expect(orderStatusAfterFunderDecision('DECLINE')).toBe('SUPPLIER_ACCEPTED');
    expect(orderStatusAfterFunderDecision('ACCEPT')).toBe('CONFIRMED');
  });
});

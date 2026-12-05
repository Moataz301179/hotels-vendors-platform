import {describe,expect,it} from 'vitest';
import {orderActions} from '@/lib/v2-order-actions';
const order={status:'PENDING_APPROVAL',supplierId:'supplier',tenantId:'hotel',paymentGuaranteed:true};
describe('persisted order authority',()=>{
 it('buyers cannot self-grant approval using their platform role',()=>expect(orderActions({platformRole:'HOTEL',role:'DEPARTMENT_HEAD',tenantId:'hotel'},order)).toEqual([]));
 it('authorized approvers can approve their tenant orders',()=>expect(orderActions({platformRole:'HOTEL',role:'GM',tenantId:'hotel'},order)).toEqual(['APPROVED','REJECTED']));
 it('offers approval before the supplier accepts and the funder guarantee is recorded',()=>expect(orderActions({platformRole:'HOTEL',role:'GM',tenantId:'hotel'},{...order,paymentGuaranteed:false})).toEqual(['APPROVED','REJECTED']));
 it('approvers cannot act across hotel tenants',()=>expect(orderActions({platformRole:'HOTEL',role:'OWNER',tenantId:'other'},order)).toEqual([]));
 it('only the assigned supplier can accept an approved order',()=>{expect(orderActions({platformRole:'SUPPLIER',role:'CLERK',tenantId:'supplier-tenant',supplierId:'supplier'},{...order,status:'APPROVED',paymentGuaranteed:false})).toEqual(['SUPPLIER_ACCEPTED']);expect(orderActions({platformRole:'SUPPLIER',role:'OWNER',tenantId:'supplier-tenant',supplierId:'other'},{...order,status:'APPROVED'})).toEqual([])});
 it('supplier acceptance does not confirm the order before the funder decides',()=>expect(orderActions({platformRole:'SUPPLIER',role:'CLERK',tenantId:'supplier-tenant',supplierId:'supplier'},{...order,status:'SUPPLIER_ACCEPTED',paymentGuaranteed:false})).toEqual([]));
 it('blocks dispatch before a recorded payment guarantee',()=>expect(orderActions({platformRole:'SUPPLIER',role:'CLERK',tenantId:'supplier-tenant',supplierId:'supplier'},{...order,status:'CONFIRMED',paymentGuaranteed:false})).toEqual([]));
 it('receiving clerk records a GRN instead of directly marking delivery',()=>{expect(orderActions({platformRole:'HOTEL',role:'RECEIVING_CLERK',tenantId:'hotel'},{...order,status:'IN_TRANSIT'})).toEqual(['RECEIVE']);expect(orderActions({platformRole:'HOTEL',role:'RECEIVING_CLERK',tenantId:'hotel'},order)).toEqual([]);expect(orderActions({platformRole:'HOTEL',role:'RECEIVING_CLERK',tenantId:'hotel'},{...order,status:'IN_TRANSIT'})).not.toContain('DELIVERED')});
 it('does not expose receipt actions without a payment guarantee',()=>expect(orderActions({platformRole:'HOTEL',role:'RECEIVING_CLERK',tenantId:'hotel'},{...order,status:'IN_TRANSIT',paymentGuaranteed:false})).toEqual([]));
 it('prevents arbitrary direct delivery transitions for approvers',()=>expect(orderActions({platformRole:'HOTEL',role:'GM',tenantId:'hotel'},{...order,status:'IN_TRANSIT'})).toEqual(['RECEIVE']));
});

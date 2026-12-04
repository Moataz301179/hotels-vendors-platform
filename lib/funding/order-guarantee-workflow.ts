export const HOTEL_APPROVER_ROLES = ['OWNER','REGIONAL_GM','GM','FINANCIAL_CONTROLLER'] as const;

type WorkflowActor = {
  id: string;
  platformRole: string;
  role: string;
  tenantId: string;
  supplierId?: string | null;
  factoringCompanyId?: string | null;
};

type WorkflowOrder = {
  tenantId: string;
  supplierId: string;
  status: string;
  paymentGuaranteed: boolean;
  supplierAcceptedAt?: Date | string | null;
};

export function canSupplierAcceptOrder(actor: WorkflowActor, order: WorkflowOrder) {
  return actor.platformRole === 'SUPPLIER' && Boolean(actor.supplierId)
    && actor.supplierId === order.supplierId
    && order.status === 'APPROVED' && !order.supplierAcceptedAt;
}

export function canHotelApproverSelectFunder(
  actor: WorkflowActor,
  order: WorkflowOrder,
  readinessVerdict: string | null | undefined,
) {
  return actor.platformRole === 'HOTEL'
    && actor.tenantId === order.tenantId
    && HOTEL_APPROVER_ROLES.includes(actor.role as typeof HOTEL_APPROVER_ROLES[number])
    && order.status === 'SUPPLIER_ACCEPTED'
    && Boolean(order.supplierAcceptedAt)
    && !order.paymentGuaranteed
    && readinessVerdict === 'READY_TO_APPLY';
}

export function canFunderDecideAssignment(
  actor: WorkflowActor,
  assignment: { factoringCompanyId: string; status: string },
) {
  return actor.platformRole === 'FACTORING'
    && Boolean(actor.factoringCompanyId)
    && actor.factoringCompanyId === assignment.factoringCompanyId
    && assignment.status === 'PENDING';
}

export function canAdminCorrectAssignment(actor: WorkflowActor) {
  return actor.platformRole === 'ADMIN';
}

export function orderStatusAfterFunderDecision(decision: 'ACCEPT' | 'DECLINE') {
  return decision === 'ACCEPT' ? 'CONFIRMED' : 'SUPPLIER_ACCEPTED';
}

export type MobileFlowRole = 'HOTEL' | 'SUPPLIER' | 'CARRIER';

export type MobileFlowStep = {
  id: string;
  title: string;
  detail: string;
  status: 'ready' | 'active' | 'blocked' | 'done';
};

export const MOBILE_FLOW_ROLES: MobileFlowRole[] = ['HOTEL', 'SUPPLIER', 'CARRIER'];

const STEPS: Record<MobileFlowRole, MobileFlowStep[]> = {
  HOTEL: [
    { id: 'h1', title: 'Create order request', detail: 'Raise requirement from mobile with quantity and delivery context.', status: 'done' },
    { id: 'h2', title: 'Approve PO', detail: 'Authorized approver confirms order; audit trail preserved.', status: 'active' },
    { id: 'h3', title: 'Track delivery', detail: 'Live status from carrier assignment to in-transit milestones.', status: 'ready' },
    { id: 'h4', title: 'Confirm receipt', detail: 'Record goods received and trigger invoice match.', status: 'ready' },
  ],
  SUPPLIER: [
    { id: 's1', title: 'Review assigned RFQ', detail: 'See only RFQs allocated to your supplier account.', status: 'active' },
    { id: 's2', title: 'Submit quote', detail: 'Send price, lead time, and terms from mobile.', status: 'ready' },
    { id: 's3', title: 'Fulfill order', detail: 'Prepare dispatch and confirm handoff details.', status: 'ready' },
  ],
  CARRIER: [
    { id: 'c1', title: 'Accept assignment', detail: 'View assigned trip/order and pickup details.', status: 'active' },
    { id: 'c2', title: 'Update transit status', detail: 'Mark in-transit and share ETA updates.', status: 'ready' },
    { id: 'c3', title: 'Confirm delivery proof', detail: 'Capture delivery confirmation; hotel receipt can proceed.', status: 'ready' },
  ],
};

export function getMobileFlowSteps(role: MobileFlowRole): MobileFlowStep[] {
  return STEPS[role].map(s => ({ ...s }));
}

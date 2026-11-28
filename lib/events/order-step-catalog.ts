import { CONTRACT_EVENT_TYPES, type ContractEventType } from './contract-events';

export type OrderStepEventDef = {
  type: ContractEventType;
  owner: string;
  trigger: string;
  nextStep: string;
  timeLimitMinutes: number | null;
};

export const ORDER_STEP_EVENTS: OrderStepEventDef[] = [
  { type: 'order.created', owner: 'HOTEL_PROCUREMENT', trigger: 'Hotel creates or converts an order draft/request into a recorded order.', nextStep: 'po.approved', timeLimitMinutes: 60 },
  { type: 'po.approved', owner: 'HOTEL_APPROVER', trigger: 'Authorized approver approves the purchase order.', nextStep: 'po.sent', timeLimitMinutes: 60 },
  { type: 'po.sent', owner: 'HOTEL_PROCUREMENT', trigger: 'Approved PO is released/sent to supplier.', nextStep: 'carrier.assigned', timeLimitMinutes: 120 },
  { type: 'carrier.assigned', owner: 'LOGISTICS', trigger: 'Carrier is assigned to the order/shipment.', nextStep: 'delivery.proof_confirmed', timeLimitMinutes: 240 },
  { type: 'carrier.reassigned', owner: 'LOGISTICS', trigger: 'Carrier assignment changes after initial assignment.', nextStep: 'delivery.proof_confirmed', timeLimitMinutes: 240 },
  { type: 'delivery.proof_confirmed', owner: 'CARRIER', trigger: 'Carrier confirms delivery proof.', nextStep: 'goods.received', timeLimitMinutes: 120 },
  { type: 'goods.received', owner: 'RECEIVING_CLERK', trigger: 'Hotel receiving clerk records goods receipt.', nextStep: 'invoice.matched', timeLimitMinutes: 1440 },
  { type: 'invoice.matched', owner: 'FINANCE', trigger: 'Invoice passes three-way match.', nextStep: 'payment_ready', timeLimitMinutes: null },
  { type: 'invoice.disputed', owner: 'FINANCE', trigger: 'Invoice fails match or is disputed.', nextStep: 'dispute_resolution', timeLimitMinutes: 1440 },
];

const known = new Set(CONTRACT_EVENT_TYPES);
for (const step of ORDER_STEP_EVENTS) {
  if (!known.has(step.type)) throw new Error(`UNKNOWN_CONTRACT_EVENT_TYPE:${step.type}`);
}

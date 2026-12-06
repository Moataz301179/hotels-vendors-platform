/**
 * Visual workflow status — replaces the ambiguous status pill with the full
 * chain, the current step highlighted, and an explicit exception flag.
 * Benchmark: Inity pattern 5 (visual workflow status); Tally PO status log.
 */

const STEPS = ['Request', 'Approve', 'Supplier accepted', 'Confirm', 'Deliver', 'Receive'] as const;

export const STATUS_STEP: Record<string, number> = {
  DRAFT: 0,
  PENDING_APPROVAL: 1,
  APPROVED: 2,
  SUPPLIER_ACCEPTED: 2,
  CONFIRMED: 3,
  IN_TRANSIT: 4,
  PARTIALLY_DELIVERED: 5,
  DELIVERED: 5,
};

// The chain's steps name the work, so several statuses share a step. The label
// beside the chain must name the order's actual state, never the next action,
// or the column reports a state the order is not in.
export const STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Request',
  PENDING_APPROVAL: 'Awaiting approval',
  APPROVED: 'Approved',
  SUPPLIER_ACCEPTED: 'Supplier accepted',
  CONFIRMED: 'Confirmed',
  IN_TRANSIT: 'In transit',
  PARTIALLY_DELIVERED: 'Partially delivered',
  DELIVERED: 'Delivered',
};

const EXCEPTIONS = ['REJECTED', 'DISPUTED', 'CANCELLED'];

export function WorkflowChain({ status }: { status: string }) {
  if (EXCEPTIONS.includes(status)) {
    return (
      <span className="workflow-chain workflow-chain-exception">
        <span className="workflow-chain-flag">{status.replaceAll('_', ' ')}</span>
      </span>
    );
  }

  const current = STATUS_STEP[status] ?? 0;
  const label = STATUS_LABEL[status] ?? status.replaceAll('_', ' ').toLowerCase();
  return (
    <span className="workflow-chain" role="img" aria-label={`Workflow stage ${current + 1} of ${STEPS.length}: ${label}`}>
      <span className="workflow-chain-track">
        {STEPS.map((step, index) => (
          <span
            key={step}
            title={step}
            className={`workflow-chain-dot${index < current ? ' is-done' : ''}${index === current ? ' is-current' : ''}`}
          />
        ))}
      </span>
      <span className="workflow-chain-current">{label}</span>
    </span>
  );
}

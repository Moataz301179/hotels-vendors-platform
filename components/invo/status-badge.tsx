const BADGE_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  // Procurement states
  draft: { bg: "var(--hv-text-secondary)", text: "var(--hv-text-secondary)", label: "Draft" },
  pending_approval: { bg: "var(--hv-surface)", text: "var(--hv-text-secondary)", label: "Pending Approval" },
  approved: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Approved" },
  ordered: { bg: "var(--hv-surface)", text: "var(--hv-button-bg)", label: "Ordered" },
  shipped: { bg: "var(--hv-surface)", text: "var(--hv-button-bg)", label: "Shipped" },
  delivered: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Delivered" },
  invoiced: { bg: "var(--hv-button-bg)/10", text: "var(--hv-button-bg)", label: "Invoiced" },
  paid: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Paid" },
  disputed: { bg: "var(--hv-surface)", text: "var(--hv-text-primary)", label: "Disputed" },
  cancelled: { bg: "var(--hv-text-secondary)", text: "var(--hv-text-secondary)", label: "Cancelled" },
  // Invoice qualification
  pending_documents: { bg: "var(--hv-surface)", text: "var(--hv-text-secondary)", label: "Pending Documents" },
  qualified: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Qualified" },
  rejected: { bg: "var(--hv-surface)", text: "var(--hv-text-primary)", label: "Rejected" },
  expired: { bg: "var(--hv-text-secondary)", text: "var(--hv-text-secondary)", label: "Expired" },
  // Fraud gate
  // (pending already mapped above)
  cleared: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Cleared" },
  flagged: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Flagged" },
  blocked: { bg: "var(--hv-surface)", text: "var(--hv-text-primary)", label: "Blocked" },
  // ETA
  submitted: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Submitted" },
  failed: { bg: "var(--hv-surface)", text: "var(--hv-text-primary)", label: "Failed" },
  // Factoring match
  not_submitted: { bg: "var(--hv-text-secondary)", text: "var(--hv-text-secondary)", label: "Not Submitted" },
  matched: { bg: "var(--hv-surface)", text: "var(--hv-button-bg)", label: "Matched" },
  funded: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Funded" },
  // Subscription
  trial: { bg: "var(--hv-surface)", text: "var(--hv-text-secondary)", label: "Trial" },
  active: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Active" },
  past_due: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Past Due" },
  // Alerts
  open: { bg: "var(--hv-surface)", text: "var(--hv-text-primary)", label: "Open" },
  acknowledged: { bg: "var(--hv-surface)", text: "var(--hv-text-secondary)", label: "Acknowledged" },
  resolved: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Resolved" },
  // Risk bands
  low: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Low Risk" },
  medium: { bg: "var(--hv-surface)", text: "var(--hv-text-secondary)", label: "Medium Risk" },
  high: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "High Risk" },
  critical: { bg: "var(--hv-surface)", text: "var(--hv-text-primary)", label: "Critical Risk" },
  // Compliance
  pass: { bg: "var(--hv-text-secondary)", text: "var(--hv-button-bg)", label: "Pass" },
  fail: { bg: "var(--hv-surface)", text: "var(--hv-text-primary)", label: "Fail" },
  not_applicable: { bg: "var(--hv-text-secondary)", text: "var(--hv-text-secondary)", label: "N/A" },
  // Bidding
  bidding_open: { bg: "var(--hv-surface)", text: "var(--hv-button-bg)", label: "Bidding Open" },
};

const DEFAULT_BADGE = { bg: "var(--hv-text-secondary)", text: "var(--hv-text-secondary)", label: "Unknown" };

export function StatusBadge({ status, className = "" }: { status: string; className?: string }) {
  const style = BADGE_STYLES[status] || { ...DEFAULT_BADGE, label: status };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider ${className}`}
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      {style.label}
    </span>
  );
}

export function RiskBadge({ score }: { score: number | null }) {
  if (score === null) return <StatusBadge status="not_applicable" />;
  if (score >= 75) return <StatusBadge status="low" />;
  if (score >= 50) return <StatusBadge status="medium" />;
  if (score >= 25) return <StatusBadge status="high" />;
  return <StatusBadge status="critical" />;
}

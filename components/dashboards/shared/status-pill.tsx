interface StatusPillProps {
  status: string;
}

// Atelier palette: deep mauve = done, warm amber = in progress or pending, muted rust = failed, grey = neutral.
const DONE = { dot: "bg-[var(--pal-charcoal)]", bg: "bg-[var(--pal-charcoal)]/10 text-[var(--pal-charcoal)] border-[var(--pal-charcoal)]/30" };
const WAIT = { dot: "bg-[var(--pal-gold)]", bg: "bg-[var(--pal-gold)]/10 text-[var(--pal-gold)] border-[var(--pal-gold)]/30" };
const FAIL = { dot: "bg-[var(--ink)]", bg: "bg-[var(--ink)]/10 text-[var(--ink)] border-[var(--ink)]/30" };
const NEUTRAL = { dot: "bg-[var(--pal-gray)]", bg: "bg-[var(--pal-gray)]/10 text-[var(--pal-gray)] border-[var(--pal-gray)]/30" };

const STATUS_MAP: Record<string, { text: string; dot: string; bg: string }> = {
  approved: { text: "Approved", ...DONE },
  pending: { text: "Pending", ...WAIT },
  rejected: { text: "Rejected", ...FAIL },
  "in transit": { text: "In Transit", ...WAIT },
  confirmed: { text: "Confirmed", ...DONE },
  shipped: { text: "Shipped", ...WAIT },
  delivered: { text: "Delivered", ...DONE },
  processing: { text: "Processing", ...WAIT },
  draft: { text: "Draft", ...NEUTRAL },
  low: { text: "Low Stock", ...WAIT },
  critical: { text: "Critical", ...FAIL },
};

export function StatusPill({ status }: StatusPillProps) {
  const key = status.toLowerCase().replace(/_/g, " ");
  const config = STATUS_MAP[key] || STATUS_MAP.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide border ${config.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.text}
    </span>
  );
}

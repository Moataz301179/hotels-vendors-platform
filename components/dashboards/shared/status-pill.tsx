interface StatusPillProps {
  status: string;
}

// Atelier palette: deep mauve = done, warm amber = in progress or pending, muted rust = failed, grey = neutral.
const DONE = { dot: "bg-[#262027]", bg: "bg-[#262027]/10 text-[#262027] border-[#262027]/30" };
const WAIT = { dot: "bg-[#B7791F]", bg: "bg-[#B7791F]/10 text-[#8A5A14] border-[#B7791F]/30" };
const FAIL = { dot: "bg-[#A4472E]", bg: "bg-[#A4472E]/10 text-[#8A3A25] border-[#A4472E]/30" };
const NEUTRAL = { dot: "bg-[#8C8590]", bg: "bg-[#8C8590]/10 text-[#625B66] border-[#8C8590]/30" };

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

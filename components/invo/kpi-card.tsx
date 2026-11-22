const BG_CARD = "var(--hv-surface)";
const BORDER = "var(--hv-text-primary)";
const TEXT_PRIMARY = "var(--hv-text-primary)";
const TEXT_SECONDARY = "var(--hv-text-secondary)";
const TEXT_MUTED = "var(--hv-text-secondary)";
const ACCENT_ORANGE = "var(--hv-button-bg)";

export function KPICard({
  title,
  value,
  subtitle,
  accent = false,
  icon,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  accent?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className="rounded-xl p-5"
      style={{
        backgroundColor: BG_CARD,
        border: `1px solid ${accent ? "var(--hv-text-secondary)" : BORDER}`,
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: TEXT_MUTED }}>
          {title}
        </span>
        {icon && <span style={{ color: ACCENT_ORANGE }}>{icon}</span>}
      </div>
      <div className="text-2xl font-bold tracking-tight" style={{ color: accent ? ACCENT_ORANGE : TEXT_PRIMARY }}>
        {typeof value === "number" ? value.toLocaleString("en-EG") : value}
      </div>
      {subtitle && (
        <p className="text-[12px] mt-1" style={{ color: TEXT_SECONDARY }}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function KPIGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {children}
    </div>
  );
}

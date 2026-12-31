import { LucideIcon } from "lucide-react";

interface MetricTileProps {
  label: string;
  value: string;
  trend?: string;
  icon: LucideIcon;
  iconBg?: string;
}

export function MetricTile({
  label,
  value,
  trend,
  icon: Icon,
  iconBg = "bg-[var(--pal-charcoal)]/10 text-[var(--pal-black)]",
}: MetricTileProps) {
  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-lg ${iconBg}`}>
          <Icon size={18} />
        </div>
        {trend && (
          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${trend.trim().startsWith("-") ? "text-[var(--ink)] bg-[var(--ink)]/10" : "text-[var(--pal-charcoal)] bg-[var(--pal-charcoal)]/10"}`}>
            {trend}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold var(--pal-ivory)">{value}</p>
      <p className="text-[11px] text-[var(--foreground-muted)] mt-1 uppercase tracking-wider">{label}</p>
    </div>
  );
}

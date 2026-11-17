/**
 * Procurement intelligence signals, computed only from recorded monthly spend
 * ledger rows (SpendRecord). Never invents data: a signal exists only when a
 * recorded history supports it, and every signal carries its own basis string.
 *
 * Pure function — no I/O. The API layer supplies tenant/hotel-scoped rows.
 */

export type SpendRow = { year: number; month: number; category: string; amount: number; records: number };

export type ProcurementSignal = {
  kind: "REORDER_WINDOW" | "UNUSUAL_SPEND";
  category: string;
  headline: string;
  detail: string;
  confidence: "HIGH" | "MEDIUM";
  basis: string;
  /** The one concrete action this signal supports. */
  action?: { label: string; href: string };
};

export type ProcurementSignals = {
  signals: ProcurementSignal[];
  categoriesConsidered: number;
  monthsConsidered: number;
  basisDescription: string;
};

const TRAILING_MONTHS = 3;
/** Reorder shortfall threshold as a fraction of expected full-month spend. */
const REORDER_THRESHOLD = 0.25;
/** Unusual spend multiple over the trailing average. */
const UNUSUAL_MULTIPLE = 1.5;

function monthNumber(year: number, month: number): number {
  return year * 12 + (month - 1);
}

export function buildProcurementSignals(
  rows: readonly SpendRow[],
  today: Date = new Date(),
): ProcurementSignals {
  const monthsConsidered = new Set<number>();
  const byCategory = new Map<string, { key: number; amount: number }[]>();
  for (const row of rows) {
    if (!(row.amount > 0)) continue;
    monthsConsidered.add(monthNumber(row.year, row.month));
    const entries = byCategory.get(row.category) ?? [];
    entries.push({ key: monthNumber(row.year, row.month), amount: Number(row.amount) });
    byCategory.set(row.category, entries);
  }

  const currentKey = monthNumber(today.getUTCFullYear(), today.getUTCMonth() + 1);
  const daysInMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0)).getUTCDate();
  const elapsedFraction = Math.min(1, Math.max(1, today.getUTCDate()) / daysInMonth);

  const signals: ProcurementSignal[] = [];

  for (const [category, entries] of byCategory) {
    entries.sort((a, b) => a.key - b.key);
    const trailing = entries.filter((entry) => entry.key !== currentKey).slice(-TRAILING_MONTHS);
    if (trailing.length < 2) continue;
    const trailingAverage = trailing.reduce((sum, entry) => sum + entry.amount, 0) / trailing.length;
    if (!(trailingAverage > 0)) continue;
    const recordedActive = trailing.filter((entry) => entry.amount > 0).length;
    const confidence: ProcurementSignal["confidence"] = recordedActive === trailing.length ? "HIGH" : "MEDIUM";
    const basis = `recorded monthly spend, ${trailing.length} trailing month${trailing.length === 1 ? "" : "s"} (avg ${Math.round(trailingAverage).toLocaleString("en-EG")} EGP)`;
    const current = entries.find((entry) => entry.key === currentKey);
    const recordedThisMonth = current?.amount ?? 0;

    // Reorder window: pace this month is short of the established pattern.
    const projectedFullMonth = recordedThisMonth / elapsedFraction;
    const shortfall = trailingAverage - projectedFullMonth;
    if (shortfall > trailingAverage * REORDER_THRESHOLD) {
      signals.push({
        kind: "REORDER_WINDOW",
        category,
        headline: `${category.replaceAll("_", " ").toLowerCase()} is tracking behind a steady pattern`,
        detail: `Recorded ${Math.round(recordedThisMonth).toLocaleString("en-EG")} EGP of an expected ~${Math.round(trailingAverage).toLocaleString("en-EG")} EGP month; consider opening the requirement while the response window allows it.`,
        confidence,
        basis,
        action: { label: "Record the requirement", href: `/workspace/marketplace?category=${encodeURIComponent(category)}` },
      });
    }

    // Unusual spend: recorded amount this month is an outlier against the pattern.
    if (recordedThisMonth > trailingAverage * UNUSUAL_MULTIPLE) {
      const excess = recordedThisMonth - trailingAverage;
      signals.push({
        kind: "UNUSUAL_SPEND",
        category,
        headline: `${category.replaceAll("_", " ").toLowerCase()} recorded spend is unusually high this month`,
        detail: `${Math.round(recordedThisMonth).toLocaleString("en-EG")} EGP versus a ${Math.round(trailingAverage).toLocaleString("en-EG")} EGP trailing average (${Math.round(excess).toLocaleString("en-EG")} EGP above). Review the orders behind it.`,
        confidence,
        basis,
        action: { label: "Review the orders behind it", href: "/orders" },
      });
    }
  }

  signals.sort((a, b) => {
    if (a.confidence !== b.confidence) return a.confidence === "HIGH" ? -1 : 1;
    return a.category.localeCompare(b.category);
  });

  return {
    signals: signals.slice(0, 8),
    categoriesConsidered: byCategory.size,
    monthsConsidered: monthsConsidered.size,
    basisDescription: "Computed only from recorded monthly spend ledger rows. A signal appears only with at least two recorded trailing months; nothing is estimated before that.",
  };
}

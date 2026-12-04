export type MoneyUnit = "piastres" | "EGP";

function toFiniteNumber(value: number | string): number | null {
  const n = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isFinite(n) ? n : null;
}

const EGP_FORMAT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatConsoleAmount(
  value: number | string | null | undefined,
  unit: MoneyUnit,
): string {
  if (value === null || value === undefined) return "—";
  const n = toFiniteNumber(value);
  if (n === null) return "—";

  const egp = unit === "piastres" ? n / 100 : n;
  return `${EGP_FORMAT.format(egp)} EGP`;
}

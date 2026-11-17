/**
 * Hotel purchase-history importer (Day-0 onboarding).
 *
 * "Import, don't type." A hotel's Excel/CSV export (or invoice-derived rows)
 * is parsed into what the private operating record needs:
 *   - suppliers the hotel already works with (unverified until the hotel
 *     confirms them — never auto-verified),
 *   - the latest contracted-looking price per (supplier, item) with the date
 *     it was observed,
 *   - the top-30 repeat basket that becomes the first Private Catalog,
 *   - monthly spend aggregates matching SpendRecord.
 *
 * Pure functions only: parsing and aggregation. Persistence lives in the API.
 */

export type ImportRow = {
  /** Invoice/order date (ISO or DD/MM/YYYY accepted). */
  date: string;
  supplier: string;
  item: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  category?: string;
};

export type ParsedRow = ImportRow & { parsedDate: Date; total: number };

export type ImportIssue = { row: number; reason: string };

export type ImportPreview = {
  suppliers: Array<{ name: string; items: number; firstSeen: Date; lastSeen: Date; totalSpend: number }>;
  latestPrices: Array<{ supplier: string; item: string; unit: string; unitPrice: number; observedAt: Date }>;
  topRepeatItems: Array<{ item: string; unit: string; occurrences: number; avgQuantity: number; lastPrice: number }>;
  monthlySpend: Array<{ year: number; month: number; total: number }>;
  issues: ImportIssue[];
  totals: { rows: number; accepted: number; suppliers: number; items: number; spend: number };
};

function parseDate(raw: string): Date | null {
  const trimmed = raw.trim();
  const iso = new Date(trimmed);
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed) && Number.isFinite(iso.getTime())) return iso;
  const match = trimmed.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (match) {
    const [, day, month, year] = match;
    const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    return Number.isFinite(parsed.getTime()) ? parsed : null;
  }
  return null;
}

function parseNumber(raw: unknown): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== "string") return null;
  let cleaned = raw.replace(/[^\d.,-]/g, "").trim();
  if (!cleaned) return null;
  // European style: 1.450,50 (dot thousands, comma decimal)
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  // US style: 18,000.50 (comma thousands)
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) cleaned = cleaned.replace(/,/g, "");
  // Bare decimal comma: 1450,50
  else if (/^-?\d+,\d{1,2}$/.test(cleaned)) cleaned = cleaned.replace(",", ".");
  else cleaned = cleaned.replace(/,/g, "");
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export function parseHistoryRows(raw: ImportRow[], topItems = 30): ImportPreview {
  const issues: ImportIssue[] = [];
  const accepted: ParsedRow[] = [];
  raw.forEach((row, index) => {
    const parsedDate = parseDate(String(row.date ?? ""));
    const quantity = parseNumber(row.quantity);
    const unitPrice = parseNumber(row.unitPrice);
    const supplier = String(row.supplier ?? "").trim();
    const item = String(row.item ?? "").trim();
    if (!parsedDate) { issues.push({ row: index + 1, reason: "Unreadable date" }); return; }
    if (!supplier) { issues.push({ row: index + 1, reason: "Missing supplier" }); return; }
    if (!item) { issues.push({ row: index + 1, reason: "Missing item" }); return; }
    if (quantity == null || quantity <= 0) { issues.push({ row: index + 1, reason: "Invalid quantity" }); return; }
    if (unitPrice == null || unitPrice < 0) { issues.push({ row: index + 1, reason: "Invalid unit price" }); return; }
    accepted.push({
      ...row,
      supplier,
      item,
      unit: String(row.unit ?? "piece").trim() || "piece",
      quantity,
      unitPrice,
      parsedDate,
      total: Number((quantity * unitPrice).toFixed(2)),
    });
  });

  const suppliers = new Map<string, { items: Set<string>; firstSeen: Date; lastSeen: Date; totalSpend: number }>();
  const latestByKey = new Map<string, { supplier: string; item: string; unit: string; unitPrice: number; observedAt: Date }>();
  const repeatByItem = new Map<string, { unit: string; occurrences: number; quantity: number; lastPrice: number; lastDate: number }>();
  const monthly = new Map<string, number>();

  for (const row of accepted) {
    const supplierEntry = suppliers.get(row.supplier) ?? { items: new Set<string>(), firstSeen: row.parsedDate, lastSeen: row.parsedDate, totalSpend: 0 };
    supplierEntry.items.add(row.item);
    supplierEntry.firstSeen = new Date(Math.min(supplierEntry.firstSeen.getTime(), row.parsedDate.getTime()));
    supplierEntry.lastSeen = new Date(Math.max(supplierEntry.lastSeen.getTime(), row.parsedDate.getTime()));
    supplierEntry.totalSpend = Number((supplierEntry.totalSpend + row.total).toFixed(2));
    suppliers.set(row.supplier, supplierEntry);

    const priceKey = `${row.supplier}||${row.item.toLowerCase()}`;
    const existingPrice = latestByKey.get(priceKey);
    if (!existingPrice || row.parsedDate > existingPrice.observedAt) {
      latestByKey.set(priceKey, { supplier: row.supplier, item: row.item, unit: row.unit, unitPrice: row.unitPrice, observedAt: row.parsedDate });
    }

    const repeat = repeatByItem.get(row.item.toLowerCase()) ?? { unit: row.unit, occurrences: 0, quantity: 0, lastPrice: row.unitPrice, lastDate: 0 };
    repeat.occurrences += 1;
    repeat.quantity += row.quantity;
    if (row.parsedDate.getTime() >= repeat.lastDate) { repeat.lastPrice = row.unitPrice; repeat.lastDate = row.parsedDate.getTime(); repeat.unit = row.unit; }
    repeatByItem.set(row.item.toLowerCase(), repeat);

    const monthKey = `${row.parsedDate.getUTCFullYear()}-${row.parsedDate.getUTCMonth() + 1}`;
    monthly.set(monthKey, Number(((monthly.get(monthKey) ?? 0) + row.total).toFixed(2)));
  }

  return {
    suppliers: [...suppliers.entries()].map(([name, entry]) => ({
      name,
      items: entry.items.size,
      firstSeen: entry.firstSeen,
      lastSeen: entry.lastSeen,
      totalSpend: entry.totalSpend,
    })).sort((a, b) => b.totalSpend - a.totalSpend),
    latestPrices: [...latestByKey.values()].sort((a, b) => a.item.localeCompare(b.item)),
    topRepeatItems: [...repeatByItem.entries()]
      .map(([key, entry]) => ({
        item: key.replace(/\b\w/g, (char) => char.toUpperCase()),
        unit: entry.unit,
        occurrences: entry.occurrences,
        avgQuantity: Math.round((entry.quantity / entry.occurrences) * 100) / 100,
        lastPrice: entry.lastPrice,
      }))
      .sort((a, b) => b.occurrences - a.occurrences)
      .slice(0, topItems),
    monthlySpend: [...monthly.entries()].map(([key, total]) => {
      const [year, month] = key.split("-").map(Number);
      return { year, month, total };
    }).sort((a, b) => a.year - b.year || a.month - b.month),
    issues,
    totals: {
      rows: raw.length,
      accepted: accepted.length,
      suppliers: suppliers.size,
      items: repeatByItem.size,
      spend: Number(accepted.reduce((sum, row) => sum + row.total, 0).toFixed(2)),
    },
  };
}

/**
 * Invoice text parser — the human-review half of the pilot invoice intake.
 *
 * The field operator relays an invoice (photo/PDF) and either pastes the OCR
 * text or types the values. This parser only extracts what the text states;
 * it never invents a supplier, a number or a line. Anything it cannot read is
 * left blank with a warning so the operator completes it before saving.
 * Pure module: no server imports, so the intake form can call it directly.
 */

export type ParsedInvoiceLine = {
  description: string;
  quantity?: number;
  unit?: string;
  unitPrice?: number;
  lineTotal?: number;
};

export type ParsedInvoiceText = {
  supplierName?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  lines: ParsedInvoiceLine[];
  subtotal?: number;
  tax?: number;
  total?: number;
  warnings: string[];
};

const ARABIC_DIGITS: Record<string, string> = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
};

export function normalizeDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_DIGITS[digit] ?? digit);
}

export function parseNumberToken(token: string): number | null {
  let cleaned = token.replace(/[^\d.,-]/g, "").trim();
  if (!cleaned || cleaned === "-" || cleaned === ".") return null;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    // "17,000.00" -> thousands separator
    cleaned = cleaned.replace(/,/g, "");
  } else if (/^-?\d{1,3}(,\d{3})+$/.test(cleaned)) {
    cleaned = cleaned.replace(/,/g, "");
  } else if (cleaned.includes(",")) {
    // "85,50" -> decimal comma
    cleaned = cleaned.replace(",", ".");
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

function ymd(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

export function normalizeDateToken(value: string): string | null {
  const normalized = normalizeDigits(value);
  const iso = normalized.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) return ymd(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const dmy = normalized.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (dmy) {
    let year = Number(dmy[3]);
    if (year < 100) year += year >= 70 ? 1900 : 2000;
    return ymd(year, Number(dmy[2]), Number(dmy[1]));
  }
  return null;
}

const SKIP_ROW = /^(supplier|vendor|from|seller|invoice|inv\b|date|due|vat|tax|subtotal|sub[\s-]*total|total|grand|net|address|tel|phone|email|po\b|order|delivery|notes?|payment|bank|iban|المورد|البائع|التاريخ|الضريبة|الإجمالي|المجموع|الصافي|ملاحظات|العنوان|هاتف|رقم|تاريخ|الفاتورة)/i;

function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function parseRow(row: string, warnings: string[]): ParsedInvoiceLine | null {
  // Pipe or tab separated: description | qty | unit | unitPrice | total
  const parts = row.includes("|")
    ? row.split("|").map((part) => part.trim()).filter(Boolean)
    : row.includes("\t")
      ? row.split("\t").map((part) => part.trim()).filter(Boolean)
      : null;
  if (parts && parts.length >= 3) {
    const description = parts[0];
    const unitCandidate = parts.slice(1).find((part) => parseNumberToken(part) === null && !/^[\d.,]+$/.test(part));
    const numbers = parts.slice(1).map(parseNumberToken).filter((value): value is number => value !== null);
    if (description.length >= 2 && numbers.length >= 2) {
      const [quantity, unitPrice, lineTotal] = numbers;
      return finishLine({ description, quantity, unit: unitCandidate, unitPrice, lineTotal }, warnings);
    }
  }

  // "200 x Bath towel 70x140 @ 85.00"
  const qtyTimes = row.match(/^(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(.+?)\s*(?:@|at)\s*([\d.,]+)(?:\s*(?:=|total)?\s*([\d.,]+))?$/i);
  if (qtyTimes) {
    const quantity = parseNumberToken(qtyTimes[1]);
    const unitPrice = parseNumberToken(qtyTimes[3]);
    const lineTotal = qtyTimes[4] ? parseNumberToken(qtyTimes[4]) ?? undefined : undefined;
    if (quantity !== null && unitPrice !== null) {
      return finishLine({ description: qtyTimes[2].trim(), quantity, unitPrice, lineTotal }, warnings);
    }
  }

  // Trailing numbers: "Bath towel 70x140   200   85.00   17000.00"
  const trailing = row.match(/^(.*?\S)\s+([\d][\d.,]*)(?:\s+([\d][\d.,]*))?(?:\s+([\d][\d.,]*))?\s*$/);
  if (trailing) {
    const description = trailing[1].trim();
    const numbers = [trailing[2], trailing[3], trailing[4]].filter((value): value is string => Boolean(value)).map(parseNumberToken);
    if (description.length >= 2 && numbers.length >= 2 && numbers.every((value) => value !== null)) {
      const [quantity, unitPrice, lineTotal] = numbers as number[];
      // A row like "Page 1 of 3" has no price-like decimal pattern; reject tiny/noise rows.
      if (quantity > 0 && quantity <= 1_000_000_000 && unitPrice >= 0) {
        return finishLine({ description, quantity, unitPrice, lineTotal }, warnings);
      }
    }
  }

  if (/\d/.test(row)) warnings.push(`Could not read this row as a line item: "${row.slice(0, 80)}".`);
  return null;
}

function finishLine(line: ParsedInvoiceLine, warnings: string[]): ParsedInvoiceLine {
  if (line.quantity !== undefined && line.unitPrice !== undefined) {
    const expected = round(line.quantity * line.unitPrice, 2);
    if (line.lineTotal === undefined) {
      return { ...line, lineTotal: expected };
    }
    const tolerance = Math.max(0.05, expected * 0.01);
    if (Math.abs(line.lineTotal - expected) > tolerance) {
      warnings.push(`Line total ${line.lineTotal} does not equal ${line.quantity} × ${line.unitPrice} (= ${expected}) for "${line.description.slice(0, 60)}". Check before saving.`);
    }
    return { ...line, lineTotal: round(line.lineTotal, 2) };
  }
  return line;
}

export function parseInvoiceText(raw: string): ParsedInvoiceText {
  const warnings: string[] = [];
  const text = normalizeDigits(raw ?? "").replace(/\r/g, "");
  const rows = text.split("\n").map((row) => row.trim()).filter(Boolean);
  const result: ParsedInvoiceText = { lines: [], warnings };

  const field = (patterns: RegExp[]) => {
    for (const row of rows) {
      for (const pattern of patterns) {
        const match = row.match(pattern);
        if (match?.[1]?.trim()) return match[1].trim();
      }
    }
    return undefined;
  };

  result.supplierName = field([/^(?:supplier|vendor|seller|from|المورد|البائع)\s*[:\-]\s*(.+)$/i]);
  result.invoiceNumber = field([
    /^(?:invoice\s*(?:no\.?|number|#)|inv\s*(?:no\.?|#)|فاتورة\s*رقم|رقم\s*الفاتورة)\s*[:\-#]?\s*([A-Za-z0-9][A-Za-z0-9\-/]*)/i,
  ]);
  const dateSource = field([/^(?:invoice\s*date|date|تاريخ\s*الفاتورة|التاريخ)\s*[:\-]\s*(.+)$/i])
    ?? rows.find((row) => /\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/.test(row) && !SKIP_ROW.test(row));
  if (dateSource) {
    const parsed = normalizeDateToken(dateSource);
    if (parsed) result.invoiceDate = parsed;
  }

  const amountField = (patterns: RegExp[]) => {
    for (const row of rows) {
      for (const pattern of patterns) {
        const match = row.match(pattern);
        const value = match?.[1] ? parseNumberToken(match[1]) : null;
        if (value !== null) return value;
      }
    }
    return undefined;
  };
  result.subtotal = amountField([/^(?:sub[\s-]*total|total\s*before\s*tax|الصافي|الإجمالي\s*قبل\s*الضريبة)\s*[:\-]?\s*([\d.,]+)/i]);
  result.tax = amountField([/^(?:vat|tax|الضريبة|ضريبة\s*القيمة\s*المضافة)\s*(?:\([^)]*\))?\s*[:\-]?\s*([\d.,]+)/i]);
  result.total = amountField([/^(?:grand\s*total|total\s*due|net\s*total|total\s*amount|total|الإجمالي|المجموع)\s*[:\-]?\s*([\d.,]+)/i]);

  for (const row of rows) {
    if (SKIP_ROW.test(row)) continue;
    if (!/\d/.test(row)) continue;
    const line = parseRow(row, warnings);
    if (line) result.lines.push(line);
  }

  if (result.total === undefined && result.subtotal !== undefined && result.tax !== undefined) {
    result.total = round(result.subtotal + result.tax, 2);
  }
  if (!result.supplierName) warnings.push("Supplier name was not recognised; choose or type it.");
  if (!result.invoiceNumber) warnings.push("Invoice number was not recognised; type it.");
  if (!result.invoiceDate) warnings.push("Invoice date was not recognised; pick it.");
  if (result.lines.length === 0) warnings.push("No line items were recognised; add them manually.");
  return result;
}

"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { parseInvoiceText } from "@/lib/pilot/invoice-text";

type Row = { key: string; description: string; quantity: string; unit: string; unitPrice: string };
const CATEGORIES = ["LINEN", "CHEMICALS", "OTHER"] as const;
const SOURCES = ["WHATSAPP_PDF", "WHATSAPP_PHOTO", "TEXT_PASTE", "MANUAL"] as const;

const errorText = (code: string | undefined, message: string | undefined, issues?: Array<{ message: string }>) => {
  if (code === "INVALID_INVOICE_INPUT") return issues?.[0]?.message ?? "Check the invoice fields.";
  if (code === "ORDER_CREATE_PERMISSION_REQUIRED") return "Your role cannot record invoices. Ask an owner or manager.";
  if (code === "PROPERTY_NOT_FOUND") return "This property is not available to your account.";
  return message ?? "The invoice could not be saved. Try again.";
};

/**
 * Pilot invoice intake — the photo/PDF relay fallback. The field operator
 * pastes the OCR text of an invoice (or types it) and reviews every extracted
 * field before saving; nothing is saved without review.
 */
export function PilotInvoiceIntake({ propertyId, today }: { propertyId: string; today: string }) {
  const router = useRouter();
  const counter = useRef(0);
  const [rawText, setRawText] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [supplierName, setSupplierName] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(today);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("LINEN");
  const [currency, setCurrency] = useState("EGP");
  const [source, setSource] = useState<(typeof SOURCES)[number]>("WHATSAPP_PDF");
  const [sourceReference, setSourceReference] = useState("");
  const [tax, setTax] = useState("");
  const [total, setTotal] = useState("");
  const [rows, setRows] = useState<Row[]>([{ key: "row-0", description: "", quantity: "", unit: "", unitPrice: "" }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  function readText() {
    setError(null);
    setSaved(null);
    const parsed = parseInvoiceText(rawText);
    if (parsed.supplierName) setSupplierName(parsed.supplierName);
    if (parsed.invoiceNumber) setInvoiceNumber(parsed.invoiceNumber);
    if (parsed.invoiceDate) setInvoiceDate(parsed.invoiceDate);
    if (parsed.tax !== undefined) setTax(String(parsed.tax));
    if (parsed.total !== undefined) setTotal(String(parsed.total));
    if (parsed.lines.length > 0) {
      setRows(parsed.lines.map((line) => {
        counter.current += 1;
        return {
          key: `row-${counter.current}`,
          description: line.description,
          quantity: line.quantity === undefined ? "" : String(line.quantity),
          unit: line.unit ?? "",
          unitPrice: line.unitPrice === undefined ? "" : String(line.unitPrice),
        };
      }));
    }
    setWarnings(parsed.warnings);
    if (parsed.lines.length === 0) setWarnings([...parsed.warnings, "No line items were read from the text; add them below."]);
  }

  const updateRow = (key: string, patch: Partial<Row>) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    setSaved(null);
  };
  const addRow = () => {
    counter.current += 1;
    setRows((current) => [...current, { key: `row-${counter.current}`, description: "", quantity: "", unit: "", unitPrice: "" }]);
  };
  const removeRow = (key: string) => {
    setRows((current) => (current.length === 1 ? [{ ...current[0], description: "", quantity: "", unit: "", unitPrice: "" }] : current.filter((row) => row.key !== key)));
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(null);
    if (!supplierName.trim() || !invoiceNumber.trim() || !invoiceDate) {
      setError("Supplier name, invoice number and invoice date are required.");
      return;
    }
    const lines: Array<{ description: string; quantity: number; unit?: string; unitPrice: number }> = [];
    for (const row of rows) {
      if (!row.description.trim()) continue;
      const quantity = Number(row.quantity);
      const unitPrice = Number(row.unitPrice);
      if (row.quantity.trim() === "" || !Number.isFinite(quantity) || quantity <= 0) {
        setError(`Enter a quantity above zero for "${row.description.trim()}".`);
        return;
      }
      if (row.unitPrice.trim() === "" || !Number.isFinite(unitPrice) || unitPrice < 0) {
        setError(`Enter a unit price of zero or more for "${row.description.trim()}".`);
        return;
      }
      lines.push({ description: row.description.trim(), quantity, ...(row.unit.trim() ? { unit: row.unit.trim() } : {}), unitPrice });
    }
    if (lines.length === 0) {
      setError("Add at least one line with a description, quantity and unit price.");
      return;
    }
    const payload = {
      supplierName: supplierName.trim(), invoiceNumber: invoiceNumber.trim(), invoiceDate, category,
      currency: currency.trim() || "EGP", source,
      ...(sourceReference.trim() ? { sourceReference: sourceReference.trim() } : {}),
      ...(tax.trim() !== "" ? { tax: Number(tax) } : {}),
      ...(total.trim() !== "" ? { total: Number(total) } : {}),
      lines,
    };
    if ((tax.trim() !== "" && !Number.isFinite(Number(tax))) || (total.trim() !== "" && !Number.isFinite(Number(total)))) {
      setError("Tax and total must be numbers.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/v2/pilot/properties/${encodeURIComponent(propertyId)}/invoices`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => null) as
        | { error?: string; message?: string; issues?: Array<{ message: string }>; invoice?: { supplierName: string; invoiceNumber: string; total: string } }
        | null;
      if (!response.ok) {
        setError(errorText(body?.error, body?.message, body?.issues));
        return;
      }
      setSaved(`Recorded ${body?.invoice?.invoiceNumber ?? invoiceNumber} from ${body?.invoice?.supplierName ?? supplierName} — total ${body?.invoice?.total ?? total} ${currency.toUpperCase()}.`);
      setRawText(""); setWarnings([]); setSupplierName(""); setInvoiceNumber(""); setSourceReference(""); setTax(""); setTotal("");
      counter.current += 1;
      setRows([{ key: `row-${counter.current}`, description: "", quantity: "", unit: "", unitPrice: "" }]);
      router.refresh();
    } catch {
      setError("The service is unavailable. The invoice was not saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="ops-form">
      <summary className="btn btn-ghost">Record an external supplier invoice (photo / PDF relay)</summary>
      <form className="ops-form" onSubmit={submit} noValidate style={{ marginTop: 12 }}>
        <label className="ops-field">Paste invoice text (OCR or caption)
          <textarea rows={4} value={rawText} onChange={(event) => setRawText(event.target.value)}
            placeholder={"Supplier: Delta Linen\nInvoice No: INV-1042\nDate: 20/12/2026\nBath towel 70x140   200   85.00   17000.00\nTotal: 17000.00"} />
        </label>
        <div className="ops-actions">
          <button type="button" className="btn btn-ghost" onClick={readText} disabled={busy || rawText.trim() === ""}>Read text into the form</button>
          <small>Nothing is saved until you review the fields and press Save invoice.</small>
        </div>
        {warnings.length > 0 ? (
          <ul className="ops-lead" style={{ margin: 0, paddingInlineStart: 20 }}>
            {warnings.map((warning, index) => <li key={index}>{warning}</li>)}
          </ul>
        ) : null}
        <div className="ops-form-grid">
          <label className="ops-field">Supplier
            <input type="text" value={supplierName} onChange={(event) => setSupplierName(event.target.value)} required />
          </label>
          <label className="ops-field">Invoice number
            <input type="text" value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} required />
          </label>
          <label className="ops-field">Invoice date
            <input type="date" value={invoiceDate} onChange={(event) => setInvoiceDate(event.target.value)} required />
          </label>
          <label className="ops-field">Category
            <select value={category} onChange={(event) => setCategory(event.target.value as (typeof CATEGORIES)[number])}>
              {CATEGORIES.map((option) => <option key={option} value={option}>{option.toLowerCase()}</option>)}
            </select>
          </label>
          <label className="ops-field">Currency
            <input type="text" value={currency} maxLength={3} onChange={(event) => setCurrency(event.target.value)} />
          </label>
          <label className="ops-field">Source
            <select value={source} onChange={(event) => setSource(event.target.value as (typeof SOURCES)[number])}>
              {SOURCES.map((option) => <option key={option} value={option}>{option.replaceAll("_", " ").toLowerCase()}</option>)}
            </select>
          </label>
          <label className="ops-field">Source reference
            <input type="text" value={sourceReference} placeholder="WhatsApp message or file name" onChange={(event) => setSourceReference(event.target.value)} />
          </label>
          <label className="ops-field">Tax
            <input type="number" inputMode="decimal" min={0} step={0.01} value={tax} onChange={(event) => setTax(event.target.value)} />
          </label>
          <label className="ops-field">Invoice total (optional)
            <input type="number" inputMode="decimal" min={0} step={0.01} value={total} placeholder="computed from lines + tax" onChange={(event) => setTotal(event.target.value)} />
          </label>
        </div>
        <fieldset className="ops-form">
          <legend>Lines</legend>
          {rows.map((row, index) => (
            <div className="ops-form-grid" key={row.key}>
              <label className="ops-field">Description
                <input type="text" value={row.description} aria-label={`Line ${index + 1} description`} onChange={(event) => updateRow(row.key, { description: event.target.value })} />
              </label>
              <label className="ops-field">Quantity
                <input type="number" inputMode="decimal" min={0} step={0.001} value={row.quantity} aria-label={`Line ${index + 1} quantity`} onChange={(event) => updateRow(row.key, { quantity: event.target.value })} />
              </label>
              <label className="ops-field">Unit
                <input type="text" value={row.unit} placeholder="piece / kg / litre" aria-label={`Line ${index + 1} unit`} onChange={(event) => updateRow(row.key, { unit: event.target.value })} />
              </label>
              <label className="ops-field">Unit price
                <input type="number" inputMode="decimal" min={0} step={0.001} value={row.unitPrice} aria-label={`Line ${index + 1} unit price`} onChange={(event) => updateRow(row.key, { unitPrice: event.target.value })} />
              </label>
              <div className="ops-actions">
                <button type="button" className="btn btn-ghost" onClick={() => removeRow(row.key)} disabled={busy}>Remove</button>
              </div>
            </div>
          ))}
          <div className="ops-actions">
            <button type="button" className="btn btn-ghost" onClick={addRow} disabled={busy}>Add line</button>
          </div>
        </fieldset>
        <div className="ops-actions">
          <button type="submit" className="btn btn-blue" disabled={busy}>{busy ? "Saving…" : "Save invoice"}</button>
        </div>
        {error ? <p role="alert" className="workspace-status">{error}</p> : null}
        {saved ? <p role="status" className="workspace-status">{saved}</p> : null}
      </form>
    </details>
  );
}

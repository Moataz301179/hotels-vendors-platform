'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, RefreshCw, Upload } from 'lucide-react';
import styles from './supplier-stock.module.css';

/**
 * Supplier stock upload: choose a file, preview it in the browser, then save.
 * Columns match POST /api/v2/supplier/stock exactly. Nothing is sent until the
 * supplier presses "Save stock". This page disables a second save of the same
 * selection; it does not claim the server rejects repeats of a file.
 */

export const STOCK_TEMPLATE_HEADERS = [
  'sku', 'supplierSku', 'quantity', 'unitOfMeasure', 'location', 'barcode', 'gtin', 'unspsc', 'description', 'images', 'remarks',
] as const;
export const STOCK_MAX_ROWS = 1000;

export type StockItem = {
  sku: string;
  supplierSku: string;
  quantity: number;
  unitOfMeasure: string;
  location: string;
  barcode?: string;
  gtin?: string;
  unspsc?: string;
  description?: string;
  images?: string[];
  remarks?: string;
};

type ParsedRow = { line: number; item: StockItem };
type SaveFailure = { sku: string; error: string };
type SaveResult = { created: number; failures: SaveFailure[]; total: number };

const ALIASES: Record<string, string> = {
  sku: 'sku',
  suppliersku: 'supplierSku', 'supplier sku': 'supplierSku', 'supplier_sku': 'supplierSku',
  quantity: 'quantity', qty: 'quantity',
  unitofmeasure: 'unitOfMeasure', uom: 'unitOfMeasure', unit: 'unitOfMeasure', 'unit of measure': 'unitOfMeasure', 'unit_of_measure': 'unitOfMeasure',
  location: 'location', warehouse: 'location',
  barcode: 'barcode', gtin: 'gtin', unspsc: 'unspsc', remarks: 'remarks', notes: 'remarks',
  description: 'description', 'item description': 'description', product_description: 'description',
  images: 'images', 'image urls': 'images', product_images: 'images',
};

function normaliseRow(raw: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    const canonical = ALIASES[key.trim().toLowerCase()];
    if (canonical && out[canonical] === undefined) out[canonical] = String(value ?? '').trim();
  }
  return out;
}

/** Pure validation, exported for tests. `rows` are sheet rows keyed by header. */
export function validateStockRows(rows: Record<string, unknown>[]): { valid: ParsedRow[]; errors: string[]; tooMany: boolean } {
  const valid: ParsedRow[] = [];
  const errors: string[] = [];
  const nonEmpty = rows.map((r, i) => ({ r: normaliseRow(r), line: i + 2 })).filter(({ r }) => Object.values(r).some((v) => v !== ''));
  if (nonEmpty.length > STOCK_MAX_ROWS) return { valid, errors: [`The file has ${nonEmpty.length} rows. The limit is ${STOCK_MAX_ROWS} per upload. Split it and upload in parts.`], tooMany: true };
  for (const { r, line } of nonEmpty) {
    const missing = (['sku', 'supplierSku', 'unitOfMeasure', 'location'] as const).filter((k) => !r[k]);
    if (missing.length) { errors.push(`Row ${line}: missing ${missing.join(', ')}`); continue; }
    if (r.sku.length > 100 || r.supplierSku.length > 100) { errors.push(`Row ${line}: sku or supplierSku is longer than 100 characters`); continue; }
    if (r.unitOfMeasure.length > 50 || r.location.length > 100) { errors.push(`Row ${line}: unitOfMeasure (max 50) or location (max 100) is too long`); continue; }
    const quantity = Number(r.quantity);
    if (r.quantity === '' || !Number.isInteger(quantity) || quantity < 0) { errors.push(`Row ${line}: quantity must be a whole number, 0 or more`); continue; }
    if ((r.barcode ?? '').length > 50) { errors.push(`Row ${line}: barcode is longer than 50 characters`); continue; }
    if ((r.gtin ?? '').length > 14) { errors.push(`Row ${line}: gtin is longer than 14 characters`); continue; }
    if ((r.unspsc ?? '').length > 8) { errors.push(`Row ${line}: unspsc is longer than 8 characters`); continue; }
    if ((r.description ?? '').length > 1000) { errors.push(`Row ${line}: description is longer than 1000 characters`); continue; }
    if ((r.images ?? '')) {
      try {
        const parsed = JSON.parse(r.images);
        if (!Array.isArray(parsed) || parsed.some((u: string) => typeof u !== 'string' || !u.startsWith('http'))) {
          errors.push(`Row ${line}: images must be a JSON array of URL strings`);
        } else if (parsed.length > 10) {
          errors.push(`Row ${line}: images must have at most 10 entries`);
        }
      } catch {
        errors.push(`Row ${line}: images must be a JSON array of URL strings, e.g. ["https://example.com/img.jpg"]`);
      }
    }
    if ((r.remarks ?? '').length > 500) { errors.push(`Row ${line}: remarks are longer than 500 characters`); continue; }
    const item: StockItem = { sku: r.sku, supplierSku: r.supplierSku, quantity, unitOfMeasure: r.unitOfMeasure, location: r.location };
    if (r.barcode) item.barcode = r.barcode;
    if (r.gtin) item.gtin = r.gtin;
    if (r.unspsc) item.unspsc = r.unspsc;
    if (r.description) item.description = r.description;
    if (r.images) {
      try { item.images = JSON.parse(r.images); } catch { /* invalid images handled by error above */ }
    }
    if (r.remarks) item.remarks = r.remarks;
    valid.push({ line, item });
  }
  if (valid.length === 0 && errors.length === 0) errors.push('No stock rows found. Check the first sheet has the template headers in row 1.');
  return { valid, errors, tooMany: false };
}

function downloadTemplate() {
  const csv = `${STOCK_TEMPLATE_HEADERS.join(',')}\r\n`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hotelsvendors-stock-template.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export type SavedStockItem = {
  stockId: string; sku: string; supplierSku: string; quantity: number;
  unitOfMeasure: string; location: string | null; status: string; capturedAt: string;
  description?: string | null;
  images?: string[] | null;
};
type SavedStockState =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; items: SavedStockItem[]; priv: boolean };

export function SupplierStockClient() {
  const [savedStock, setSavedStock] = useState<SavedStockState>({ phase: 'loading' });
  const loadSeq = useRef(0);
  /** Reads GET /api/v2/supplier/stock ({ inventory }). A failed read is never shown as empty stock. */
  const loadSavedStock = useCallback(async () => {
    const seq = ++loadSeq.current;
    setSavedStock({ phase: 'loading' });
    try {
      const res = await fetch('/api/v2/supplier/stock', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (seq !== loadSeq.current) return;
      if (!res.ok || !data || !Array.isArray(data.inventory)) {
        setSavedStock({ phase: 'error', message: res.ok
          ? 'The saved stock list came back in an unexpected form. Try Refresh.'
          : data?.error === 'SUPPLIER_ROLE_REQUIRED' ? 'Only a supplier account can view saved stock.'
          : data?.error === 'UNAUTHENTICATED' ? 'Your session has ended. Sign in again to see saved stock.'
          : `Could not load saved stock (${data?.error ?? res.status}). This does not mean the list is empty.` });
        return;
      }
      setSavedStock({ phase: 'ready', items: data.inventory as SavedStockItem[], priv: data.visibility === 'PRIVATE' });
    } catch {
      if (seq !== loadSeq.current) return;
      setSavedStock({ phase: 'error', message: 'Could not reach the server to load saved stock. This does not mean the list is empty.' });
    }
  }, []);
  useEffect(() => { void loadSavedStock(); }, [loadSavedStock]);

  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<SaveResult | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => { setRows([]); setErrors([]); setSaved(null); setSaveError(null); };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] ?? null);
    reset();
  };

  const handlePreview = async () => {
    if (!file) { setErrors(['Choose a file first.']); return; }
    setChecking(true);
    reset();
    try {
      const XLSX = await import('xlsx' as any);
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json(ws, { defval: '', raw: false }) as Record<string, unknown>[];
      const { valid, errors: errs } = validateStockRows(raw);
      setRows(valid);
      setErrors(errs);
    } catch (e) {
      setErrors([e instanceof Error ? `Could not read the file: ${e.message}` : 'Could not read the file.']);
    } finally {
      setChecking(false);
    }
  };

  const handleSave = async () => {
    if (rows.length === 0 || saving || saved) return;
    setSaving(true);
    setSaveError(null);
    try {
      const isCsv = file?.name.toLowerCase().endsWith('.csv');
      const res = await fetch('/api/v2/supplier/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: rows.map((r) => r.item), source: isCsv ? 'CSV' : 'EXCEL' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const reason = data?.error === 'SUPPLIER_ROLE_REQUIRED'
          ? 'Only a supplier account can save stock. Sign in with the supplier account, then check your saved stock before uploading again.'
          : data?.error === 'UNAUTHENTICATED'
            ? 'Your session has ended. Sign in again, then check your saved stock before uploading the file again.'
            : `The upload did not complete (${data?.error ?? res.status}). Some rows may have been saved. Check your saved stock before uploading again.`;
        setSaveError(reason);
        void loadSavedStock();
        return;
      }
      setSaved({
        created: Number(data.created ?? 0),
        failures: Array.isArray(data.errors) ? data.errors : [],
        total: rows.length,
      });
      void loadSavedStock();
    } catch {
      setSaveError('The connection failed. We cannot tell whether any stock was saved. Check your saved stock below before uploading again.');
      void loadSavedStock();
    } finally {
      setSaving(false);
    }
  };

  const failedCount = saved ? saved.failures.length : 0;

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">Supplier Stock Upload</span>
        <h1 className="sr-only">Supplier stock upload</h1>
        <h2>Upload your stock file. Check it. Then save.</h2>
        <p>Use the template (CSV or Excel). Nothing is saved until you press Save stock. If an upload shows an error, check your saved stock before trying again.</p>
      </div>
      <div className={styles.metrics} aria-label="Stock upload summary">
        <div className={styles.metric}><span>Rows ready</span><strong>{rows.length}</strong></div>
        <div className={styles.metric}><span>Rows to fix</span><strong>{errors.length}</strong></div>
        <div className={styles.metric}><span>Saved</span><strong>{saved ? saved.created : 0}</strong></div>
      </div>
    </header>

    <section className={styles.section} aria-labelledby="excel-upload-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Step 1 and 2</span>
          <h2 id="excel-upload-title">Choose your file and check it</h2>
          <p>Required columns: sku, supplierSku, quantity (whole number), unitOfMeasure, location. Optional: barcode, gtin, unspsc, description, images (JSON array of URLs), remarks. Up to {STOCK_MAX_ROWS} rows per file. Row 1 holds the headers.</p>
        </div>
        <FileSpreadsheet size={24} aria-hidden="true" />
      </div>
      <div className={styles.uploadArea}>
        <button type="button" className={styles.btnUpload} onClick={downloadTemplate}>
          <Download size={20} aria-hidden="true" /> Download template (CSV)
        </button>
        <input type="file" ref={inputRef} accept=".xlsx,.xls,.csv" onChange={handleFile} hidden id="stock-file" />
        <label htmlFor="stock-file" className={styles.btnUpload}>
          <Upload size={20} aria-hidden="true" /> {file ? 'Choose another file' : 'Choose file'}
        </label>
        <button type="button" className="btn btn-blue" onClick={handlePreview} disabled={checking || !file}>
          {checking ? 'Checking…' : 'Check file'}
        </button>
      </div>
      {file && <p className={styles.empty}>Selected: {file.name}</p>}
    </section>

    {errors.length > 0 && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">
      <strong><AlertCircle size={16} aria-hidden="true" /> {errors.length} {errors.length === 1 ? 'problem' : 'problems'} found. These rows will not be saved.</strong>
      <ul>{errors.slice(0, 50).map((e, i) => <li key={i}>{e}</li>)}</ul>
      {errors.length > 50 && <p>…and {errors.length - 50} more.</p>}
    </div>}

    <section className={styles.section} aria-labelledby="results-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Step 3</span>
          <h2 id="results-title">Review and save</h2>
          <p>{rows.length > 0 ? `${rows.length} rows are ready to save.` : 'Rows that pass the check appear here.'}</p>
        </div>
        <CheckCircle2 size={24} aria-hidden="true" />
      </div>
      {rows.length === 0 ? <p className={styles.empty}>No rows yet. Choose a file and press Check file.</p> : (
        <div className={styles.table}>
          <table className="table">
            <thead>
              <tr><th>SKU</th><th>Supplier SKU</th><th>Quantity</th><th>Unit</th><th>Location</th><th>Description</th><th>Images</th><th>Barcode</th></tr>
            </thead>
            <tbody>
              {rows.slice(0, 200).map(({ item, line }) => (
                <tr key={line}>
                  <td>{item.sku}</td><td>{item.supplierSku}</td>
                  <td className={styles.numeric}>{item.quantity}</td>
                  <td>{item.unitOfMeasure}</td><td>{item.location}</td>
                  <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.description ?? '—'}</td>
                  <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.images?.length ? `${item.images.length} image(s)` : '—'}</td>
                  <td className={styles.uuid}>{item.barcode ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 200 && <p className={styles.empty}>Showing the first 200 of {rows.length} rows. All {rows.length} will be saved.</p>}
        </div>
      )}
      <div className={styles.uploadArea}>
        <button type="button" className="btn btn-blue" onClick={handleSave} disabled={rows.length === 0 || saving || !!saved}>
          {saving ? 'Saving…' : saved ? 'Saved' : `Save stock (${rows.length})`}
        </button>
      </div>
      {saveError && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{saveError}</div>}
      {saved && <div className={`${styles.notice} ${failedCount > 0 ? styles.noticeError : styles.noticeOk}`} role="status">
        <strong>{saved.created} of {saved.total} rows saved.</strong>
        {failedCount > 0 && <>
          <p>{failedCount} {failedCount === 1 ? 'row was' : 'rows were'} not saved:</p>
          <ul>{saved.failures.slice(0, 50).map((f, i) => <li key={i}>{f.sku}: {f.error}</li>)}</ul>
        </>}
        <p>Before uploading this file again, check your saved stock. Rows that were saved may be rejected as duplicates or recorded again.</p>
      </div>}
    </section>

    <section className={styles.section} aria-labelledby="saved-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Saved stock</span>
          <h2 id="saved-title">What is saved on your account</h2>
          <p>{savedStock.phase === 'ready' ? `${savedStock.items.length} saved ${savedStock.items.length === 1 ? 'row' : 'rows'}.` : 'Read from the server, not from this page.'}</p>
        </div>
        <button type="button" className={styles.btnUpload} onClick={() => void loadSavedStock()} disabled={savedStock.phase === 'loading'}>
          <RefreshCw size={16} aria-hidden="true" /> {savedStock.phase === 'loading' ? 'Loading…' : 'Refresh'}
        </button>
      </div>
      {savedStock.phase === 'loading' && <p className={styles.empty} role="status">Loading saved stock…</p>}
      {savedStock.phase === 'error' && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{savedStock.message}</div>}
      {savedStock.phase === 'ready' && savedStock.priv && <p className={`${styles.notice} ${styles.noticeInfo}`} role="note">Private to your account. Saving stock here does not publish it to buyers or to the catalogue.</p>}
      {savedStock.phase === 'ready' && (savedStock.items.length === 0
        ? <p className={styles.empty}>No saved stock found on this account.</p>
        : <div className={styles.table}>
            <table className="table">
              <thead><tr><th>SKU</th><th>Supplier SKU</th><th>Quantity</th><th>Unit</th><th>Location</th><th>Description</th><th>Images</th><th>Saved</th></tr></thead>
              <tbody>
                {savedStock.items.slice(0, 100).map((it) => (
                  <tr key={it.stockId}>
                    <td>{it.sku}</td><td>{it.supplierSku}</td>
                    <td className={styles.numeric}>{it.quantity}</td>
                    <td>{it.unitOfMeasure}</td><td>{it.location ?? '—'}</td>
                    <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.description ?? '—'}</td>
                    <td style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.images?.length ? `${it.images.length} image(s)` : '—'}</td>
                    <td>{String(it.capturedAt).slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {savedStock.items.length > 100 && <p className={styles.empty}>Showing the newest 100 of {savedStock.items.length} saved rows.</p>}
          </div>)}
    </section>

    <p className={styles.disclaimer}>
      Hotels Vendors operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.
    </p>
  </div>;
}

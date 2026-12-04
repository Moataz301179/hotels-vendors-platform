'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, ImageIcon, Upload, XCircle } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './supplier-stock.module.css';

type StockRow = {
  sku: string;
  barcode: string;
  size: string | null;
  batch: string | null;
  expiry: string | null;
  qty: number;
  creditPrice: number;
  cashPrice: number;
  bufferBps: number;
  bufferPct: string;
  blocked: boolean;
  blockReason: string | null;
  matched: boolean;
};

type UploadResult = { rows: StockRow[]; errors: string[] };

export function SupplierStockClient() {
  const [file, setFile] = useState<File | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [results, setResults] = useState<StockRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (preview) URL.revokeObjectURL(preview);
    return () => { if (preview) URL.revokeObjectURL(preview); };
  }, [preview]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setResults([]);
    setErrors([]);
  };

  const handlePhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    setPhotoFiles(files);
    if (files.length > 0) {
      if (preview) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(files[0]));
    }
  };

  const parseExcel = useCallback(async (f: File): Promise<UploadResult> => {
    const XLSX = await import('xlsx' as any);
    const data = await f.arrayBuffer();
    const wb = XLSX.read(data, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
    const stockRows: StockRow[] = [];
    const errs: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const sku = String(r.sku ?? r.SKU ?? '').trim();
      const barcode = String(r.barcode ?? r.Barcode ?? '').trim();
      const size = String(r.size ?? r.Size ?? '').trim() || null;
      const batch = String(r.batch ?? r.Batch ?? '').trim() || null;
      const expiry = String(r.expiry ?? r.Expiry ?? '').trim() || null;
      const qty = Number(r.qty ?? r.Qty ?? r.quantity ?? 0);
      const creditPrice = Number(r.creditPrice ?? r.CreditPrice ?? r['Credit Price'] ?? 0);
      const cashPrice = Number(r.cashPrice ?? r.CashPrice ?? r['Cash Price'] ?? 0);

      if (!sku || !barcode) { errs.push(`Row ${i + 2}: missing SKU or Barcode`); continue; }
      if (!Number.isFinite(qty) || qty <= 0) { errs.push(`Row ${i + 2}: invalid qty`); continue; }
      if (!Number.isFinite(creditPrice) || creditPrice <= 0) { errs.push(`Row ${i + 2}: invalid creditPrice`); continue; }
      if (!Number.isFinite(cashPrice) || cashPrice < 0) { errs.push(`Row ${i + 2}: invalid cashPrice`); continue; }

      const bufferBps = creditPrice > 0 ? Math.round(((creditPrice - cashPrice) / creditPrice) * 10000) : 0;
      const bufferPct = `${(bufferBps / 100).toFixed(1)}%`;
      const blocked = bufferBps < 800;
      const blockReason = blocked ? `Buffer ${bufferBps} bps < 800 bps minimum` : null;

      stockRows.push({ sku, barcode, size, batch, expiry, qty, creditPrice, cashPrice, bufferBps, bufferPct, blocked, blockReason, matched: false });
    }
    return { rows: stockRows, errors: errs };
  }, []);

  const handleUpload = async () => {
    if (!file) { setErrors(['No file selected']); return; }
    setLoading(true);
    setErrors([]);
    try {
      const res = await parseExcel(file);
      setResults(res.rows);
      setErrors(res.errors);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : 'Excel parse failed']);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoMapping = async () => {
    if (photoFiles.length === 0) { setErrors(['No photo selected']); return; }
    setLoading(true);
    setErrors([]);
    try {
      const form = new FormData();
      photoFiles.forEach(f => form.append('photos', f));
      const res = await fetch('/api/v2/supplier/stock/photo-map', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Photo mapping failed');
      setResults(data.rows ?? []);
      setErrors(data.errors ?? []);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : 'Photo mapping failed']);
    } finally {
      setLoading(false);
    }
  };

  const blockedCount = results.filter(r => r.blocked).length;

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">Supplier Stock Upload</span>
        <h1 className="sr-only">Supplier stock upload</h1>
        <h2>Upload Excel or photos. Buffer {'<'} 8% = BLOCKED row.</h2>
        <p>Excel: sku, barcode, size, batch, expiry, qty, creditPrice, cashPrice. Photos: invoice / price list → human confirm before catalog. Buffer = (credit - cash) / credit.</p>
      </div>
      <div className={styles.metrics} aria-label="Stock upload summary">
        <div className={styles.metric}><span>Rows</span><strong>{results.length}</strong></div>
        <div className={styles.metric}><span>Blocked</span><strong>{blockedCount}</strong></div>
        <div className={styles.metric}><span>Photos</span><strong>{photoFiles.length}</strong></div>
      </div>
    </header>

    {errors.length > 0 && <div className={`${styles.notice} ${styles.noticeError}`} role="alert"><ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul></div>}

    <section className={styles.section} aria-labelledby="excel-upload-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Excel upload</span>
          <h2 id="excel-upload-title">Upload stock via Excel</h2>
          <p>Headers: sku, barcode, size, batch, expiry, qty, creditPrice, cashPrice. Buffer {'<'} 8% → BLOCKED row.</p>
        </div>
        <FileSpreadsheet size={24} aria-hidden="true" />
      </div>
      <div className={styles.uploadArea}>
        <input type="file" ref={fileInputRef} accept=".xlsx,.xls" onChange={handleFile} hidden id="stock-file" />
        <label htmlFor="stock-file" className={styles.btnUpload}>
          <Upload size={20} aria-hidden="true" /> Choose Excel file
        </label>
        <button className="btn btn-blue" onClick={handleUpload} disabled={loading || !file}>
          {loading ? 'Validating…' : 'Validate & preview'}
        </button>
      </div>
    </section>

    <section className={styles.section} aria-labelledby="photo-mapping-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Photo / WhatsApp mapping</span>
          <h2 id="photo-mapping-title">Upload invoice / price list photos</h2>
          <p>Supplier sends photo. Map to SKU + barcode + expiry. Human CONFIRM before catalog. Never auto-accept AI mapping.</p>
        </div>
        <ImageIcon size={24} aria-hidden="true" />
      </div>
      <div className={styles.uploadArea}>
        <input type="file" ref={photoInputRef} accept="image/*" multiple onChange={handlePhotos} hidden id="stock-photos" />
        <label htmlFor="stock-photos" className={styles.btnUpload}>
          <ImageIcon size={20} aria-hidden="true" /> Choose photos
        </label>
        <button className="btn btn-blue" onClick={handlePhotoMapping} disabled={loading || photoFiles.length === 0}>
          {loading ? 'Mapping…' : 'Map with human confirm'}
        </button>
      </div>
      {preview && <img src={preview} alt="Photo preview" className={styles.preview} />}
    </section>

    <section className={styles.section} aria-labelledby="results-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Validated rows</span>
          <h2 id="results-title">Buffer check results</h2>
          <p>GREEN = buffer ≥ 8%. RED = BLOCKED (buffer {'<'} 8%).</p>
        </div>
        <CheckCircle2 size={24} aria-hidden="true" />
      </div>
      {results.length === 0 ? <p className={styles.empty}>No rows. Upload Excel or photos to validate.</p> : (
        <div className={styles.table}>
          <table className="table">
            <thead>
              <tr>
                <th>SKU</th><th>Barcode</th><th>Size</th><th>Batch</th><th>Expiry</th>
                <th>Qty</th><th>Credit</th><th>Cash</th><th>Buffer</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => (
                <tr key={r.sku + i} className={r.blocked ? styles.rowBlocked : ''}>
                  <td>{r.sku}</td><td className={styles.uuid}>{r.barcode}</td>
                  <td>{r.size ?? '—'}</td><td>{r.batch ?? '—'}</td><td>{r.expiry ?? '—'}</td>
                  <td className={styles.numeric}>{r.qty}</td>
                  <td className={styles.numeric}>{r.creditPrice.toLocaleString('en-EG')} EGP</td>
                  <td className={styles.numeric}>{r.cashPrice.toLocaleString('en-EG')} EGP</td>
                  <td className={styles.numeric}>{r.bufferPct}</td>
                  <td><span className={`chip ${r.blocked ? styles.chipBlocked : styles.chipOk}`}>{r.blocked ? 'BLOCKED' : 'OK'}</span>
                    {r.blocked && <span className={styles.blockReason}>{r.blockReason}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>

    <p className={styles.disclaimer}>
      HOTELSVENDORS records procurement workflow evidence. External parties retain their own decision, contracting and settlement obligations.
    </p>
  </div>;
}
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, Upload, XCircle } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './supplier-stock.module.css';

type StockRow = {
  productName?: string | null;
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
type StoredStock = { stockId:string; productName:string|null; sku:string; quantity:number; unitOfMeasure:string; creditPrice:number|null; cashPrice:number|null; location:string; capturedAt:string };

const PREVIEW_NOTES = 'Excel stock preview';

export function SupplierStockClient() {
  const [file, setFile] = useState<File | null>(null);
  const [results, setResults] = useState<StockRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [unit, setUnit] = useState('piece');
  const [stockLocation, setStockLocation] = useState('main store');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [previewHash, setPreviewHash] = useState('');
  const [inventoryCount, setInventoryCount] = useState<number | null>(null);
  const [inventory, setInventory] = useState<StoredStock[]>([]);
  const emptyManual = { sku: '', barcode: '', size: '', batch: '', expiry: '', quantity: '', creditPrice: '', cashPrice: '' };
  const [manual, setManual] = useState(emptyManual);
  const [manualBusy, setManualBusy] = useState(false);
  const [manualMessage, setManualMessage] = useState('');
  const [manualError, setManualError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setResults([]);
    setErrors([]);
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
      const productName = String(r.productName ?? r['Product Name'] ?? r.name ?? r.Name ?? '').trim() || null;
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
      const blockReason = blocked ? `Cash price is ${bufferPct.replace('.0','')} below credit price, needs at least 8%` : null;

      stockRows.push({ productName, sku, barcode, size, batch, expiry, qty, creditPrice, cashPrice, bufferBps, bufferPct, blocked, blockReason, matched: false });
    }
    return { rows: stockRows, errors: errs };
  }, []);

  const loadInventory = useCallback(async () => {
    try {
      const data = await requestJson<{ count: number; inventory: StoredStock[] }>('/api/v2/supplier/stock');
      setInventoryCount(data.count);
      setInventory(data.inventory ?? []);
    } catch {
      setInventoryCount(null);
    }
  }, []);

  useEffect(() => { void loadInventory(); }, [loadInventory]);

  const handleSave = async () => {
    const rows = results.filter((row) => !row.blocked);
    if (rows.length === 0) { setErrors(['No validated rows to save. Blocked rows are not stored.']); return; }
    setSaving(true);
    setErrors([]);
    setSaved('');
    try {
      if (!previewHash) throw new Error('Validate and preview the unchanged workbook before confirming.');
      const data = await requestJson<{ created: number; updated: number; rejected: number; errors: { sku: string; error: string }[] }>('/api/v2/supplier/stock', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          source: 'EXCEL',
          mode: 'CONFIRM',
          expectedPreviewHash: previewHash,
          notes: PREVIEW_NOTES,
          items: rows.map((row) => ({
            sku: row.sku,
            supplierSku: row.sku,
            barcode: row.barcode || null,
            size: row.size,
            batch: row.batch,
            expiry: row.expiry,
            quantity: row.qty,
            unitOfMeasure: unit,
            location: stockLocation,
            creditPrice: row.creditPrice,
            cashPrice: row.cashPrice,
          })),
        }),
      });
      setSaved(`${data.created} rows stored, ${data.updated} updated${data.rejected ? `, ${data.rejected} rejected by the server` : ''}.`);
      setPreviewHash('');
      if (data.errors?.length) setErrors(data.errors.map((entry) => `${entry.sku}: ${entry.error}`));
      await loadInventory();
    } catch (e) {
      setErrors([e instanceof Error && e.message === 'STOCK_PREVIEW_CONFIRMATION_REQUIRED' ? 'The workbook changed since it was checked. Validate and preview it again before saving.' : e instanceof Error ? e.message : 'Stock save failed']);
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async () => {
    if (!file) { setErrors(['No file selected']); return; }
    setLoading(true);
    setErrors([]);
    try {
      const res = await parseExcel(file);
      const items=res.rows.map(row=>({sku:row.sku,supplierSku:row.sku,barcode:row.barcode||null,size:row.size,batch:row.batch,expiry:row.expiry,quantity:row.qty,unitOfMeasure:unit,location:stockLocation,creditPrice:row.creditPrice,cashPrice:row.cashPrice}));
      const preview=await requestJson<{previewHash:string;rows:Array<{supplierSku:string;valid:boolean;errors:string[]}>;errors:Array<{row:number;sku:string;errors:string[]}>}>('/api/v2/supplier/stock',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({source:'EXCEL',mode:'PREVIEW',items,notes:PREVIEW_NOTES})});
      const bySku=new Map(preview.rows.map(row=>[row.supplierSku,row]));
      setResults(res.rows.map(row=>{const server=bySku.get(row.sku);return {...row,blocked:server?!server.valid:row.blocked,blockReason:server?.errors.join(', ')||row.blockReason}}));
      setErrors([...res.errors,...preview.errors.map(error=>`Row ${error.row}: ${error.errors.join(', ')}`)]);
      setPreviewHash(preview.previewHash);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : 'Excel parse failed']);
    } finally {
      setLoading(false);
    }
  };

  const manualCredit = Number(manual.creditPrice);
  const manualCash = Number(manual.cashPrice);
  const manualGapPct = manualCredit > 0 && manual.cashPrice !== '' ? ((manualCredit - manualCash) / manualCredit) * 100 : null;
  const manualReady = manual.sku.trim() !== '' && manual.quantity !== '' && Number.isInteger(Number(manual.quantity)) && Number(manual.quantity) >= 0
    && manualCredit > 0 && manual.cashPrice !== '' && manualCash >= 0 && manualGapPct !== null && manualGapPct >= 8;

  async function addManual(event: React.FormEvent) {
    event.preventDefault();
    if (!manualReady) return;
    setManualBusy(true); setManualError(''); setManualMessage('');
    try {
      const sku = manual.sku.trim();
      const data = await requestJson<{ created: number; updated: number; rejected: number; errors: { sku: string; error: string }[] }>('/api/v2/supplier/stock', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ source: 'MANUAL', mode: 'CONFIRM', notes: 'Added by hand on the stock screen', items: [{
          sku, supplierSku: sku, barcode: manual.barcode.trim() || null, size: manual.size.trim() || null, batch: manual.batch.trim() || null,
          expiry: manual.expiry.trim() || null, quantity: Number(manual.quantity), unitOfMeasure: unit, location: stockLocation,
          creditPrice: manualCredit, cashPrice: manualCash,
        }] }),
      });
      if (data.rejected || data.errors?.length) { setManualError('This product was not accepted. Check the SKU and that the cash price is at least 8% below the credit price.'); }
      else { setManualMessage(data.updated ? `Stock for ${sku} updated.` : `${sku} added to your stock.`); setManual(emptyManual); await loadInventory(); }
    } catch (error) { setManualError(error instanceof Error && !/^[A-Z0-9_]{4,}$/.test(error.message) ? error.message : 'Could not save this product. Check your details and try again.'); }
    finally { setManualBusy(false); }
  }
  const setField = (key: keyof typeof emptyManual) => (event: React.ChangeEvent<HTMLInputElement>) => setManual(current => ({ ...current, [key]: event.target.value }));

  const blockedCount = results.filter(r => r.blocked).length;

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">Supplier stock</span>
        <h2>Add stock by hand or from a spreadsheet.</h2>
        <p>Add a product below, or use an Excel file with sku, barcode, size, batch, expiry, qty, creditPrice and cashPrice. Rows that need correction are shown before anything is saved.</p>
      </div>
      <div className={styles.metrics} aria-label="Stock upload summary">
        <div className={styles.metric}><span>Rows</span><strong>{results.length}</strong></div>
        <div className={styles.metric}><span>Blocked</span><strong>{blockedCount}</strong></div>
      </div>
    </header>

    {inventory.length>0 ? <section className={styles.section} aria-labelledby="stored-stock-title"><div className={styles.sectionHead}><div><span className="eyebrow">Stored stock</span><h2 id="stored-stock-title">Current supplier stock</h2><p>Product names come from your catalogue records. Hotels never see this stock. When a hotel asks you for a catalogue product whose SKU matches a row here, your answer starts from this row's price and you cannot offer more than is stored. An order the hotel places takes that quantity off the row, and a rejected order puts it back. Rows with no matching catalogue product stay private to you.</p></div><CheckCircle2 size={24} aria-hidden="true" /></div><div className={styles.table}><table className="table"><thead><tr><th>Product</th><th>Quantity</th><th>Credit</th><th>Cash</th><th>Location</th></tr></thead><tbody>{inventory.slice(0,8).map(row=><tr key={row.stockId}><td data-label="Product"><strong>{row.productName||row.sku}</strong></td><td data-label="Quantity">{row.quantity} {row.unitOfMeasure}</td><td data-label="Credit">{row.creditPrice==null?'—':`${row.creditPrice.toLocaleString()} EGP`}</td><td data-label="Cash">{row.cashPrice==null?'—':`${row.cashPrice.toLocaleString()} EGP`}</td><td data-label="Location">{row.location}</td></tr>)}</tbody></table></div></section>:null}

    {errors.length > 0 && <div className={`${styles.notice} ${styles.noticeError}`} role="alert"><ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul></div>}

    <section className={styles.section} aria-labelledby="manual-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Add by hand</span>
          <h2 id="manual-title">Add one product</h2>
          <p>Works from a phone. The cash price must be at least 8% below the credit price. Adding the same SKU again updates that row.</p>
        </div>
      </div>
      <form className={styles.manualForm} onSubmit={addManual}>
        <label>SKU<input required maxLength={100} value={manual.sku} onChange={setField('sku')} autoComplete="off" /></label>
        <label>Barcode<input maxLength={50} value={manual.barcode} onChange={setField('barcode')} inputMode="numeric" autoComplete="off" /></label>
        <label>Size<input maxLength={50} value={manual.size} onChange={setField('size')} autoComplete="off" /></label>
        <label>Batch<input maxLength={80} value={manual.batch} onChange={setField('batch')} autoComplete="off" /></label>
        <label>Expiry<input maxLength={40} value={manual.expiry} onChange={setField('expiry')} placeholder="YYYY-MM-DD" autoComplete="off" /></label>
        <label>Quantity<input required value={manual.quantity} onChange={setField('quantity')} inputMode="numeric" pattern="[0-9]*" /></label>
        <label>Unit<input required maxLength={50} value={unit} onChange={(event) => { setUnit(event.target.value); setPreviewHash(''); }} /></label>
        <label>Location<input required maxLength={100} value={stockLocation} onChange={(event) => { setStockLocation(event.target.value); setPreviewHash(''); }} /></label>
        <label>Credit price (EGP)<input required value={manual.creditPrice} onChange={setField('creditPrice')} inputMode="decimal" /></label>
        <label>Cash price (EGP)<input required value={manual.cashPrice} onChange={setField('cashPrice')} inputMode="decimal" /></label>
        {manualGapPct !== null ? <p className={styles.manualHint} role="status">{manualGapPct >= 8 ? `Cash price is ${manualGapPct.toFixed(1)}% below credit.` : `Cash price is ${manualGapPct.toFixed(1)}% below credit, needs at least 8%.`}</p> : null}
        {manualError ? <p className={`${styles.notice} ${styles.noticeError}`} role="alert">{manualError}</p> : null}
        {manualMessage ? <p role="status">{manualMessage}</p> : null}
        <button className={`btn btn-accent ${styles.manualSubmit}`} disabled={manualBusy || !manualReady}>{manualBusy ? 'Saving…' : 'Add to my stock'}</button>
      </form>
    </section>

    <section className={styles.section} aria-labelledby="excel-upload-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Excel upload</span>
          <h2 id="excel-upload-title">Upload stock via Excel</h2>
          <p>Required columns: sku, barcode, size, batch, expiry, qty, creditPrice and cashPrice. The cash price must be at least 8% below the credit price.</p>
        </div>
        <FileSpreadsheet size={24} aria-hidden="true" />
      </div>
      <div className={styles.uploadArea}>
        <input type="file" ref={fileInputRef} accept=".xlsx,.xls" onChange={handleFile} hidden id="stock-file" />
        <label htmlFor="stock-file" className={styles.btnUpload}>
          <Upload size={20} aria-hidden="true" /> Choose Excel file
        </label>
        <button className="btn btn-accent" onClick={handleUpload} disabled={loading || !file}>
          {loading ? 'Validating…' : 'Validate & preview'}
        </button>
      </div>
    </section>

    <section className={styles.section} aria-labelledby="results-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Validated rows</span>
          <h2 id="results-title">Upload preview</h2>
          <p>Ready rows can be saved. Rows needing correction stay unsaved until fixed.</p>
        </div>
        <CheckCircle2 size={24} aria-hidden="true" />
      </div>
      {results.length === 0 ? <p className={styles.empty}>No spreadsheet checked yet. Rows from an Excel file appear here before anything is saved.</p> : (
        <div className={styles.table}>
          <table className="table">
            <thead>
              <tr>
                <th>Product</th><th>Barcode</th><th>Size</th><th>Batch</th><th>Expiry</th>
                <th>Qty</th><th>Credit</th><th>Cash</th><th>Price gap</th><th>Check</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => (
                <tr key={r.sku + i} className={r.blocked ? styles.rowBlocked : ''}>
                  <td><strong>{r.productName || r.sku}</strong></td><td className={styles.uuid}>{r.barcode}</td>
                  <td>{r.size ?? '—'}</td><td>{r.batch ?? '—'}</td><td>{r.expiry ?? '—'}</td>
                  <td className={styles.numeric}>{r.qty}</td>
                  <td className={styles.numeric}>{r.creditPrice.toLocaleString('en-EG')} EGP</td>
                  <td className={styles.numeric}>{r.cashPrice.toLocaleString('en-EG')} EGP</td>
                  <td className={styles.numeric}>{r.bufferPct}</td>
                  <td><span className={`chip ${r.blocked ? styles.chipBlocked : styles.chipOk}`}>{r.blocked ? 'Needs correction' : 'Ready'}</span>
                    {r.blocked && <span className={styles.blockReason}>{r.blockReason}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>

    <section className={styles.section} aria-labelledby="save-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Save to stock</span>
          <h2 id="save-title">Store the validated rows</h2>
          <p>Nothing is saved until you confirm this preview. Only ready rows are saved; re-uploading the same SKU updates that row.</p>
        </div>
        <CheckCircle2 size={24} aria-hidden="true" />
      </div>
      <div className={styles.uploadArea}>
        <label>Unit of measure
          <input value={unit} onChange={(event) => {setUnit(event.target.value);setPreviewHash('');}} maxLength={50} />
        </label>
        <label>Stock location
          <input value={stockLocation} onChange={(event) => {setStockLocation(event.target.value);setPreviewHash('');}} maxLength={100} />
        </label>
        <button className="btn btn-accent" onClick={handleSave} disabled={saving || results.length === 0 || !previewHash}>
          {saving ? 'Saving…' : `Confirm and save ${results.filter((row) => !row.blocked).length} ${results.filter((row) => !row.blocked).length === 1 ? 'row' : 'rows'}`}
        </button>
      </div>
      {saved && <p role="status">{saved}</p>}
      <p className="muted">{inventoryCount === null ? 'Stored stock could not be read for this account.' : inventoryCount === 1 ? '1 stock row is stored for this Vendor account.' : `${inventoryCount} stock rows are stored for this Vendor account.`}</p>
    </section>

  </div>;
}

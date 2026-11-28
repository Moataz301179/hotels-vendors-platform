'use client';

import { useEffect, useState } from 'react';
import { FileText, Landmark } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './invoices.module.css';

type Invoice = {
  id: string;
  invoiceNumber: string;
  status: string;
  etaStatus: string;
  etaUuid: string | null;
  issueDate: string;
  dueDate: string | null;
  subtotal: number | string | null;
  vatAmount: number | string | null;
  total: number | string | null;
  netPayable: number | string | null;
  factoringStatus: string;
};

type FactoringRequest = {
  id: string;
  invoiceId: string | null;
  status: string;
  requestedAmount: number | string | null;
  requestedAt: string;
  factoringCompanyId: string | null;
  disbursedAt: string | null;
  settledAt: string | null;
};

type MatchRow = { id: string; invoiceId: string; status: string; passed: boolean; computedAt: string };
type MatchExceptionRow = { id: string; invoiceId: string; orderId: string; productId: string; field: string; poValue: string; grnValue: string; invoiceValue: string; diff: number | string; status: string };

type OrderRow = {
  id: string;
  orderNumber: string | null;
  status: string;
  invoices: Invoice[];
};

const fmt = (v: number | string | null) => (v == null ? '—' : Number(v) || 0);
const etaTone = (s: string) => (s === 'ACCEPTED' ? styles.toneGreen : s === 'REJECTED' ? styles.toneRed : styles.toneAmber);
const factoringTone = (s: string) => (s === 'FACTORABLE' || s === 'OFFERED' ? styles.toneGreen : s === 'BLOCKED' ? styles.toneRed : styles.toneAmber);

export function InvoicesClient() {
  const [invoices, setInvoices] = useState<{ invoice: Invoice; orderNumber: string }[]>([]);
  const [requests, setRequests] = useState<FactoringRequest[]>([]);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [exceptions, setExceptions] = useState<MatchExceptionRow[]>([]);
  const [scanText, setScanText] = useState('');
  const [scanDraft, setScanDraft] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      requestJson<{ orders: OrderRow[] }>('/api/v2/orders'),
      requestJson<{ requests: FactoringRequest[] }>('/api/v2/funding'),
      requestJson<{ matches: MatchRow[]; exceptions: MatchExceptionRow[] }>('/api/v2/invoices/match'),
    ])
      .then(([o, f, m]) => {
        if (!active) return;
        const flat: { invoice: Invoice; orderNumber: string }[] = [];
        for (const order of o.orders ?? []) {
          for (const invoice of order.invoices ?? []) {
            flat.push({ invoice, orderNumber: order.orderNumber ?? order.id.slice(-8).toUpperCase() });
          }
        }
        setInvoices(flat);
        setRequests(f.requests ?? []);
        setMatches(m.matches ?? []);
        setExceptions(m.exceptions ?? []);
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : 'Unable to load invoices.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function scanInvoice() {
    setError('');
    try {
      const res = await requestJson<any>('/api/v2/invoices/scan-draft', { method: 'POST', body: JSON.stringify({ text: scanText }) });
      setScanDraft(res);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to extract invoice draft.'); }
  }

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">Invoices · ETA compliance</span>
        <h2>Every invoice, its ETA identity, its factoring status.</h2>
        <p>1 ETA UUID = 1 factoring. No double-financing. Hotel pays 100 in 90 @ 0% / 180 = 107.5. Supplier gets 88 in 48h via licensed funder.</p>
      </div>
      <div className={styles.metrics} aria-label="Invoices summary">
        <div className={styles.metric}><span>Total invoices</span><strong>{invoices.length}</strong></div>
        <div className={styles.metric}><span>ETA verified</span><strong>{invoices.filter(({ invoice }) => invoice.etaStatus === 'ACCEPTED').length}</strong></div>
        <div className={styles.metric}><span>Factoring</span><strong>{requests.length}</strong></div>
      </div>
    </header>

    {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div>}

    <section className={styles.section} aria-labelledby="invoices-table-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Invoice records</span>
          <h2 id="invoices-table-title">ETA UUID and factoring status</h2>
          <p>Invoice 100 in 90 @ 0% · Extend 180 = 107.5 · Supplier 88 in 48h via funder.</p>
        </div>
        <FileText size={24} aria-hidden="true" />
      </div>
      {loading ? <p className={styles.empty} role="status">Loading invoices…</p> : invoices.length ? (
        <div className={styles.table}>
          <table className="table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Order</th>
                <th>ETA UUID</th>
                <th>ETA status</th>
                <th>Factoring</th>
                <th>Total</th>
                <th>Due</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map(({ invoice, orderNumber }) => (
                <tr key={invoice.id}>
                  <td>{invoice.invoiceNumber}</td>
                  <td>{orderNumber}</td>
                  <td className={styles.uuid}>{invoice.etaUuid ?? 'Not assigned'}</td>
                  <td><span className={`chip ${etaTone(invoice.etaStatus)}`}>{invoice.etaStatus}</span></td>
                  <td><span className={`chip ${factoringTone(invoice.factoringStatus)}`}>{invoice.factoringStatus}</span></td>
                  <td className={styles.numeric}>{fmt(invoice.total).toLocaleString('en-EG')} EGP</td>
                  <td>{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-EG') : '90 days'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.empty}>No invoices on record. Invoices appear after a confirmed, delivered, guaranteed order.</p>
      )}
    </section>

    <section className={styles.section} aria-labelledby="invoices-factoring-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Factoring status</span>
          <h2 id="invoices-factoring-title">Factoring requests</h2>
          <p>One ETA UUID = one factoring. Cash 88 in 48h via licensed funder.</p>
        </div>
        <Landmark size={24} aria-hidden="true" />
      </div>
      {loading ? <p className={styles.empty} role="status">Loading factoring requests…</p> : requests.length ? (
        <div className={styles.table}>
          <table className="table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Requested</th>
                <th>Company</th>
                <th>Disbursed</th>
                <th>Settled</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td><span className={`chip ${factoringTone(r.status)}`}>{r.status}</span></td>
                  <td className={styles.numeric}>{fmt(r.requestedAmount).toLocaleString('en-EG')} EGP</td>
                  <td>{r.factoringCompanyId ?? '—'}</td>
                  <td>{r.disbursedAt ? new Date(r.disbursedAt).toLocaleDateString('en-EG') : '—'}</td>
                  <td>{r.settledAt ? new Date(r.settledAt).toLocaleDateString('en-EG') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.empty}>No factoring requests on record.</p>
      )}
    </section>

    <section className={styles.section} aria-labelledby="invoice-match-title">
      <div className={styles.sectionHead}><div><span className="eyebrow">Three-way match</span><h2 id="invoice-match-title">PO vs receipt vs invoice</h2><p>Shadow-computed matches and exceptions. No auto-approval.</p></div></div>
      {loading ? <p className={styles.empty}>Loading match results…</p> : (
        <div className={styles.table}><table className="table"><thead><tr><th>Invoice</th><th>Status</th><th>Passed</th><th>Computed</th></tr></thead><tbody>
          {matches.map(m => <tr key={m.id}><td className={styles.uuid}>{m.invoiceId.slice(0,12)}…</td><td><span className="chip">{m.status}</span></td><td>{m.passed ? 'Yes' : 'No'}</td><td>{new Date(m.computedAt).toLocaleString('en-EG')}</td></tr>)}
          {!matches.length && <tr><td colSpan={4} className={styles.empty}>No match records yet.</td></tr>}
        </tbody></table></div>
      )}
      <div className={styles.table} style={{marginTop:12}}><table className="table"><thead><tr><th>Invoice</th><th>Order</th><th>Field</th><th>PO</th><th>GRN</th><th>Invoice</th><th>Status</th></tr></thead><tbody>
        {exceptions.map(e => <tr key={e.id}><td className={styles.uuid}>{e.invoiceId.slice(0,12)}…</td><td className={styles.uuid}>{e.orderId.slice(0,12)}…</td><td>{e.field}</td><td>{e.poValue}</td><td>{e.grnValue}</td><td>{e.invoiceValue}</td><td><span className="chip">{e.status}</span></td></tr>)}
        {!exceptions.length && <tr><td colSpan={7} className={styles.empty}>No exceptions.</td></tr>}
      </tbody></table></div>
    </section>

    <section className={styles.section} aria-labelledby="invoice-scan-title">
      <div className={styles.sectionHead}><div><span className="eyebrow">Invoice scan draft</span><h2 id="invoice-scan-title">Extract fields for human review</h2><p>Upload text/extracted content. Draft only — never auto-approving.</p></div></div>
      <textarea value={scanText} onChange={(e)=>setScanText(e.target.value)} rows={6} style={{width:'100%'}} placeholder="Paste invoice text here..." />
      <div style={{marginTop:8}}><button type="button" className="btn btn-blue" onClick={()=>void scanInvoice()} disabled={!scanText.trim()}>Extract draft</button></div>
      {scanDraft && <pre style={{marginTop:12,whiteSpace:'pre-wrap'}}>{JSON.stringify(scanDraft, null, 2)}</pre>}
    </section>

    <p className={styles.disclaimer}>
      Restaurants for E-Marketing operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.
    </p>
  </div>;
}
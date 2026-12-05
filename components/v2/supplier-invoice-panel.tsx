'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileCheck2, FileText, ReceiptText, Send, X } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './vendor-workbench.module.css';

type Invoice = { id: string; invoiceNumber: string; status: string; etaStatus: string | null; etaUuid: string | null };
type Order = {
  id: string;
  orderNumber: string;
  status: string;
  currency: string;
  subtotal: number | string | null;
  shippingCost: number | string | null;
  vatAmount: number | string | null;
  total: number | string | null;
  invoices: Invoice[];
};

const ISSUABLE = ['CONFIRMED', 'IN_TRANSIT', 'PARTIALLY_DELIVERED', 'DELIVERED'];
const money = (value: number | string | null) => (value === null || value === undefined ? '0' : Number(value).toLocaleString('en-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

export function SupplierInvoicePanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [issuingFor, setIssuingFor] = useState<string | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [acceptingFor, setAcceptingFor] = useState<string | null>(null);
  const [etaUuid, setEtaUuid] = useState('');
  const [signature, setSignature] = useState('');
  const [acceptedAt, setAcceptedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await requestJson<{ orders: Order[] }>('/api/v2/orders');
      setOrders((data.orders ?? []).filter((order) => ISSUABLE.includes(order.status)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load your orders.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const awaitingInvoice = useMemo(() => orders.filter((order) => order.invoices.length === 0), [orders]);
  const awaitingAcceptance = useMemo(() => orders.filter((order) => order.invoices.some((invoice) => invoice.etaStatus !== 'ACCEPTED')), [orders]);

  function openIssue(order: Order) {
    setIssuingFor(order.id);
    setInvoiceNumber('');
    setAcceptingFor(null);
    setMessage(''); setError('');
  }

  async function issueInvoice(order: Order) {
    const number = invoiceNumber.trim();
    if (!number) { setError('Enter the invoice number on the document you are issuing.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      await requestJson('/api/v2/invoices', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          invoiceNumber: number,
          orderId: order.id,
          issueDate: new Date().toISOString(),
          subtotal: Number(order.subtotal ?? 0) + Number(order.shippingCost ?? 0),
          vatAmount: Number(order.vatAmount ?? 0),
          total: Number(order.total ?? 0),
        }),
      });
      setIssuingFor(null);
      setMessage('Invoice recorded against ' + order.orderNumber + '. Record its ETA acceptance next.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error && !/^[A-Z0-9_]{4,}$/.test(cause.message) ? cause.message : 'Unable to record the invoice.');
    } finally { setBusy(false); }
  }

  function openAcceptance(invoice: Invoice) {
    setAcceptingFor(invoice.id);
    setEtaUuid(''); setSignature(''); setNote('');
    setAcceptedAt(new Date().toISOString().slice(0, 10));
    setIssuingFor(null);
    setMessage(''); setError('');
  }

  async function recordAcceptance(invoice: Invoice) {
    setBusy(true); setError(''); setMessage('');
    try {
      await requestJson('/api/v2/invoices/' + encodeURIComponent(invoice.id) + '/eta-acceptance', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ etaUuid: etaUuid.trim(), digitalSignature: signature.trim(), acceptedAt, note }),
      });
      setAcceptingFor(null);
      setMessage('ETA acceptance recorded for ' + invoice.invoiceNumber + '. The order can now move to dispatch.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error && !/^[A-Z0-9_]{4,}$/.test(cause.message) ? cause.message : 'Unable to record the ETA acceptance.');
    } finally { setBusy(false); }
  }

  return <div className={styles.surface}>
    <section className={styles.hero}>
      <div>
        <span className="eyebrow">Invoices you issue</span>
        <h2>Issue the invoice. Record the acceptance it received.</h2>
        <p>The e-seal belongs to your organisation, so the signed document and its ETA acceptance are yours to produce. Record the invoice against the order, then record the identifier and signature the ETA returned. Dispatch needs an accepted invoice on the order.</p>
      </div>
      <div className={styles.metrics} aria-label="Invoice work summary">
        <div className={styles.metric}><span>Orders to invoice</span><strong>{awaitingInvoice.length}</strong></div>
        <div className={styles.metric}><span>Awaiting ETA</span><strong>{awaitingAcceptance.length}</strong></div>
        <div className={styles.metric}><span>Orders</span><strong>{orders.length}</strong></div>
      </div>
    </section>

    {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error} <button className="btn btn-ghost" disabled={loading || busy} onClick={() => void load()}>Reload</button></div>}
    {message && <div className={styles.notice} role="status">{message}</div>}

    <section className={styles.section} aria-labelledby="supplier-invoice-orders">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Confirmed orders</span>
          <h2 id="supplier-invoice-orders">Orders on your account</h2>
          <p>Only orders confirmed to your Vendor account appear here. Amounts come from the order; the invoice number comes from your own document.</p>
        </div>
        <ReceiptText size={24} aria-hidden="true" />
      </div>
      {loading ? <p className={styles.empty} role="status">Loading your orders…</p> : orders.length === 0 ? <p className={styles.empty}>No confirmed orders are assigned to this Vendor account.</p> : (
        <div className={styles.queue}>
          {orders.map((order, index) => {
            const invoice = order.invoices[0];
            const accepted = invoice && invoice.etaStatus === 'ACCEPTED';
            return <article className={styles.item} key={order.id}>
              <span className={styles.sequence}>{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h3>{order.orderNumber}</h3>
                <p>{money(order.total)} {order.currency} · {order.status.replaceAll('_', ' ')}</p>
                <div className={styles.meta}>
                  {invoice
                    ? <span className={`${styles.chip} ${accepted ? styles.chipDone : styles.chipWarning}`}>{invoice.invoiceNumber} · {accepted ? 'ETA accepted' : invoice.etaStatus ?? 'ETA pending'}</span>
                    : <span className={`${styles.chip} ${styles.chipWarning}`}>No invoice yet</span>}
                </div>
              </div>
              {!invoice
                ? <button className={`btn btn-accent ${styles.button}`} onClick={() => openIssue(order)} disabled={busy}>Issue invoice <FileText size={16} /></button>
                : accepted
                  ? <span className={styles.private}>Accepted {invoice.etaUuid ? invoice.etaUuid.slice(0, 8) + '…' : ''}</span>
                  : <button className={`btn btn-accent ${styles.button}`} onClick={() => openAcceptance(invoice)} disabled={busy}>Record ETA acceptance <FileCheck2 size={16} /></button>}
            </article>;
          })}
        </div>
      )}
    </section>

    {issuingFor && (() => {
      const order = orders.find((candidate) => candidate.id === issuingFor);
      if (!order) return null;
      return <section className={styles.workbench} aria-labelledby="supplier-invoice-issue">
        <div>
          <span className="eyebrow">Issue invoice</span>
          <h3 id="supplier-invoice-issue">{order.orderNumber}</h3>
          <p>The amounts below are the order's recorded values and cannot be edited here. A total that does not reconcile with the order is rejected.</p>
          <div className={styles.facts}>
            <div className={styles.fact}><span>Merchandise</span><strong>{money(order.subtotal)} {order.currency}</strong></div>
            <div className={styles.fact}><span>Delivery</span><strong>{money(order.shippingCost)} {order.currency}</strong></div>
            <div className={styles.fact}><span>VAT</span><strong>{money(order.vatAmount)} {order.currency}</strong></div>
            <div className={styles.fact}><span>Total</span><strong>{money(order.total)} {order.currency}</strong></div>
            <div className={styles.fact}><span>ETA acceptance</span><strong>Recorded by you after issuing</strong></div>
          </div>
        </div>
        <div className={styles.form}>
          <label>Invoice number<input autoFocus value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} maxLength={60} /></label>
          <div className={styles.formActions}>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setIssuingFor(null)}><X size={16} /> Cancel</button>
            <button type="button" className="btn btn-accent" disabled={busy} onClick={() => void issueInvoice(order)}><Send size={16} />{busy ? 'Recording…' : 'Record invoice'}</button>
          </div>
        </div>
      </section>;
    })()}

    {acceptingFor && (() => {
      const invoice = orders.flatMap((order) => order.invoices).find((candidate) => candidate.id === acceptingFor);
      if (!invoice) return null;
      return <section className={styles.workbench} aria-labelledby="supplier-invoice-eta">
        <div>
          <span className="eyebrow">ETA acceptance</span>
          <h3 id="supplier-invoice-eta">{invoice.invoiceNumber}</h3>
          <p>Enter what the ETA returned for the document you signed. This record is labelled as reported by your organisation; it is checked for shape, not verified against the ETA.</p>
          <div className={styles.facts}>
            <div className={styles.fact}><span>Identifier</span><strong>The UUID from the ETA response</strong></div>
            <div className={styles.fact}><span>Signature</span><strong>The CAdES-BES value from the signed document</strong></div>
            <div className={styles.fact}><span>Stored as</span><strong>Reported by the issuer</strong></div>
          </div>
        </div>
        <div className={styles.form}>
          <label>ETA identifier (UUID)<input autoFocus value={etaUuid} onChange={(event) => setEtaUuid(event.target.value)} maxLength={64} /></label>
          <label>Signed document value (base64)<textarea value={signature} onChange={(event) => setSignature(event.target.value)} rows={4} /></label>
          <label>Accepted on<input type="date" value={acceptedAt} onChange={(event) => setAcceptedAt(event.target.value)} /></label>
          <label>Note (optional)<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} /></label>
          <div className={styles.formActions}>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setAcceptingFor(null)}><X size={16} /> Cancel</button>
            <button type="button" className="btn btn-accent" disabled={busy} onClick={() => void recordAcceptance(invoice)}><Send size={16} />{busy ? 'Recording…' : 'Record acceptance'}</button>
          </div>
        </div>
      </section>;
    })()}
  </div>;
}

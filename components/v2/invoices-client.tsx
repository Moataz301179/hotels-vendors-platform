'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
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

type OrderRow = {
  id: string;
  orderNumber: string | null;
  status: string;
  paymentGuaranteed?: boolean;
  subtotal: number | string | null;
  shippingCost: number | string | null;
  vatAmount: number | string | null;
  total: number | string | null;
  currency?: string;
  hotel?: { name: string } | null;
  invoices: Invoice[];
};

const fmt = (v: number | string | null) => (v == null ? '—' : Number(v) || 0);
const etaTone = (s: string) => (s === 'ACCEPTED' ? styles.toneGreen : s === 'REJECTED' ? styles.toneRed : styles.toneAmber);
const factoringTone = (s: string) => (s === 'FACTORABLE' || s === 'OFFERED' ? styles.toneGreen : s === 'BLOCKED' ? styles.toneRed : styles.toneAmber);
const invoiceEligibleStatuses = ['CONFIRMED', 'IN_TRANSIT', 'PARTIALLY_DELIVERED', 'DELIVERED'];
const moneyInput = (v: number | string | null) => (v == null ? '' : String(Number(v)));

export function InvoicesClient({ role }: { role: string }) {
  const [invoices, setInvoices] = useState<{ invoice: Invoice; orderNumber: string }[]>([]);
  const [requests, setRequests] = useState<FactoringRequest[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({ orderId: '', invoiceNumber: '', issueDate: new Date().toISOString().slice(0, 10), dueDate: '', subtotal: '', vatAmount: '', total: '' });

  const load = useCallback(async () => {
    const [o, f] = await Promise.all([
      requestJson<{ orders: OrderRow[] }>('/api/v2/orders'),
      requestJson<{ requests: FactoringRequest[] }>('/api/v2/funding'),
    ]);
    const flat: { invoice: Invoice; orderNumber: string }[] = [];
    for (const order of o.orders ?? []) {
      for (const invoice of order.invoices ?? []) {
        flat.push({ invoice, orderNumber: order.orderNumber ?? order.id.slice(-8).toUpperCase() });
      }
    }
    setInvoices(flat);
    setOrders(o.orders ?? []);
    setRequests(f.requests ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [o, f] = await Promise.all([
          requestJson<{ orders: OrderRow[] }>('/api/v2/orders'),
          requestJson<{ requests: FactoringRequest[] }>('/api/v2/funding'),
        ]);
        if (!active) return;
        const flat: { invoice: Invoice; orderNumber: string }[] = [];
        for (const order of o.orders ?? []) {
          for (const invoice of order.invoices ?? []) {
            flat.push({ invoice, orderNumber: order.orderNumber ?? order.id.slice(-8).toUpperCase() });
          }
        }
        setInvoices(flat);
        setOrders(o.orders ?? []);
        setRequests(f.requests ?? []);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Unable to load invoices.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const canManagePayables = role === 'HOTEL' || role === 'ADMIN';
  const eligibleOrders = orders.filter((order) => order.paymentGuaranteed && invoiceEligibleStatuses.includes(order.status));

  function chooseInvoiceOrder(orderId: string) {
    const order = orders.find((item) => item.id === orderId);
    if (!order) {
      setInvoiceForm((current) => ({ ...current, orderId: '' }));
      return;
    }
    // The locked invoice basis equals order merchandise subtotal + delivery.
    const orderSubtotal = Number(order.subtotal ?? 0) + Number(order.shippingCost ?? 0);
    setInvoiceForm((current) => ({
      ...current,
      orderId,
      subtotal: moneyInput(orderSubtotal),
      vatAmount: moneyInput(order.vatAmount),
      total: moneyInput(order.total),
    }));
  }

  async function recordInvoice(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await requestJson<{ invoice: Invoice }>('/api/v2/invoices', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          orderId: invoiceForm.orderId,
          invoiceNumber: invoiceForm.invoiceNumber.trim(),
          issueDate: invoiceForm.issueDate || undefined,
          dueDate: invoiceForm.dueDate || undefined,
          subtotal: Number(invoiceForm.subtotal),
          vatAmount: Number(invoiceForm.vatAmount),
          total: Number(invoiceForm.total),
        }),
      });
      setNotice(`Invoice ${result.invoice.invoiceNumber} recorded (${result.invoice.status}, ETA ${result.invoice.etaStatus}). Invoice ID ${result.invoice.id}.`);
      setInvoiceForm({ orderId: '', invoiceNumber: '', issueDate: new Date().toISOString().slice(0, 10), dueDate: '', subtotal: '', vatAmount: '', total: '' });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to record invoice.');
    } finally {
      setBusy(false);
    }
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
    {notice && <div className={styles.notice} role="status">{notice}</div>}

    {role === 'SUPPLIER' && <section className={styles.section} aria-labelledby="supplier-invoice-form-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Supplier billing</span>
          <h2 id="supplier-invoice-form-title">Record an invoice against a confirmed order</h2>
          <p>The invoice must use the order&apos;s locked merchandise + delivery subtotal, VAT and total. The server validates every amount and records the invoice as DRAFT / ETA PENDING; no tax value is inferred.</p>
        </div>
        <FileText size={24} aria-hidden="true" />
      </div>
      <form onSubmit={(event) => void recordInvoice(event)} style={{ display: 'grid', gap: 14 }}>
        <label style={{ display: 'grid', gap: 6 }}>
          Confirmed order
          <select value={invoiceForm.orderId} onChange={(event) => chooseInvoiceOrder(event.target.value)} required>
            <option value="">Select a guaranteed order</option>
            {eligibleOrders.map((order) => (
              <option key={order.id} value={order.id}>
                {order.orderNumber ?? order.id.slice(-8).toUpperCase()} · {order.status.replaceAll('_', ' ')} · {order.hotel?.name ?? 'Hotel'}
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 6 }}>
          Invoice number
          <input value={invoiceForm.invoiceNumber} onChange={(event) => setInvoiceForm((current) => ({ ...current, invoiceNumber: event.target.value }))} placeholder="e.g. INV-2026-001" required />
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            Issue date
            <input type="date" value={invoiceForm.issueDate} onChange={(event) => setInvoiceForm((current) => ({ ...current, issueDate: event.target.value }))} required />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            Due date (optional)
            <input type="date" value={invoiceForm.dueDate} onChange={(event) => setInvoiceForm((current) => ({ ...current, dueDate: event.target.value }))} />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            Subtotal · merchandise + delivery
            <input type="number" min="0" step="0.01" value={invoiceForm.subtotal} onChange={(event) => setInvoiceForm((current) => ({ ...current, subtotal: event.target.value }))} required />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            VAT amount
            <input type="number" min="0" step="0.01" value={invoiceForm.vatAmount} onChange={(event) => setInvoiceForm((current) => ({ ...current, vatAmount: event.target.value }))} required />
          </label>
          <label style={{ display: 'grid', gap: 6 }}>
            Total
            <input type="number" min="0" step="0.01" value={invoiceForm.total} onChange={(event) => setInvoiceForm((current) => ({ ...current, total: event.target.value }))} required />
          </label>
        </div>
        <div>
          <button className="btn btn-blue" disabled={busy || !invoiceForm.orderId || !invoiceForm.invoiceNumber.trim()} type="submit">{busy ? 'Recording invoice…' : 'Record invoice'}</button>
        </div>
      </form>
    </section>}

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
                  <td>
                    <div>{invoice.invoiceNumber}</div>
                    <div className={styles.uuid}>ID {invoice.id}</div>
                    {canManagePayables && <Link href={`/payables?invoiceId=${encodeURIComponent(invoice.id)}`}>Create payable</Link>}
                  </td>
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

    <p className={styles.disclaimer}>
      Hotels Vendors operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.
    </p>
  </div>;
}
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { requestJson } from '@/lib/v2-http';
import {
  Chip,
  OpsEmpty,
  OpsHeader,
  OpsMetric,
  OpsSection,
  OpsTable,
  type OpsColumn,
} from '@/components/ops/primitives';

/**
 * Invoice and factoring surface.
 *
 * Rebuilt on the shared operational primitives: numbered records, a clear
 * count, honest empty states and status chips whose meaning is not carried by
 * colour alone. Behaviour is unchanged.
 *
 * The copy no longer prints shorthand figures with no reference ("100 in 90 @
 * 0% · 180 = 107.5 · 88 in 48h"); it states the terms in words.
 */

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

const fmt = (value: number | string | null) => (value == null ? '—' : Number(value) || 0);
const money = (value: number | string | null) => `${fmt(value).toLocaleString('en-EG')} EGP`;
const day = (value: string | null) => (value ? new Date(value).toLocaleDateString('en-GB') : '—');
const invoiceEligibleStatuses = ['CONFIRMED', 'IN_TRANSIT', 'PARTIALLY_DELIVERED', 'DELIVERED'];
const moneyInput = (value: number | string | null) => (value == null ? '' : String(Number(value)));

const columns: OpsColumn[] = [
  { key: 'invoice', label: 'Invoice' },
  { key: 'order', label: 'Order' },
  { key: 'etaUuid', label: 'ETA identity' },
  { key: 'eta', label: 'ETA status' },
  { key: 'factoring', label: 'Factoring' },
  { key: 'total', label: 'Total', align: 'right' },
  { key: 'due', label: 'Due' },
];

const factoringColumns: OpsColumn[] = [
  { key: 'status', label: 'Status' },
  { key: 'requested', label: 'Requested', align: 'right' },
  { key: 'company', label: 'Funder' },
  { key: 'disbursed', label: 'Disbursed' },
  { key: 'settled', label: 'Settled' },
];

export function InvoicesClient({ role }: { role: string }) {
  const [invoices, setInvoices] = useState<{ invoice: Invoice; orderNumber: string }[]>([]);
  const [requests, setRequests] = useState<FactoringRequest[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    orderId: '',
    invoiceNumber: '',
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
    subtotal: '',
    vatAmount: '',
    total: '',
  });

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
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load invoices.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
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
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to record invoice.');
    } finally {
      setBusy(false);
    }
  }

  const etaVerified = invoices.filter(({ invoice }) => invoice.etaStatus === 'ACCEPTED').length;

  return (
    <>
      <OpsHeader
        eyebrow="Invoices · ETA compliance"
        title="Invoices"
        lead="Every invoice with its ETA identity and factoring status. One ETA invoice can be financed once; the hotel settles on its agreed terms and the supplier is paid against a licensed funder."
        actions={<Link className="btn btn-ghost" href="/cashflow">Cashflow overview</Link>}
      />

      <div className="ops-metrics">
        <OpsMetric label="Invoices on record" value={invoices.length} detail="Across the orders you can see" />
        <OpsMetric label="ETA verified" value={etaVerified} detail={`${invoices.length - etaVerified} awaiting an ETA decision`} />
        <OpsMetric label="Factoring requests" value={requests.length} detail="Raised against a valid ETA invoice" />
      </div>

      {error ? <div className="workspace-status" role="alert">{error}</div> : null}
      {notice ? <div className="workspace-status" role="status">{notice}</div> : null}

      {role === 'SUPPLIER' ? (
        <OpsSection
          title="Record an invoice against a confirmed order"
          hint="The invoice must use the order's locked merchandise plus delivery subtotal, its VAT and its total. The server validates every amount and records the invoice as a draft with ETA pending — no tax value is inferred."
        >
          <form onSubmit={(event) => void recordInvoice(event)} className="ops-form">
            <label className="ops-field">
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
            <label className="ops-field">
              Invoice number
              <input value={invoiceForm.invoiceNumber} onChange={(event) => setInvoiceForm((current) => ({ ...current, invoiceNumber: event.target.value }))} placeholder="e.g. INV-2026-001" required />
            </label>
            <div className="ops-form-grid">
              <label className="ops-field">Issue date<input type="date" value={invoiceForm.issueDate} onChange={(event) => setInvoiceForm((current) => ({ ...current, issueDate: event.target.value }))} required /></label>
              <label className="ops-field">Due date (optional)<input type="date" value={invoiceForm.dueDate} onChange={(event) => setInvoiceForm((current) => ({ ...current, dueDate: event.target.value }))} /></label>
              <label className="ops-field">Subtotal · merchandise + delivery<input type="number" min="0" step="0.01" value={invoiceForm.subtotal} onChange={(event) => setInvoiceForm((current) => ({ ...current, subtotal: event.target.value }))} required /></label>
              <label className="ops-field">VAT amount<input type="number" min="0" step="0.01" value={invoiceForm.vatAmount} onChange={(event) => setInvoiceForm((current) => ({ ...current, vatAmount: event.target.value }))} required /></label>
              <label className="ops-field">Total<input type="number" min="0" step="0.01" value={invoiceForm.total} onChange={(event) => setInvoiceForm((current) => ({ ...current, total: event.target.value }))} required /></label>
            </div>
            <div>
              <button className="btn btn-blue" disabled={busy || !invoiceForm.orderId || !invoiceForm.invoiceNumber.trim()} type="submit">
                {busy ? 'Recording invoice…' : 'Record invoice'}
              </button>
            </div>
          </form>
        </OpsSection>
      ) : null}

      <OpsSection
        title="Invoice records"
        count={invoices.length}
        hint="ETA identity, ETA status and whether the invoice can be financed."
      >
        {loading ? (
          <p className="ops-toolbar-summary" role="status">Loading invoices…</p>
        ) : (
          <OpsTable
            columns={columns}
            rows={invoices.map(({ invoice, orderNumber }) => ({
              key: invoice.id,
              cells: {
                invoice: (
                  <>
                    <strong>{invoice.invoiceNumber}</strong>
                    <br />
                    <small className="muted">ID {invoice.id}</small>
                    {canManagePayables ? (
                      <>
                        <br />
                        <Link href={`/payables?invoiceId=${encodeURIComponent(invoice.id)}`}>Create payable</Link>
                      </>
                    ) : null}
                  </>
                ),
                order: orderNumber,
                etaUuid: invoice.etaUuid ? <small>{invoice.etaUuid}</small> : <span className="muted">Not assigned</span>,
                eta: <Chip label={invoice.etaStatus} />,
                factoring: <Chip label={invoice.factoringStatus} />,
                total: money(invoice.total),
                due: invoice.dueDate ? day(invoice.dueDate) : <span className="muted">Per terms</span>,
              },
            }))}
            empty={<OpsEmpty title="No invoices on record" hint="An invoice appears here once a confirmed, guaranteed order is delivered and billed." />}
          />
        )}
      </OpsSection>

      <OpsSection
        title="Factoring requests"
        count={requests.length}
        hint="One ETA invoice can be financed once. The funder's decision and settlement terms stay with the funder."
      >
        {loading ? (
          <p className="ops-toolbar-summary" role="status">Loading factoring requests…</p>
        ) : (
          <OpsTable
            columns={factoringColumns}
            rows={requests.map((request) => ({
              key: request.id,
              cells: {
                status: <Chip label={request.status} />,
                requested: money(request.requestedAmount),
                company: request.factoringCompanyId ?? <span className="muted">Not selected</span>,
                disbursed: request.disbursedAt ? day(request.disbursedAt) : '—',
                settled: request.settledAt ? day(request.settledAt) : '—',
              },
            }))}
            empty={<OpsEmpty title="No factoring requests yet" hint="A request is raised only after an invoice is valid with ETA and financing is asked for." />}
          />
        )}
      </OpsSection>

      <p className="ops-toolbar-summary" style={{ marginTop: 22 }}>
        Hotels Vendors operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.
      </p>
    </>
  );
}

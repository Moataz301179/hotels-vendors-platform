'use client';
import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

type FeeInvoice = { id: string; feeNumber: string; orderNumber: string | null; currency: string; feeBase: string; appliedRate: string; feeAmount: string; status: string; issuedAt: string };

const money = (value: string | number) => Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function SupplierFeeInvoices() {
  const [invoices, setInvoices] = useState<FeeInvoice[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    requestJson<{ invoices: FeeInvoice[] }>('/api/v2/supplier/fee-invoices')
      .then((data) => setInvoices(data.invoices ?? []))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unable to load your fee documents.'));
  }, []);
  return <section className="card" style={{ padding: 24, marginTop: 24 }} aria-labelledby="supplier-fee-documents">
    <div className="workspace-section-heading"><div><div className="eyebrow">Fee documents</div><h2 id="supplier-fee-documents">Fees raised on your orders</h2><p className="muted">Each placed order raises one fee document against your Vendor account. It shows the base it was charged on, the rate applied, the amount and its status.</p></div></div>
    {error ? <p className="workspace-status" role="alert">{error}</p>
      : invoices === null ? <p className="muted" role="status">Loading fee documents…</p>
      : invoices.length === 0 ? <p className="muted">No fee document has been raised against your account yet.</p>
      : <div style={{ overflowX: 'auto' }}><table className="table"><thead><tr><th>Fee document</th><th>Order</th><th>Base</th><th>Rate</th><th>Amount</th><th>Status</th><th>Issued</th></tr></thead><tbody>
          {invoices.map((invoice) => <tr key={invoice.id}><td><strong>{invoice.feeNumber}</strong></td><td>{invoice.orderNumber ?? '—'}</td><td>{money(invoice.feeBase)} {invoice.currency}</td><td>{Number(invoice.appliedRate).toFixed(2)}%</td><td><strong>{money(invoice.feeAmount)} {invoice.currency}</strong></td><td>{invoice.status}</td><td>{new Date(invoice.issuedAt).toLocaleDateString()}</td></tr>)}
        </tbody></table></div>}
  </section>;
}

'use client';
import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

type FeeInvoice = { id: string; feeNumber: string; orderNumber: string | null; supplierName: string | null; currency: string; feeBase: string; appliedRate: string; feeAmount: string; status: string; issuedAt: string };

const money = (value: string | number) => Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function AdminFeeInvoices() {
  const [invoices, setInvoices] = useState<FeeInvoice[] | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const load = useCallback((next: string) => {
    setError('');
    requestJson<{ invoices: FeeInvoice[] }>(`/api/v2/admin/fee-invoices${next ? `?status=${next}` : ''}`)
      .then((data) => setInvoices(data.invoices ?? []))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Unable to load fee documents.'));
  }, []);
  useEffect(() => { load(''); }, [load]);
  return <section className="card" style={{ padding: 24 }} aria-labelledby="admin-fee-documents">
    <div className="workspace-section-heading"><div><div className="eyebrow">Revenue documents</div><h2 id="admin-fee-documents">Fee documents raised</h2><p className="muted">Every fee document raised on a placed order, across supplier accounts, with the base, rate and amount recorded at placement.</p></div>
      <label>Status<select value={status} onChange={(event) => { setStatus(event.target.value); load(event.target.value); }}><option value="">All</option><option value="ISSUED">Issued</option><option value="PAID">Paid</option><option value="VOID">Void</option></select></label>
    </div>
    {error ? <p className="workspace-status" role="alert">{error}</p>
      : invoices === null ? <p className="muted" role="status">Loading fee documents…</p>
      : invoices.length === 0 ? <p className="muted">No fee document matches this view.</p>
      : <div style={{ overflowX: 'auto' }}><table className="table"><thead><tr><th>Fee document</th><th>Order</th><th>Vendor</th><th>Base</th><th>Rate</th><th>Amount</th><th>Status</th><th>Issued</th></tr></thead><tbody>
          {invoices.map((invoice) => <tr key={invoice.id}><td><strong>{invoice.feeNumber}</strong></td><td>{invoice.orderNumber ?? '—'}</td><td>{invoice.supplierName ?? '—'}</td><td>{money(invoice.feeBase)} {invoice.currency}</td><td>{Number(invoice.appliedRate).toFixed(2)}%</td><td><strong>{money(invoice.feeAmount)} {invoice.currency}</strong></td><td>{invoice.status}</td><td>{new Date(invoice.issuedAt).toLocaleDateString()}</td></tr>)}
        </tbody></table></div>}
  </section>;
}

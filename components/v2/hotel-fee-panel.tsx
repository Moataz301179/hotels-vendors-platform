'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

type Fee = {
  id: string;
  feeNumber: string;
  orderNumber: string | null;
  supplierName: string | null;
  currency: string;
  feeBase: string | number;
  appliedRate: string | number;
  feeAmount: string | number;
  status: string;
  issuedAt: string;
};

const money = (value: string | number | null) => (value === null || value === undefined ? '0.00' : Number(value).toLocaleString('en-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

export function HotelFeePanel() {
  const [fees, setFees] = useState<Fee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<string | null>(null);
  const [reference, setReference] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await requestJson<{ invoices: Fee[] }>('/api/v2/hotel/fee-invoices');
      setFees(data.invoices ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load fee documents.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function recordPayment(fee: Fee) {
    if (reference.trim().length < 3) { setError('Enter the payment reference before recording the fee as paid.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      await requestJson('/api/v2/hotel/fee-invoices/' + encodeURIComponent(fee.id) + '/payment', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reference: reference.trim(), paidAt: new Date().toISOString() }),
      });
      setPaying(null); setReference('');
      setMessage('Payment recorded for ' + fee.feeNumber + '. The supplier and an operator see the same record.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error && !/^[A-Z0-9_]{4,}$/.test(cause.message) ? cause.message : 'Unable to record the payment.');
    } finally { setBusy(false); }
  }

  const outstanding = fees.filter((fee) => fee.status === 'ISSUED');

  return <section className="surface" aria-labelledby="hotel-fees-title">
    <div className="section-head">
      <div>
        <span className="eyebrow">Platform fee</span>
        <h2 id="hotel-fees-title">Fee documents on your orders</h2>
        <p className="muted">Each delivered order raises one fee document at 1% of the merchandise subtotal, excluding VAT and delivery. It is your organisation's liability. Record the reference once you have paid it: HOVIN records the payment, it does not move the money.</p>
      </div>
      <span className="pill">{outstanding.length} outstanding</span>
    </div>
    {error && <p role="alert" className="muted">{error}</p>}
    {message && <p role="status" className="muted">{message}</p>}
    {loading ? <p className="muted">Loading fee documents…</p> : fees.length === 0 ? <p className="muted">No fee document has been raised on your orders.</p> : (
      <div style={{ overflowX: 'auto' }}><table className="table fee-table">
        <thead>
          <tr><th>Fee document</th><th>Order</th><th>Merchandise basis</th><th>Rate</th><th>Fee</th><th>Status</th><th>Issued</th><th>Payment</th></tr>
        </thead>
        <tbody>
          {fees.map((fee) => <tr key={fee.id}>
            <td data-label="Fee document">{fee.feeNumber}</td>
            <td data-label="Order">{fee.orderNumber ?? '—'}</td>
            <td data-label="Merchandise basis">{money(fee.feeBase)} {fee.currency}</td>
            <td data-label="Rate">{money(fee.appliedRate)}%</td>
            <td data-label="Fee">{money(fee.feeAmount)} {fee.currency}</td>
            <td data-label="Status"><span className="pill">{fee.status}</span></td>
            <td data-label="Issued">{new Date(fee.issuedAt).toLocaleDateString()}</td>
            <td data-label="Payment">
              {fee.status === 'PAID' ? <span className="muted">Recorded as paid</span> : paying === fee.id ? (
                <span>
                  <input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Payment reference" aria-label={'Payment reference for ' + fee.feeNumber} />
                  <button type="button" className="btn btn-accent" disabled={busy} onClick={() => void recordPayment(fee)}>{busy ? 'Recording…' : 'Record'}</button>
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { setPaying(null); setReference(''); }}>Cancel</button>
                </span>
              ) : <button type="button" className="btn btn-accent" onClick={() => { setPaying(fee.id); setReference(''); setError(''); }}>Record payment</button>}
            </td>
          </tr>)}
        </tbody>
      </table></div>
    )}
  </section>;
}

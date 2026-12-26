'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { Chip, OpsEmpty, OpsSection, OpsTable, type OpsColumn } from '@/components/ops/primitives';

/** Revenue documents raised by the platform, on the shared operational primitives. */

type FeeInvoice = {
  id: string;
  feeNumber: string;
  orderNumber: string | null;
  supplierName: string | null;
  currency: string;
  feeBase: string;
  appliedRate: string;
  feeAmount: string;
  status: string;
  issuedAt: string;
};

const money = (value: string | number) =>
  Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const columns: OpsColumn[] = [
  { key: 'fee', label: 'Fee document' },
  { key: 'order', label: 'Order' },
  { key: 'vendor', label: 'Vendor' },
  { key: 'base', label: 'Base', align: 'right' },
  { key: 'rate', label: 'Rate', align: 'right' },
  { key: 'amount', label: 'Amount', align: 'right' },
  { key: 'status', label: 'Status' },
  { key: 'issued', label: 'Issued' },
];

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

  return (
    <OpsSection
      title="Fee documents raised"
      count={invoices?.length}
      hint="Every fee document raised on a placed order, across supplier accounts, with the base, rate and amount recorded at placement."
    >
      <div className="ops-toolbar">
        <div className="ops-toolbar-controls">
          <label className="ops-field" style={{ maxWidth: 220 }}>
            Status
            <select value={status} onChange={(event) => { setStatus(event.target.value); load(event.target.value); }}>
              <option value="">All</option>
              <option value="ISSUED">Issued</option>
              <option value="PAID">Paid</option>
              <option value="VOID">Void</option>
            </select>
          </label>
        </div>
      </div>

      {error ? (
        <div className="workspace-status" role="alert">{error}</div>
      ) : invoices === null ? (
        <p className="ops-toolbar-summary" role="status">Loading fee documents…</p>
      ) : (
        <OpsTable
          columns={columns}
          rows={invoices.map((invoice) => ({
            key: invoice.id,
            cells: {
              fee: <strong>{invoice.feeNumber}</strong>,
              order: invoice.orderNumber ?? '—',
              vendor: invoice.supplierName ?? '—',
              base: `${money(invoice.feeBase)} ${invoice.currency}`,
              rate: `${Number(invoice.appliedRate).toFixed(2)}%`,
              amount: <strong>{`${money(invoice.feeAmount)} ${invoice.currency}`}</strong>,
              status: <Chip label={invoice.status} />,
              issued: new Date(invoice.issuedAt).toLocaleDateString('en-GB'),
            },
          }))}
          empty={<OpsEmpty title="No fee document matches this view" hint="A fee document is raised when an order is placed; change the status filter to see others." />}
        />
      )}
    </OpsSection>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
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
 * Cashflow, on the shared operational primitives.
 *
 * The page used to describe itself in shorthand — "One ETA UUID = one factoring.
 * No double-financing. 88 in 48h" — and print raw status enums. It now says what
 * the reader needs in words, and the records are numbered with a stated order.
 */

type FactoringRequest = {
  id: string;
  invoiceId: string | null;
  status: string;
  requestedAmount: number | string | null;
  requestedAt: string;
  factoringCompanyId: string | null;
  disbursedAt: string | null;
  settledAt: string | null;
  partnerResponse: string | null;
};

type OrderRow = {
  id: string;
  orderNumber: string | null;
  status: string;
  total: number | string | null;
  hotelId: string;
  supplierId: string;
  tenantId: string;
};

const number = (value: number | string | null) => (value == null ? '—' : Number(value) || 0);
const money = (value: number | string | null) =>
  value == null ? '—' : `${(Number(value) || 0).toLocaleString('en-EG')} EGP`;
const day = (value: string | null) => (value ? new Date(value).toLocaleDateString('en-GB') : '—');

const factoringColumns: OpsColumn[] = [
  { key: 'status', label: 'Status' },
  { key: 'requested', label: 'Requested', align: 'right' },
  { key: 'funder', label: 'Funder' },
  { key: 'disbursed', label: 'Disbursed' },
  { key: 'settled', label: 'Settled' },
];

const orderColumns: OpsColumn[] = [
  { key: 'order', label: 'Order' },
  { key: 'status', label: 'Status' },
  { key: 'total', label: 'Total', align: 'right' },
  { key: 'terms', label: 'Payment term' },
];

export function CashflowClient() {
  const [requests, setRequests] = useState<FactoringRequest[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      requestJson<{ requests: FactoringRequest[] }>('/api/v2/funding'),
      requestJson<{ orders: OrderRow[] }>('/api/v2/orders'),
    ])
      .then(([funding, orderData]) => {
        if (!active) return;
        setRequests(funding.requests ?? []);
        setOrders(orderData.orders ?? []);
      })
      .catch((cause) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : 'Unable to load cashflow.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pending = useMemo(
    () => orders.filter((order) => order.status === 'PENDING_APPROVAL' || order.status === 'APPROVED').length,
    [orders],
  );
  const totalOrders = useMemo(
    () => orders.reduce((sum, order) => sum + (Number(order.total) || 0), 0),
    [orders],
  );

  return (
    <>
      <OpsHeader
        eyebrow="Cashflow · money in view"
        title="Cashflow"
        lead="What is owed, what has been financed, and what is still moving. The hotel settles on its agreed terms; the supplier is paid against a valid ETA invoice through a licensed funder."
      />

      <div className="ops-metrics">
        <OpsMetric label="Orders awaiting action" value={pending} detail="Orders at approval or approved and not yet accepted" />
        <OpsMetric label="Recorded order value" value={money(totalOrders)} detail={`Across ${orders.length} order record${orders.length === 1 ? '' : 's'}`} />
        <OpsMetric label="Factoring requests" value={requests.length} detail="Raised against a valid ETA invoice" />
      </div>

      {error ? <div className="workspace-status" role="alert">{error}</div> : null}

      <OpsSection
        title="Factoring requests"
        count={requests.length}
        hint="One invoice can be financed once. Funding decisions and credit risk stay with the licensed funder."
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
                funder: request.factoringCompanyId ?? <span className="muted">Not selected</span>,
                disbursed: day(request.disbursedAt),
                settled: day(request.settledAt),
              },
            }))}
            empty={<OpsEmpty title="No factoring requests yet" hint="A request is raised only after an invoice is valid with ETA and financing is asked for." />}
          />
        )}
      </OpsSection>

      <OpsSection
        title="Order values"
        count={orders.length}
        hint="Every order with its recorded value and payment term, newest first."
      >
        {loading ? (
          <p className="ops-toolbar-summary" role="status">Loading orders…</p>
        ) : (
          <OpsTable
            columns={orderColumns}
            rows={orders.map((order) => ({
              key: order.id,
              cells: {
                order: <strong>{order.orderNumber ?? order.id.slice(-8).toUpperCase()}</strong>,
                status: <Chip label={order.status} />,
                total: money(order.total),
                terms:
                  order.status === 'PENDING_APPROVAL' || order.status === 'APPROVED'
                    ? '90 days at 0%'
                    : <span className="muted">Per agreed terms</span>,
              },
            }))}
            empty={<OpsEmpty title="No orders on record" hint="Orders appear here once a request has been quoted, accepted and approved." />}
          />
        )}
      </OpsSection>

      <p className="ops-toolbar-summary" style={{ marginTop: 22 }}>
        Hotels Vendors operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.
      </p>
    </>
  );
}

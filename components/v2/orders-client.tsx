'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { orderMatchesWorkspaceView, type OrderWorkspaceView } from '@/lib/procurement/order-workspace-view';
import { WorkflowChain } from '@/components/v2/workflow-chain';
import { OrderDrawer } from '@/components/v2/order-drawer';
import { SavedViews } from '@/components/v2/saved-views';
import { HotelReadinessStep } from '@/components/v2/hotel-readiness-step';
import { OrderExportBar } from '@/components/v2/order-export-bar';
import {
  Chip,
  OpsEmpty,
  OpsHeader,
  OpsTable,
  OpsToolbar,
  type ChipTone,
  type OpsColumn,
} from '@/components/ops/primitives';

/**
 * Hotel order surface.
 *
 * The previous version packed the whole table into a single 2,733-character
 * line: unreadable source, and no consistent sequence or empty state. The
 * behaviour is unchanged; the structure now uses the shared operational
 * primitives, shows the record count, numbers the rows and states the empty
 * cases in words.
 */

type Item = { id: string; quantity: number; receivedQuantity: number | null; product: { name: string; sku: string } };
type ReceiptLine = { orderItemId: string; receivedQuantity: number; acceptedQuantity: number; rejectionReason: string; conditionNotes: string };
type EtaCompliance = 'MISSING' | 'OVERDUE' | 'DUE_SOON' | 'ON_TRACK' | 'CLOSED';
type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentGuaranteed: boolean;
  paymentGuaranteeReference?: string | null;
  funderAssignment?: { name: string; status: string; reference: string | null } | null;
  etaCompliance: EtaCompliance;
  supplier?: { name: string };
  hotel?: { name: string };
  total?: number | string;
  currency: string;
  createdAt: string;
  allowedActions: string[];
  actionGuidance?: string;
  items: Item[];
};
type ReceiptResponse = { grn: { grnNumber: string }; orderStatus: string };
type HotelTenant = { id: string; name: string };
type OrdersResponse = { orders: Order[]; tenants?: HotelTenant[] };

const label: Record<string, string> = {
  APPROVED: 'Approve',
  REJECTED: 'Reject',
  SUPPLIER_ACCEPTED: 'Accept order',
  CONFIRMED: 'Confirm',
  IN_TRANSIT: 'Mark dispatched',
};

const etaLabel: Record<EtaCompliance, string> = {
  MISSING: 'ETA required',
  OVERDUE: 'Past committed ETA',
  DUE_SOON: 'Due within 24 hours',
  ON_TRACK: 'ETA on track',
  CLOSED: 'ETA closed',
};

const etaTone: Record<EtaCompliance, ChipTone> = {
  MISSING: 'warning',
  OVERDUE: 'alert',
  DUE_SOON: 'warning',
  ON_TRACK: 'positive',
  CLOSED: 'neutral',
};

const ORDER_STATUSES = [
  'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SUPPLIER_ACCEPTED', 'REJECTED',
  'CONFIRMED', 'IN_TRANSIT', 'PARTIALLY_DELIVERED', 'DELIVERED', 'DISPUTED', 'CANCELLED',
];

const AWAITING_DELIVERY = ['PENDING_APPROVAL', 'APPROVED', 'SUPPLIER_ACCEPTED', 'CONFIRMED'];

const columns: OpsColumn[] = [
  { key: 'order', label: 'Order' },
  { key: 'status', label: 'Status' },
  { key: 'eta', label: 'ETA' },
  { key: 'supplier', label: 'Supplier' },
  { key: 'total', label: 'Total', align: 'right' },
  { key: 'created', label: 'Created' },
  { key: 'next', label: 'Next action' },
];

export function OrdersClient({ initialView = 'all', orderId }: { orderId?: string; initialView?: OrderWorkspaceView } = {}) {
  const [rows, setRows] = useState<Order[] | null>(null);
  const [hotelTenants, setHotelTenants] = useState<HotelTenant[]>([]);
  const [hotelTenantId, setHotelTenantId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [receiving, setReceiving] = useState<Order | null>(null);
  const [lines, setLines] = useState<ReceiptLine[]>([]);
  const [receiptEvidence, setReceiptEvidence] = useState('');
  const [deliveryCommitments, setDeliveryCommitments] = useState<Record<string, string>>({});
  const [view, setView] = useState<OrderWorkspaceView>(initialView);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({ q: '', status: '', eta: '' });

  const fetchOrders = useCallback(
    async (tenantId = '') => {
      const query = new URLSearchParams();
      if (tenantId) query.set('tenantId', tenantId);
      if (orderId) query.set('order', orderId);
      return requestJson<OrdersResponse>(query.size ? '/api/v2/orders?' + query : '/api/v2/orders');
    },
    [orderId],
  );

  const applyOrders = useCallback((data: OrdersResponse) => {
    setRows(data.orders);
    setHotelTenants(data.tenants ?? []);
    setHotelTenantId((current) => current || data.tenants?.[0]?.id || '');
  }, []);

  const refresh = useCallback(async () => applyOrders(await fetchOrders(hotelTenantId)), [applyOrders, fetchOrders, hotelTenantId]);

  useEffect(() => {
    let cancelled = false;
    fetchOrders('')
      .then((data) => { if (!cancelled) applyOrders(data); })
      .catch((cause) => { if (!cancelled) setError(cause.message); });
    return () => { cancelled = true; };
  }, [applyOrders, fetchOrders]);

  useEffect(() => {
    if (!hotelTenantId) return;
    let cancelled = false;
    fetchOrders(hotelTenantId)
      .then((data) => { if (!cancelled) applyOrders(data); })
      .catch((cause) => { if (!cancelled) setError(cause.message); });
    return () => { cancelled = true; };
  }, [applyOrders, fetchOrders, hotelTenantId]);

  function chooseView(next: OrderWorkspaceView) {
    setView(next);
    const url = new URL(window.location.href);
    if (next === 'all') url.searchParams.delete('view');
    else url.searchParams.set('view', next);
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  }

  async function advance(order: Order, status: string) {
    const commitment = deliveryCommitments[order.id];
    if (status === 'IN_TRANSIT' && !commitment) {
      setError('Set the committed delivery time before dispatch.');
      return;
    }
    setBusy(true);
    try {
      await requestJson('/api/v2/orders', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: order.id, status, ...(status === 'IN_TRANSIT' ? { estimatedDelivery: new Date(commitment).toISOString() } : {}) }),
      });
      await refresh();
      setError('');
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function beginReceipt(order: Order) {
    setReceiving(order);
    setNotice('');
    setReceiptEvidence('');
    setLines(order.items.map((item) => ({ orderItemId: item.id, receivedQuantity: 0, acceptedQuantity: 0, rejectionReason: '', conditionNotes: '' })));
  }

  async function submitReceipt() {
    if (!receiving) return;
    setBusy(true);
    try {
      const evidenceUrls = receiptEvidence.split(/\n|,/).map((url) => url.trim()).filter(Boolean);
      const result = await requestJson<ReceiptResponse>('/api/v2/grn', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orderId: receiving.id, lines, evidenceUrls }),
      });
      setReceiving(null);
      setError('');
      setNotice(`Receipt ${result.grn.grnNumber} saved · order ${result.orderStatus.toLowerCase().replaceAll('_', ' ')}`);
      await refresh();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function updateLine(index: number, field: keyof ReceiptLine, value: string) {
    setLines((current) =>
      current.map((line, position) =>
        position === index
          ? {
              ...line,
              [field]: field === 'rejectionReason' || field === 'conditionNotes' ? value : Number(value),
              ...(field === 'receivedQuantity' ? { acceptedQuantity: Math.min(line.acceptedQuantity, Number(value) || 0) } : {}),
            }
          : line,
      ),
    );
  }

  const visibleRows = (rows ?? [])
    .filter((order) => orderMatchesWorkspaceView(order.status, view))
    .filter((order) => {
      const term = filters.q.trim().toLowerCase();
      if (term && !`${order.orderNumber} ${order.supplier?.name ?? ''}`.toLowerCase().includes(term)) return false;
      if (filters.status && order.status !== filters.status) return false;
      if (filters.eta && order.etaCompliance !== filters.eta) return false;
      return true;
    });

  return (
    <>
      <OpsHeader
        eyebrow="Commercial activity"
        title="Orders"
        lead="Recorded purchase orders, in the order they were raised. Open any record for its dates, approvals, receiving evidence and invoices."
      />

      {notice ? <div className="workspace-status" role="status">{notice}</div> : null}

      <HotelReadinessStep orders />

      {hotelTenants.length > 0 ? (
        <label className="ops-field" style={{ maxWidth: 420, marginTop: 20 }}>
          Hotel organization
          <select value={hotelTenantId} onChange={(event) => setHotelTenantId(event.target.value)}>
            {hotelTenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name}</option>)}
          </select>
        </label>
      ) : null}

      <div className="ops-toolbar" style={{ marginTop: 20 }}>
        <div className="workspace-tabs" role="tablist" aria-label="Order views">
          <button type="button" role="tab" aria-selected={view === 'all'} onClick={() => chooseView('all')}>All</button>
          <button type="button" role="tab" aria-selected={view === 'approval'} onClick={() => chooseView('approval')}>Approvals</button>
          <button type="button" role="tab" aria-selected={view === 'receiving'} onClick={() => chooseView('receiving')}>Receiving</button>
        </div>
        <OrderExportBar tenantId={hotelTenantId} />
      </div>

      <OpsToolbar summary={`${visibleRows.length} of ${rows?.length ?? 0} orders`}>
        <input
          className="queue-filter-search"
          value={filters.q}
          onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value }))}
          placeholder="Filter by order or supplier…"
          aria-label="Filter orders"
        />
        <select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))} aria-label="Filter by status">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
        </select>
        <select value={filters.eta} onChange={(event) => setFilters((current) => ({ ...current, eta: event.target.value }))} aria-label="Filter by ETA state">
          <option value="">All ETA states</option>
          {Object.entries(etaLabel).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
        <SavedViews storageKey="hv-saved-views-orders" filters={filters} onApply={setFilters} />
      </OpsToolbar>

      {error ? (
        <div className="workspace-status" role="alert">
          {error}{' '}
          <button className="btn btn-ghost" type="button" onClick={() => window.location.reload()}>Retry</button>
        </div>
      ) : rows === null ? (
        <p className="ops-toolbar-summary" role="status">Loading orders…</p>
      ) : rows.length === 0 ? (
        <OpsEmpty
          title="No orders yet"
          hint="An order appears here once a request is quoted, accepted and approved. Nothing is shown until a record exists."
        />
      ) : visibleRows.length === 0 ? (
        <OpsEmpty
          title="No orders in this view"
          hint="Adjust the filters above, or switch back to All."
          action={<button className="btn btn-ghost" type="button" onClick={() => setFilters({ q: '', status: '', eta: '' })}>Clear filters</button>}
        />
      ) : (
        <OpsTable
          columns={columns}
          rows={visibleRows.map((order) => {
            const unitsOrdered = order.items.reduce((total, item) => total + item.quantity, 0);
            const accepted = order.items.reduce((total, item) => total + (item.receivedQuantity || 0), 0);
            const awaitingDelivery = AWAITING_DELIVERY.includes(order.status);
            return {
              key: order.id,
              emphasis: order.allowedActions.length > 0,
              cells: {
                order: (
                  <button type="button" className="drawer-trigger" onClick={() => setDetailId(order.id)}>
                    <strong>{order.orderNumber}</strong>
                    <span>View detail</span>
                  </button>
                ),
                status: (
                  <>
                    <WorkflowChain status={order.status} />
                    <div>
                      <small className="muted">
                        {awaitingDelivery
                          ? `${unitsOrdered} units ordered · awaiting delivery`
                          : `${accepted} accepted units · ${order.items.length} lines`}
                      </small>
                    </div>
                  </>
                ),
                eta: <Chip label={etaLabel[order.etaCompliance]} tone={etaTone[order.etaCompliance]} />,
                supplier: order.supplier?.name || <span className="muted">Hidden until invoice</span>,
                total: order.total ? `${order.total} ${order.currency}` : '—',
                created: new Date(order.createdAt).toLocaleDateString('en-GB'),
                next: (
                  <div className="ops-actions">
                    {order.status === 'SUPPLIER_ACCEPTED' ? (
                      <small className="muted">
                        {order.funderAssignment
                          ? `Funder decision ${order.funderAssignment.status.toLowerCase()}`
                          : 'Awaiting hotel funder selection.'}
                      </small>
                    ) : null}
                    {order.paymentGuaranteed && order.paymentGuaranteeReference ? (
                      <small className="muted">Guarantee {order.paymentGuaranteeReference}</small>
                    ) : null}
                    {order.actionGuidance && <small className="muted">{order.actionGuidance}</small>}
                    {order.allowedActions.map((status) =>
                      status === 'RECEIVE' ? (
                        <button key={status} className="btn btn-ghost" type="button" disabled={busy} onClick={() => beginReceipt(order)}>
                          Record receipt
                        </button>
                      ) : status === 'IN_TRANSIT' ? (
                        <span key={status} className="ops-inline-form">
                          <label>
                            <span className="sr-only">Committed delivery time</span>
                            <input
                              type="datetime-local"
                              aria-label={`Committed delivery time for ${order.orderNumber}`}
                              min={new Date().toISOString().slice(0, 16)}
                              value={deliveryCommitments[order.id] || ''}
                              onChange={(event) => setDeliveryCommitments((current) => ({ ...current, [order.id]: event.target.value }))}
                            />
                          </label>
                          <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => advance(order, status)}>
                            {label[status]}
                          </button>
                        </span>
                      ) : (
                        <button key={status} className="btn btn-ghost" type="button" disabled={busy} onClick={() => advance(order, status)}>
                          {label[status] || status}
                        </button>
                      ),
                    )}
                  </div>
                ),
              },
            };
          })}
        />
      )}

      {receiving ? (
        <section aria-label="Goods receipt" className="card" style={{ padding: 24, margin: '18px 0' }}>
          <div className="eyebrow">Goods received note · {receiving.orderNumber}</div>
          <h2>Inspect delivered quantities</h2>
          <p className="muted">
            Record quantities received and accepted. Rejected units need a reason. Rejected units remain due until replacement is accepted.
          </p>
          <div style={{ display: 'grid', gap: 14 }}>
            {receiving.items.map((item, index) => {
              const remaining = item.quantity - (item.receivedQuantity || 0);
              const line = lines[index];
              return (
                <div key={item.id} className="ops-receipt-line">
                  <div>
                    <strong>{item.product.name}</strong>
                    <small>{item.product.sku} · {remaining} remaining</small>
                  </div>
                  <label>Received<input type="number" min="0" max={remaining} step="1" value={line.receivedQuantity} onChange={(event) => updateLine(index, 'receivedQuantity', event.target.value)} /></label>
                  <label>Accepted<input type="number" min="0" max={line.receivedQuantity} step="1" value={line.acceptedQuantity} onChange={(event) => updateLine(index, 'acceptedQuantity', event.target.value)} /></label>
                  <label>Rejection reason<input value={line.rejectionReason} onChange={(event) => updateLine(index, 'rejectionReason', event.target.value)} placeholder="Required if rejected" /></label>
                  <label>Condition notes<input value={line.conditionNotes} onChange={(event) => updateLine(index, 'conditionNotes', event.target.value)} /></label>
                </div>
              );
            })}
          </div>
          <label className="ops-field" style={{ marginTop: 16 }}>
            Receipt evidence URLs <span className="muted">(optional, one per line)</span>
            <textarea value={receiptEvidence} onChange={(event) => setReceiptEvidence(event.target.value)} placeholder="https://secure-storage.example/receipts/photo-1.jpg" rows={3} />
          </label>
          <p className="muted">Use secure HTTPS links to receipt photos or signed delivery evidence. Each link is attached to this goods-receipt record and audited.</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
            <button className="btn btn-blue" type="button" disabled={busy || lines.every((line) => line.receivedQuantity === 0)} onClick={() => void submitReceipt()}>
              {busy ? 'Saving…' : 'Save goods receipt'}
            </button>
            <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => setReceiving(null)}>Cancel</button>
          </div>
        </section>
      ) : null}

      {detailId ? (
        <OrderDrawer orderId={detailId} onClose={() => setDetailId(null)} onAction={() => { setDetailId(null); chooseView('all'); }} />
      ) : null}
    </>
  );
}

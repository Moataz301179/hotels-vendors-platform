'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { OrderDrawer } from '@/components/v2/order-drawer';
import { Chip } from '@/components/ops/primitives';

/**
 * The administrator desk.
 *
 * The platform is meant to run without an operating team, so this console is
 * built around one question: what still needs a person? The monitor leads with
 * the exceptions, the autonomy view shows what the machine decided and why, and
 * the record views exist to inspect a specific order, return or account.
 *
 * Every number is a count over stored records. Nothing is sampled or filled in.
 */

type Monitor = {
  generatedAt: string;
  suppliers: { total: number; verified: number; pending: number; suspended: number };
  catalog: { pendingReview: number; active: number };
  orders: { total: number; last24h: number };
  approvals: { waiting: number };
  requests: { open: number; quoted: number };
  returns: { open: number };
  errors: { etaRetrying: number; etaFailed: number };
  accounts: { active: number; pending: number; suspended: number };
  activity: { last24h: number };
};

type Candidate = {
  entity: 'PRODUCT' | 'RETURN';
  id: string;
  label: string;
  supplier: string | null;
  image: string | null;
  createdAt: string;
  detail: string;
  decision: { action: 'PUBLISH' | 'REJECT' | 'APPROVE_RETURN' | 'ESCALATE'; reasons: string[] };
};

type Assessment = {
  policy: { autoReturnCreditLimitEgp: number; autoReturnMaxUnits: number };
  candidates: Candidate[];
  totals: { automatic: number; exceptions: number; published: number; credited: number };
};

type OrderRow = {
  id: string;
  orderNumber: string;
  status: string;
  currency: string;
  total: number | null;
  createdAt: string;
  estimatedDelivery: string | null;
  hotel: string | null;
  supplier: string | null;
  tenant: string | null;
  lastEventAt: string | null;
  lastEvent: string | null;
};

type ReturnRow = {
  id: string;
  orderNumber: string | null;
  tenant: string | null;
  reason: string;
  status: string;
  requestedQty: number;
  approvedQty: number | null;
  amount: number;
  createdAt: string;
  resolvedAt: string | null;
};

type UserRow = {
  id: string;
  email: string;
  name: string;
  platformRole: string;
  role: string;
  status: string;
  createdAt: string;
  lastActive: string | null;
  emailVerified: boolean;
  tenant: string | null;
};

type Activity = {
  order: { id: string; orderNumber: string };
  events: Array<{ id: string; action: string | null; actorRole: string | null; at: string; hashed: boolean }>;
  receipts: Array<{ grnNumber: string; status: string; receivedAt: string | null; inspectedAt: string | null; acceptedAt: string | null }>;
};

type SupplierRow = {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string;
  commercialReg: string | null;
  website: string | null;
  email: string;
  city: string;
  status: string;
  isVerified: boolean;
  createdAt: string;
  verificationNote: string | null;
  tenantVerificationStatus: string | null;
  documents: Array<{ id: string }>;
};

type ToolCheck = { id: string; label: string; state: 'PASS' | 'FAIL' | 'UNKNOWN'; evidence: string };
type ToolResult = { decision: 'VERIFIED' | 'REJECTED' | 'ESCALATE'; summary: string; checks: ToolCheck[] };

type AutopilotAlert = {
  id: string;
  severity: 'critical' | 'warning';
  title: string;
  detail: string;
  count: number;
  oldestHours: number;
  href: string;
};

type Tab = 'monitor' | 'alerts' | 'autonomy' | 'orders' | 'returns' | 'users' | 'suppliers';

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'monitor', label: 'Monitor' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'autonomy', label: 'Autonomy' },
  { id: 'suppliers', label: 'Suppliers' },
  { id: 'orders', label: 'Orders' },
  { id: 'returns', label: 'Returns' },
  { id: 'users', label: 'People' },
];

const egp = (amount: number) =>
  new Intl.NumberFormat('en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(amount || 0);
const day = (value: string | null) => (value ? new Date(value).toLocaleDateString('en-GB') : '—');
const stamp = (value: string | null) => (value ? new Date(value).toLocaleString('en-GB') : '—');
const words = (value: string) => value.replaceAll('_', ' ').toLowerCase();
const age = (value: string) => {
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? '1 day' : `${days} days`;
};

function StatusPill({ status }: { status: string }) {
  return <span className="pill">{words(status)}</span>;
}

function Metric({ label, value, detail, tone }: { label: string; value: number | string; detail?: string; tone?: 'alert' }) {
  return (
    <div className={`card workspace-metric-card${tone === 'alert' ? ' admin-metric-alert' : ''}`}>
      <div className="eyebrow">{label}</div>
      <div className="metric">{value}</div>
      {detail ? <small>{detail}</small> : null}
    </div>
  );
}

export function AdminOperationsConsole() {
  const [tab, setTab] = useState<Tab>('monitor');
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [returns, setReturns] = useState<ReturnRow[] | null>(null);
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [suppliers, setSuppliers] = useState<SupplierRow[] | null>(null);
  const [alerts, setAlerts] = useState<AutopilotAlert[] | null>(null);
  const [toolResults, setToolResults] = useState<Record<string, ToolResult>>({});
  const [toolBusy, setToolBusy] = useState('');
  const [authority, setAuthority] = useState<{ id: string; action: 'SUSPEND' | 'REINSTATE' | 'REMOVE' } | null>(null);
  const [reason, setReason] = useState('');
  const [activity, setActivity] = useState<Activity | null>(null);
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [drawerOrder, setDrawerOrder] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);

  const loadMonitor = useCallback(async () => {
    setLoading(true);
    try {
      setMonitor(await requestJson<Monitor>('/api/v2/admin/operations?view=monitor'));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load the monitor.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAutonomy = useCallback(async () => {
    setLoading(true);
    try {
      setAssessment(await requestJson<Assessment>('/api/v2/admin/autonomy'));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to read the autonomy policy.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTab = useCallback(async (next: Tab, search: string, state: string) => {
    if (next === 'monitor') return loadMonitor();
    if (next === 'autonomy') return loadAutonomy();
    if (next === 'alerts') {
      setLoading(true);
      try {
        const result = await requestJson<{ alerts: AutopilotAlert[] }>('/api/v2/admin/alerts');
        setAlerts(result.alerts);
        setError('');
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Unable to read the autopilot alerts.');
      } finally {
        setLoading(false);
      }
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({ view: next });
      if (search.trim()) params.set('q', search.trim());
      if (state) params.set('status', state);
      if (next === 'suppliers') {
        const result = await requestJson<{ suppliers: SupplierRow[] }>('/api/v2/suppliers/verification');
        setSuppliers(result.suppliers);
      } else if (next === 'orders') {
        const result = await requestJson<{ orders: OrderRow[] }>(`/api/v2/admin/operations?${params}`);
        setOrders(result.orders);
      } else if (next === 'returns') {
        const result = await requestJson<{ returns: ReturnRow[] }>(`/api/v2/admin/operations?${params}`);
        setReturns(result.returns);
      } else {
        const result = await requestJson<{ users: UserRow[] }>(`/api/v2/admin/operations?${params}`);
        setUsers(result.users);
      }
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load this view.');
    } finally {
      setLoading(false);
    }
  }, [loadAutonomy, loadMonitor]);

  useEffect(() => {
    void loadMonitor();
  }, [loadMonitor]);

  async function runAutomation() {
    setRunning(true);
    setNotice('');
    try {
      const result = await requestJson<{ applied: Array<{ action: string; label: string }>; failures: unknown[]; remaining: number }>(
        '/api/v2/admin/autonomy',
        { method: 'POST' },
      );
      setNotice(`${result.applied.length} decision${result.applied.length === 1 ? '' : 's'} applied automatically. ${result.remaining} exception${result.remaining === 1 ? '' : 's'} still need a person.`);
      await loadAutonomy();
      await loadMonitor();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Automation could not run.');
    } finally {
      setRunning(false);
    }
  }

  async function verifySupplier(id: string) {
    setToolBusy(id);
    setError('');
    try {
      const result = await requestJson<ToolResult>(`/api/v2/admin/suppliers/${encodeURIComponent(id)}/verify`, { method: 'POST' });
      setToolResults((current) => ({ ...current, [id]: result }));
      await loadTab('suppliers', query, status);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The verification tools could not run.');
    } finally {
      setToolBusy('');
    }
  }

  async function applyAuthority() {
    if (!authority) return;
    if (reason.trim().length < 10) {
      setError('Write a reason of at least 10 characters before acting on a supplier account.');
      return;
    }
    try {
      await requestJson(`/api/v2/admin/suppliers/${encodeURIComponent(authority.id)}/authority`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: authority.action, reason: reason.trim() }),
      });
      setNotice(`Supplier ${authority.action.toLowerCase()} recorded with your reason.`);
      setAuthority(null);
      setReason('');
      await loadTab('suppliers', query, status);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The action could not be recorded.');
    }
  }

  async function showActivity(orderId: string) {
    setOpenOrder(orderId);
    setActivity(null);
    try {
      setActivity(await requestJson<Activity>(`/api/v2/admin/operations?view=activity&id=${encodeURIComponent(orderId)}`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load order activity.');
    }
  }

  const orderStatuses = Array.from(new Set((orders ?? []).map((order) => order.status)));
  const automatic = assessment?.candidates.filter((item) => item.decision.action !== 'ESCALATE') ?? [];
  const exceptions = assessment?.candidates.filter((item) => item.decision.action === 'ESCALATE') ?? [];

  return (
    <section className="admin-ops" aria-label="Network operations">
      <div className="admin-ops-tabs" role="group" aria-label="Operations views">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={tab === item.id}
            onClick={() => {
              setTab(item.id);
              setOpenOrder(null);
              setStatus('');
              setNotice('');
              void loadTab(item.id, query, '');
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="workspace-status" role="alert">
          {error}{' '}
          <button className="btn btn-ghost" type="button" onClick={() => void loadTab(tab, query, status)}>Retry</button>
        </div>
      ) : null}
      {notice ? <div className="workspace-status" role="status">{notice}</div> : null}

      {tab === 'monitor' ? (
        loading && !monitor ? (
          <p className="workspace-empty" role="status">Reading the network…</p>
        ) : monitor ? (
          <>
            <p className="admin-ops-stamp">Network state recorded {stamp(monitor.generatedAt)} · {monitor.activity.last24h} audited events in the last 24 hours</p>

            <h3 className="admin-ops-heading">Waiting for a person</h3>
            <div className="grid3">
              <Metric label="Approvals waiting" value={monitor.approvals.waiting} detail="Orders stopped at approval" tone={monitor.approvals.waiting ? 'alert' : undefined} />
              <Metric label="Listings to review" value={monitor.catalog.pendingReview} detail="Supplier submissions not yet published" tone={monitor.catalog.pendingReview ? 'alert' : undefined} />
              <Metric label="Suppliers to verify" value={monitor.suppliers.pending} detail={`${monitor.suppliers.suspended} suspended`} tone={monitor.suppliers.pending ? 'alert' : undefined} />
              <Metric label="Returns open" value={monitor.returns.open} detail="Raised and not yet resolved" tone={monitor.returns.open ? 'alert' : undefined} />
              <Metric label="ETA failures" value={monitor.errors.etaFailed} detail={`${monitor.errors.etaRetrying} retrying`} tone={monitor.errors.etaFailed ? 'alert' : undefined} />
              <Metric label="Accounts to approve" value={monitor.accounts.pending} detail={`${monitor.accounts.suspended} suspended`} tone={monitor.accounts.pending ? 'alert' : undefined} />
            </div>

            <h3 className="admin-ops-heading">The network</h3>
            <div className="grid3">
              <Metric label="Orders on record" value={monitor.orders.total} detail={`${monitor.orders.last24h} recorded in the last 24 hours`} />
              <Metric label="Suppliers" value={monitor.suppliers.total} detail={`${monitor.suppliers.verified} verified for financial activity`} />
              <Metric label="Live listings" value={monitor.catalog.active} detail="Published catalogue records" />
              <Metric label="Open requests" value={monitor.requests.open} detail={`${monitor.requests.quoted} quoted and awaiting selection`} />
              <Metric label="Accounts" value={monitor.accounts.active} detail={`${monitor.accounts.pending} pending verification`} />
            </div>
          </>
        ) : null
      ) : null}

      {tab === 'alerts' ? (
        alerts === null ? (
          <p className="workspace-empty" role="status">Reading the network for exceptions…</p>
        ) : alerts.length === 0 ? (
          <p className="workspace-empty">Nothing needs attention. No approval, return, listing or delivery has passed its threshold.</p>
        ) : (
          <>
            <p className="admin-ops-stamp">
              The autopilot watches the records and raises what has passed its threshold. It reports only — a person acts on the link.
            </p>
            <ul className="admin-ops-decisions">
              {alerts.map((alert) => (
                <li key={alert.id}>
                  <span className="admin-ops-thumb" aria-hidden="true" />
                  <div>
                    <strong>{alert.title}</strong>
                    <small className="muted">{alert.detail}</small>
                    <small className="muted">
                      {alert.count} record{alert.count === 1 ? '' : 's'}
                      {alert.oldestHours > 0 ? ` · oldest ${alert.oldestHours}h` : ''}
                    </small>
                  </div>
                  <div style={{ display: 'grid', gap: 6, justifyItems: 'end' }}>
                    <Chip label={alert.severity} />
                    <a className="btn btn-ghost" href={alert.href}>Open</a>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )
      ) : null}

      {tab === 'autonomy' ? (
        assessment === null ? (
          <p className="workspace-empty" role="status">Reading the autonomy policy…</p>
        ) : (
          <>
            <p className="admin-ops-stamp">
              The solver decides, a person approves, the autopilot executes. A preset rule stands in for approval only inside the limits below — outside them nothing moves
              without a person. Every execution records the rule that fired and why.
            </p>
            <p className="admin-ops-stamp">
              Limits: a listing publishes itself when the supplier is verified, an image is recorded and the source page sits on the supplier&apos;s own domain.
              A return credits itself up to {assessment.policy.autoReturnMaxUnits} units and {egp(assessment.policy.autoReturnCreditLimitEgp)}. Everything else is an exception.
            </p>

            <div className="grid3">
              <Metric label="Handled automatically" value={assessment.totals.automatic} detail={`${assessment.totals.published} publish · ${assessment.totals.credited} credit`} />
              <Metric label="Exceptions for you" value={assessment.totals.exceptions} detail="Outside the policy — a person decides" tone={assessment.totals.exceptions ? 'alert' : undefined} />
              <Metric label="Nothing queued" value={assessment.candidates.length === 0 ? 'Clean' : assessment.candidates.length} detail="Records waiting on any decision" />
            </div>

            <div className="admin-ops-actions">
              <button className="btn btn-blue" type="button" disabled={running || automatic.length === 0} onClick={() => void runAutomation()}>
                {running ? 'Applying…' : `Apply ${automatic.length} automatic decision${automatic.length === 1 ? '' : 's'}`}
              </button>
              <span className="muted">Each action is written to the audit log with the rule that fired.</span>
            </div>

            <h3 className="admin-ops-heading">The machine will handle</h3>
            {automatic.length === 0 ? (
              <p className="workspace-empty">Nothing is inside the policy right now.</p>
            ) : (
              <ul className="admin-ops-decisions">
                {automatic.map((item) => (
                  <li key={`${item.entity}-${item.id}`}>
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt="" width={44} height={44} loading="lazy" />
                    ) : <span className="admin-ops-thumb" aria-hidden="true" />}
                    <div>
                      <strong>{item.label}</strong>
                      <small className="muted">{item.supplier ? `${item.supplier} · ` : ''}{item.detail} · waiting {age(item.createdAt)}</small>
                      <small className="muted">{item.decision.reasons.join(' ')}</small>
                    </div>
                    <StatusPill status={item.decision.action === 'APPROVE_RETURN' ? 'auto credit' : item.decision.action.toLowerCase()} />
                  </li>
                ))}
              </ul>
            )}

            <h3 className="admin-ops-heading">Exceptions that need you</h3>
            {exceptions.length === 0 ? (
              <p className="workspace-empty">No exceptions. The policy covers everything currently queued.</p>
            ) : (
              <ul className="admin-ops-decisions">
                {exceptions.map((item) => (
                  <li key={`${item.entity}-${item.id}`}>
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt="" width={44} height={44} loading="lazy" />
                    ) : <span className="admin-ops-thumb" aria-hidden="true" />}
                    <div>
                      <strong>{item.label}</strong>
                      <small className="muted">{item.supplier ? `${item.supplier} · ` : ''}{item.detail} · waiting {age(item.createdAt)}</small>
                      <small className="muted">{item.decision.reasons.join(' ')}</small>
                    </div>
                    <StatusPill status="exception" />
                  </li>
                ))}
              </ul>
            )}
          </>
        )
      ) : null}

      {tab === 'suppliers' ? (
        <>
          <p className="admin-ops-stamp">
            Verification is performed by tools — tax identity, commercial registration, legal name, the supplier&apos;s own website over the network,
            the contact domain and the documents on file. The administrator does not verify by hand; the administrator suspends, reinstates or removes an account, with a written reason.
          </p>

          {suppliers === null ? (
            <p className="workspace-empty" role="status">Loading suppliers…</p>
          ) : suppliers.length === 0 ? (
            <p className="workspace-empty">No suppliers on record.</p>
          ) : (
            <div className="card workspace-table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Supplier</th><th>State</th><th>Tax identity</th><th>Website</th><th>Documents</th><th>Verification</th><th>Authority</th></tr>
                </thead>
                <tbody>
                  {suppliers.map((supplier) => (
                    <tr key={supplier.id}>
                      <td>
                        <strong>{supplier.name}</strong>
                        <br /><small className="muted">{supplier.legalName ?? 'no legal name'} · {supplier.city}</small>
                      </td>
                      <td>
                        <StatusPill status={supplier.status} />
                        {supplier.isVerified ? <><br /><small className="muted">verified</small></> : <><br /><small className="muted">not verified</small></>}
                      </td>
                      <td>{supplier.taxId}<br /><small className="muted">{supplier.commercialReg ?? 'no registration'}</small></td>
                      <td>{supplier.website ?? <small className="muted">none</small>}</td>
                      <td>{supplier.documents.length}</td>
                      <td>
                        <button className="btn btn-ghost" type="button" disabled={toolBusy === supplier.id} onClick={() => void verifySupplier(supplier.id)}>
                          {toolBusy === supplier.id ? 'Running tools…' : 'Verify with tools'}
                        </button>
                      </td>
                      <td>
                        <div className="admin-ops-authority">
                          <button className="btn btn-ghost" type="button" onClick={() => { setAuthority({ id: supplier.id, action: 'SUSPEND' }); setReason(''); }}>Suspend</button>
                          <button className="btn btn-ghost" type="button" onClick={() => { setAuthority({ id: supplier.id, action: 'REINSTATE' }); setReason(''); }}>Reinstate</button>
                          <button className="btn btn-ghost" type="button" onClick={() => { setAuthority({ id: supplier.id, action: 'REMOVE' }); setReason(''); }}>Remove</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {authority ? (
            <div className="card" style={{ padding: 18, marginTop: 14 }}>
              <div className="eyebrow">{authority.action.toLowerCase()} supplier</div>
              <p className="muted" style={{ margin: '6px 0 10px' }}>
                Recorded in the audit log with your name. A reason of at least 10 characters is required.
              </p>
              <label>
                Reason
                <textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} rows={3} />
              </label>
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <button className="btn btn-blue" type="button" onClick={() => void applyAuthority()}>Record {authority.action.toLowerCase()}</button>
                <button className="btn btn-ghost" type="button" onClick={() => { setAuthority(null); setReason(''); }}>Cancel</button>
              </div>
            </div>
          ) : null}

          {Object.entries(toolResults).map(([id, result]) => {
            const supplier = suppliers?.find((row) => row.id === id);
            return (
              <div className="card" key={id} style={{ padding: 18, marginTop: 14 }}>
                <div className="eyebrow">Tool result · {supplier?.name ?? id}</div>
                <p style={{ margin: '6px 0 12px' }}><strong>{result.decision === 'VERIFIED' ? 'Verified' : result.decision === 'REJECTED' ? 'Rejected' : 'Escalated'}</strong> — {result.summary}</p>
                <ul className="admin-ops-list">
                  {result.checks.map((check) => (
                    <li key={check.id}>
                      <span><strong>{check.label}</strong><br /><small className="muted">{check.evidence}</small></span>
                      <StatusPill status={check.state.toLowerCase()} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </>
      ) : null}

      {tab === 'orders' ? (
        <>
          <div className="queue-filters">
            <input
              className="queue-filter-search"
              value={query}
              placeholder="Filter by order number…"
              aria-label="Filter orders"
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void loadTab('orders', query, status); }}
            />
            <select value={status} aria-label="Filter by status" onChange={(event) => { setStatus(event.target.value); void loadTab('orders', query, event.target.value); }}>
              <option value="">All statuses</option>
              {orderStatuses.map((value) => (<option key={value} value={value}>{words(value)}</option>))}
            </select>
            <button className="btn btn-ghost" type="button" disabled={loading} onClick={() => void loadTab('orders', query, status)}>
              {loading ? 'Searching…' : 'Search'}
            </button>
          </div>

          {orders === null ? (
            <p className="workspace-empty" role="status">Loading orders…</p>
          ) : orders.length === 0 ? (
            <p className="workspace-empty">No orders match this view.</p>
          ) : (
            <div className="card workspace-table-wrap">
              <table className="table">
                <thead>
                  <tr><th>#</th><th>Order</th><th>Status</th><th>Hotel</th><th>Supplier</th><th>Total</th><th>Created</th><th>Last recorded event</th><th /></tr>
                </thead>
                <tbody>
                  {orders.map((order, index) => (
                    <tr key={order.id}>
                      <td className="muted">{index + 1}</td>
                      <td><strong>{order.orderNumber}</strong></td>
                      <td><StatusPill status={order.status} /></td>
                      <td>{order.hotel ?? order.tenant ?? '—'}</td>
                      <td>{order.supplier ?? '—'}</td>
                      <td>{order.total === null ? '—' : `${order.total.toLocaleString('en-EG')} ${order.currency}`}</td>
                      <td>{day(order.createdAt)}</td>
                      <td>
                        {order.lastEventAt ? <>{day(order.lastEventAt)}<br /><small className="muted">{order.lastEvent ? words(order.lastEvent) : 'recorded'}</small></> : <small className="muted">None recorded</small>}
                        {order.estimatedDelivery ? <><br /><small className="muted">ETA {day(order.estimatedDelivery)}</small></> : null}
                      </td>
                      <td><button className="btn btn-ghost" type="button" onClick={() => void showActivity(order.id)}>Tracking</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {openOrder ? (
            <div className="card" style={{ padding: 20, marginTop: 16 }}>
              <div className="workspace-section-heading">
                <div>
                  <div className="eyebrow">Recorded tracking</div>
                  <h2 style={{ fontSize: 20 }}>{activity?.order.orderNumber ?? 'Order'}</h2>
                  <p>Every entry below is an audit event the platform wrote for this order, oldest first. Nothing is inferred.</p>
                </div>
                <button className="btn btn-ghost" type="button" onClick={() => { setOpenOrder(null); setActivity(null); }}>Close</button>
              </div>
              {activity === null ? (
                <p className="workspace-empty" role="status">Loading order activity…</p>
              ) : activity.events.length === 0 ? (
                <p className="workspace-empty">No audit events recorded for this order yet.</p>
              ) : (
                <ol className="admin-ops-timeline">
                  {activity.events.map((event) => (
                    <li key={event.id}>
                      <time dateTime={event.at}>{stamp(event.at)}</time>
                      <span>{event.action ? words(event.action) : 'recorded'}</span>
                      <small className="muted">{event.actorRole ?? 'system'}{event.hashed ? ' · hash recorded' : ''}</small>
                    </li>
                  ))}
                </ol>
              )}
              {activity && activity.receipts.length > 0 ? (
                <table className="table" style={{ marginTop: 14 }}>
                  <thead><tr><th>Goods receipt</th><th>Status</th><th>Received</th><th>Inspected</th><th>Accepted</th></tr></thead>
                  <tbody>
                    {activity.receipts.map((receipt) => (
                      <tr key={receipt.grnNumber}>
                        <td>{receipt.grnNumber}</td>
                        <td><StatusPill status={receipt.status} /></td>
                        <td>{stamp(receipt.receivedAt)}</td>
                        <td>{stamp(receipt.inspectedAt)}</td>
                        <td>{stamp(receipt.acceptedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
              <div style={{ marginTop: 14 }}>
                <button className="btn btn-blue" type="button" onClick={() => setDrawerOrder(openOrder)}>Open full order detail</button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {tab === 'returns' ? (
        returns === null ? (
          <p className="workspace-empty" role="status">Loading returns…</p>
        ) : returns.length === 0 ? (
          <p className="workspace-empty">No return requests on record.</p>
        ) : (
          <div className="card workspace-table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Reason</th><th>Status</th><th>Requested</th><th>Approved</th><th>Amount</th><th>Raised</th><th>Resolved</th></tr></thead>
              <tbody>
                {returns.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.orderNumber ?? row.id.slice(-8).toUpperCase()}</strong><br /><small className="muted">{row.tenant ?? '—'}</small></td>
                    <td>{words(row.reason)}</td>
                    <td><StatusPill status={row.status} /></td>
                    <td>{row.requestedQty}</td>
                    <td>{row.approvedQty ?? '—'}</td>
                    <td>{egp(row.amount)}</td>
                    <td>{day(row.createdAt)}</td>
                    <td>{day(row.resolvedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}

      {tab === 'users' ? (
        <>
          <div className="queue-filters">
            <input
              className="queue-filter-search"
              value={query}
              placeholder="Filter by name or email…"
              aria-label="Filter accounts"
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void loadTab('users', query, status); }}
            />
            <select value={status} aria-label="Filter by account status" onChange={(event) => { setStatus(event.target.value); void loadTab('users', query, event.target.value); }}>
              <option value="">All account states</option>
              {['ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED', 'INACTIVE', 'REJECTED'].map((value) => (
                <option key={value} value={value}>{words(value)}</option>
              ))}
            </select>
            <button className="btn btn-ghost" type="button" disabled={loading} onClick={() => void loadTab('users', query, status)}>
              {loading ? 'Searching…' : 'Search'}
            </button>
          </div>

          {users === null ? (
            <p className="workspace-empty" role="status">Loading accounts…</p>
          ) : users.length === 0 ? (
            <p className="workspace-empty">No accounts match this view.</p>
          ) : (
            <div className="card workspace-table-wrap">
              <table className="table">
                <thead><tr><th>Person</th><th>Organization</th><th>Role</th><th>Status</th><th>Joined</th><th>Last active</th><th>Email</th></tr></thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td><strong>{user.name || user.email}</strong></td>
                      <td>{user.tenant ?? '—'}</td>
                      <td>{user.platformRole}<br /><small className="muted">{words(user.role)}</small></td>
                      <td><StatusPill status={user.status} /></td>
                      <td>{day(user.createdAt)}</td>
                      <td>{user.lastActive ? stamp(user.lastActive) : <small className="muted">Never recorded</small>}</td>
                      <td>{user.email}<br /><small className="muted">{user.emailVerified ? 'email verified' : 'email unverified'}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}

      {drawerOrder ? <OrderDrawer orderId={drawerOrder} onClose={() => setDrawerOrder(null)} onAction={() => { setDrawerOrder(null); void loadTab('orders', query, status); }} /> : null}
    </section>
  );
}

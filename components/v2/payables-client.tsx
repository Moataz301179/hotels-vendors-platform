'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import styles from './payables.module.css';

type PayableStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'ON_HOLD' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED';

type Ref = { id: string; name?: string | null; invoiceNumber?: string | null; orderNumber?: string | null; status?: string | null; issueDate?: string | null; dueDate?: string | null; total?: string | number | null; netPayable?: string | number | null; currency?: string | null };
type AuditEntry = { id: string; actionType: string | null; actorRole: string | null; actorId: string | null; changes: unknown; createdAt: string; entityName: string | null; entityId: string };
type Payment = { id: string; paymentNumber: string; amount: string | number | null; currency: string; status: string; method: string; paidAt: string | null; referenceCode: string | null; createdAt: string };
type CreditNote = { id: string; number: string; amount: string | number; currency: string; status: string; reason: string | null; createdAt: string };
type ReceiptLine = { grnNumber: string; sku: string | null; productName: string | null; orderedQuantity: number; receivedQuantity: number; acceptedQuantity: number; rejectedQuantity: number; unitPrice: number; acceptedValue: number };

type Payable = {
  id: string;
  tenantId: string;
  hotelId: string;
  supplierId: string;
  orderId: string;
  invoiceId: string;
  currency: string;
  invoiceSubtotal: string | number;
  invoiceTax: string | number;
  invoiceTotal: string | number;
  acceptedGrnValue: string | number | null;
  approvedAmount: string | number | null;
  creditNoteAmount: string | number;
  paidAmount: string | number;
  status: PayableStatus;
  validationStatus: string;
  discrepancyReason: string | null;
  approvalNote: string | null;
  approvedById: string | null;
  approvedAt: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  invoice?: Ref | null;
  supplier?: Ref | null;
  hotel?: Ref | null;
  order?: Ref | null;
};

type PayableDetail = Payable & {
  payments: Payment[];
  creditNotes: CreditNote[];
  auditEntries: AuditEntry[];
  receiptLines: ReceiptLine[];
  reconciliation: { confirmedPaidAmount: number; creditNoteAmount: number; approvedAmount: number; remaining: number; evidence: string[] };
};

type ListResponse = { payables: Payable[]; total: number; take: number; skip: number; summary: { total: number; outstandingAmount: number; overdueCount: number; onHoldCount: number; pendingApprovalCount: number } };

const STATUS_LABEL: Record<PayableStatus, string> = {
  PENDING_APPROVAL: 'Pending approval',
  APPROVED: 'Approved',
  ON_HOLD: 'On hold',
  PARTIALLY_PAID: 'Partially paid',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
};

const fmtMoney = (value: string | number | null | undefined, currency = 'EGP') => {
  if (value == null || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${n.toLocaleString('en-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
};
const fmtDate = (value: string | null | undefined) => value ? new Date(value).toLocaleDateString('en-GB') : '—';
const fmtDateTime = (value: string | null | undefined) => value ? new Date(value).toLocaleString('en-GB') : '—';

function statusTone(status: PayableStatus) {
  if (status === 'PAID') return styles.toneGreen;
  if (status === 'ON_HOLD' || status === 'CANCELLED') return styles.toneRed;
  if (status === 'PARTIALLY_PAID' || status === 'PENDING_APPROVAL') return styles.toneAmber;
  return styles.toneSlate;
}

function dueState(p: Payable) {
  if (!p.dueDate || ['PAID', 'CANCELLED'].includes(p.status)) return null;
  const due = new Date(p.dueDate);
  const now = new Date();
  const diff = Math.ceil((due.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
  if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, tone: styles.toneRed };
  if (diff <= 7) return { label: `Due in ${diff}d`, tone: styles.toneAmber };
  return { label: `Due ${fmtDate(p.dueDate)}`, tone: styles.toneSlate };
}

function asMessage(error: unknown) {
  if (!(error instanceof Error)) return 'Unable to load accounts payable records.';
  const msg = error.message;
  if (msg === 'UNAUTHENTICATED') return 'Your session is required. Sign in again to view payables.';
  if (msg === 'PAYABLE_ROLE_REQUIRED' || msg === 'PAYABLE_APPROVER_ROLE_REQUIRED') return 'Your role does not have access to this accounts payable action.';
  if (msg === 'PAYABLE_NOT_FOUND') return 'The payable record was not found for this workspace.';
  if (msg === 'PAYABLE_NOT_APPROVABLE') return 'This payable cannot be approved in its current state.';
  if (msg === 'PAYABLE_NOT_REVALIDATABLE') return 'This payable is past the pre-approval matching stage and cannot be revalidated.';
  if (msg === 'INVALID_PAYABLE_STATUS') return 'The selected status filter is not valid.';
  return msg;
}

export function PayablesClient({ initialInvoiceId }: { initialInvoiceId?: string } = {}) {
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState<string>('');
  const [due, setDue] = useState<string>('all');
  const [q, setQ] = useState('');
  const [qDraft, setQDraft] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<PayableDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailNonce, setDetailNonce] = useState(0);
  const [busyAction, setBusyAction] = useState<'APPROVE' | 'RECONCILE' | 'REVALIDATE' | 'CREATE' | null>(null);
  const [approvalNote, setApprovalNote] = useState('');
  const [createInvoiceId, setCreateInvoiceId] = useState(initialInvoiceId ?? '');

  const load = useCallback(async (opts?: { status?: string; q?: string; due?: string }) => {
    const s = opts?.status ?? status;
    const qq = opts?.q ?? q;
    const dd = opts?.due ?? due;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (s) params.set('status', s);
      if (qq.trim()) params.set('q', qq.trim());
      if (dd && dd !== 'all') params.set('due', dd);
      params.set('take', '50');
      const res = await requestJson<ListResponse>(`/api/v2/payables?${params.toString()}`);
      setData(res);
      setSelectedId((current) => {
        const resolved = current && res.payables.some((p) => p.id === current) ? current : (res.payables[0]?.id ?? null);
        if (resolved !== current) { setDetail(null); setDetailLoading(Boolean(resolved)); }
        return resolved;
      });
    } catch (e) {
      setError(asMessage(e));
    } finally {
      setLoading(false);
    }
  }, [status, q, due]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const params = new URLSearchParams();
        params.set('take', '50');
        const res = await requestJson<ListResponse>(`/api/v2/payables?${params.toString()}`);
        if (cancelled) return;
        setData(res);
        setSelectedId((current) => {
          const resolved = current && res.payables.some((p) => p.id === current) ? current : (res.payables[0]?.id ?? null);
          if (resolved !== current) { setDetail(null); setDetailLoading(Boolean(resolved)); }
          return resolved;
        });
      } catch (e) {
        if (!cancelled) setError(asMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await requestJson<{ payable: PayableDetail }>(`/api/v2/payables/${selectedId}`);
        if (!cancelled) setDetail(res.payable);
      } catch (e) {
        if (!cancelled) { setError(asMessage(e)); setDetail(null); }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedId, detailNonce]);

  const summary = data?.summary;

  async function runAction(action: 'APPROVE' | 'RECONCILE' | 'REVALIDATE') {
    if (!selectedId) return;
    setBusyAction(action);
    setError('');
    setNotice('');
    try {
      const res = await requestJson<{ payable: Payable; reconciliation?: PayableDetail['reconciliation'] | null; idempotent?: boolean }>(`/api/v2/payables/${selectedId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, note: action === 'APPROVE' ? approvalNote || undefined : undefined }),
      });
      setNotice(action === 'APPROVE'
        ? (res.idempotent ? 'Payable was already approved.' : 'Payable approved and recorded.')
        : action === 'REVALIDATE'
          ? (res.idempotent ? 'Payable match is unchanged from current receipts.' : `Payable match revalidated: ${res.payable.validationStatus.replaceAll('_', ' ').toLowerCase()} / ${res.payable.status.replaceAll('_', ' ').toLowerCase()}.`)
          : 'Payable reconciliation refreshed from confirmed payments and issued credit notes.');
      setApprovalNote('');
      await load();
      const detailRes = await requestJson<{ payable: PayableDetail }>(`/api/v2/payables/${selectedId}`);
      setDetail(detailRes.payable);
    } catch (e) {
      setError(asMessage(e));
    } finally {
      setBusyAction(null);
    }
  }

  async function createPayable() {
    const invoiceId = createInvoiceId.trim();
    if (!invoiceId) { setError('Invoice ID is required to create a payable.'); return; }
    setBusyAction('CREATE');
    setError('');
    setNotice('');
    try {
      const res = await requestJson<{ payable: Payable; idempotent?: boolean }>('/api/v2/payables', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ invoiceId }),
      });
      setNotice(res.idempotent ? 'Payable already exists for this invoice.' : 'Payable created from invoice.');
      setCreateInvoiceId('');
      await load();
      setSelectedId(res.payable.id);
    } catch (e) {
      setError(asMessage(e));
    } finally {
      setBusyAction(null);
    }
  }

  const rows = data?.payables ?? [];
  const selected = detail ?? rows.find((p) => p.id === selectedId) ?? null;

  return (
    <div className={styles.surface}>
      <header className={styles.hero}>
        <div>
          <span className="eyebrow">Finance and control</span>
          <h2>Accounts payable</h2>
          <p>Invoice-backed payables, approval state, confirmed payments, credit notes, and audit evidence. HotelsVendors records the operational state; it does not initiate external payments.</p>
        </div>
        <div className={styles.metrics} aria-label="Accounts payable summary">
          <div className={styles.metric}><span>Open records</span><strong>{summary?.total ?? (loading ? '…' : 0)}</strong></div>
          <div className={styles.metric}><span>Outstanding</span><strong>{summary ? fmtMoney(summary.outstandingAmount) : (loading ? '…' : '—')}</strong></div>
          <div className={styles.metric}><span>Overdue</span><strong>{summary?.overdueCount ?? (loading ? '…' : 0)}</strong></div>
          <div className={styles.metric}><span>On hold</span><strong>{summary?.onHoldCount ?? (loading ? '…' : 0)}</strong></div>
        </div>
      </header>

      {error ? <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div> : null}
      {notice ? <div className={`${styles.notice} ${styles.noticeOk}`} role="status">{notice}</div> : null}

      <section className={styles.section} aria-labelledby="payables-create-title">
        <div className={styles.sectionHead}>
          <div>
            <span className="eyebrow">Create from invoice</span>
            <h2 id="payables-create-title">Register a payable</h2>
            <p>Create a payable from an existing invoice. The system validates against accepted GRN value and prevents duplicates.</p>
          </div>
        </div>
        <div className={styles.controls}>
          <label className={styles.control} style={{ minWidth: 320, flex: 1 }}>
            Invoice ID
            <input value={createInvoiceId} onChange={(e) => setCreateInvoiceId(e.target.value)} placeholder="Invoice ID (from Invoices)" />
          </label>
          <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => void createPayable()} disabled={busyAction !== null || !createInvoiceId.trim()}>
            {busyAction === 'CREATE' ? 'Creating…' : 'Create payable'}
          </button>
        </div>
      </section>

      <div className={styles.layout}>
        <section className={styles.section} aria-labelledby="payables-list-title">
          <div className={styles.sectionHead}>
            <div>
              <span className="eyebrow">Payables</span>
              <h2 id="payables-list-title">Payable records</h2>
              <p>Amounts, due dates, supplier/property context, and workflow state. Select a row for details and actions.</p>
            </div>
          </div>

          <div className={styles.controls}>
            <label className={styles.control}>
              Search
              <input value={qDraft} onChange={(e) => setQDraft(e.target.value)} placeholder="Invoice/order/supplier ID" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setQ(qDraft); void load({ q: qDraft, status, due }); } }} />
            </label>
            <label className={styles.control}>
              Status
              <select value={status} onChange={(e) => { const v = e.target.value; setStatus(v); void load({ status: v, q, due }); }}>
                <option value="">All statuses</option>
                {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className={styles.control}>
              Due
              <select value={due} onChange={(e) => { const v = e.target.value; setDue(v); void load({ due: v, q, status }); }}>
                <option value="all">All due dates</option>
                <option value="overdue">Overdue</option>
                <option value="due_7d">Due in 7 days</option>
              </select>
            </label>
            <button className={styles.btn} onClick={() => { setQ(qDraft); void load({ q: qDraft, status, due }); }} disabled={loading}>Apply</button>
            <button className={styles.btn} onClick={() => { setQDraft(''); setQ(''); setStatus(''); setDue('all'); void load({ q: '', status: '', due: 'all' }); }} disabled={loading}>Clear</button>
          </div>

          {loading ? <p className={styles.empty}>Loading payables…</p> : rows.length === 0 ? (
            <p className={styles.empty}>No payable records found for this filter. Create one from an invoice, or clear filters.</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Payable</th>
                    <th>Supplier / Property</th>
                    <th>Invoice / Order</th>
                    <th>Due</th>
                    <th>Status</th>
                    <th>Total</th>
                    <th>Outstanding</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const dueInfo = dueState(p);
                    const outstanding = Math.max(0, Number(p.invoiceTotal) - Number(p.paidAmount) - Number(p.creditNoteAmount));
                    return (
                      <tr key={p.id} aria-selected={selectedId === p.id}>
                        <td>
                          <button className={styles.rowBtn} onClick={() => { setSelectedId(p.id); setDetail(null); setDetailLoading(true); setDetailNonce((n) => n + 1); }}>
                            <div className={styles.mono}>{p.id.slice(-10).toUpperCase()}</div>
                            <div className={styles.small}>{fmtDate(p.createdAt)}</div>
                          </button>
                        </td>
                        <td>
                          <div>{p.supplier?.name ?? p.supplierId.slice(-8)}</div>
                          <div className={styles.small}>{p.hotel?.name ?? p.hotelId.slice(-8)}</div>
                        </td>
                        <td>
                          <div>{p.invoice?.invoiceNumber ?? p.invoiceId.slice(-8)}</div>
                          <div className={styles.small}>{p.order?.orderNumber ?? p.orderId.slice(-8)}</div>
                        </td>
                        <td>
                          <div>{fmtDate(p.dueDate)}</div>
                          {dueInfo ? <div className={`${styles.small}`}><span className={`${styles.chip} ${dueInfo.tone}`}>{dueInfo.label}</span></div> : null}
                        </td>
                        <td><span className={`${styles.chip} ${statusTone(p.status)}`}>{STATUS_LABEL[p.status]}</span></td>
                        <td className={styles.numeric}>{fmtMoney(p.invoiceTotal, p.currency)}</td>
                        <td className={styles.numeric}>{fmtMoney(outstanding, p.currency)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className={styles.detail} aria-labelledby="payable-detail-title">
          <span className="eyebrow">Detail</span>
          <h3 id="payable-detail-title">{selected ? `Payable ${selected.id.slice(-10).toUpperCase()}` : 'No payable selected'}</h3>
          <p>{selected ? 'Review invoice/GRN basis, approval, confirmed payments, credit notes, and audit history.' : 'Select a payable record to inspect details and take allowed actions.'}</p>

          {detailLoading ? <p className={styles.empty}>Loading detail…</p> : selected ? (
            <>
              <dl className={styles.kv}>
                <dt>Status</dt><dd><span className={`${styles.chip} ${statusTone(selected.status)}`}>{STATUS_LABEL[selected.status]}</span></dd>
                <dt>Validation</dt><dd>{selected.validationStatus}{selected.discrepancyReason ? <div className={styles.small} style={{ marginTop: 4 }}>{selected.discrepancyReason}</div> : null}</dd>
                <dt>Supplier</dt><dd>{selected.supplier?.name ?? selected.supplierId}</dd>
                <dt>Property</dt><dd>{selected.hotel?.name ?? selected.hotelId}</dd>
                <dt>Invoice</dt><dd><span className={styles.mono}>{selected.invoice?.invoiceNumber ?? selected.invoiceId}</span></dd>
                <dt>Order</dt><dd><span className={styles.mono}>{selected.order?.orderNumber ?? selected.orderId}</span></dd>
                <dt>Invoice total</dt><dd className={styles.numeric}>{fmtMoney(selected.invoiceTotal, selected.currency)}</dd>
                <dt>Accepted GRN</dt><dd className={styles.numeric}>{selected.acceptedGrnValue == null ? 'No accepted GRN' : fmtMoney(selected.acceptedGrnValue, selected.currency)}</dd>
                <dt>Approved amount</dt><dd className={styles.numeric}>{selected.approvedAmount == null ? 'Not approved' : fmtMoney(selected.approvedAmount, selected.currency)}</dd>
                <dt>Confirmed paid</dt><dd className={styles.numeric}>{fmtMoney((detail?.reconciliation.confirmedPaidAmount ?? Number(selected.paidAmount)), selected.currency)}</dd>
                <dt>Credit notes</dt><dd className={styles.numeric}>{fmtMoney((detail?.reconciliation.creditNoteAmount ?? Number(selected.creditNoteAmount)), selected.currency)}</dd>
                <dt>Remaining</dt><dd className={styles.numeric}>{fmtMoney(detail?.reconciliation.remaining ?? Math.max(0, Number(selected.invoiceTotal) - Number(selected.paidAmount) - Number(selected.creditNoteAmount)), selected.currency)}</dd>
                <dt>Due date</dt><dd>{fmtDate(selected.dueDate)}</dd>
                <dt>Approved by</dt><dd>{selected.approvedById ? <span className={styles.mono}>{selected.approvedById}</span> : '—'} {selected.approvedAt ? <span className={styles.small}>({fmtDateTime(selected.approvedAt)})</span> : null}</dd>
              </dl>

              <div className={styles.subsection}>
                <h4>Actions</h4>
                <p className={styles.small}>Approve is available only for pending, matched payables and authorized finance roles. Revalidate re-runs the invoice-to-receipt match from current accepted GRNs and the order delivery basis without approving. Reconcile recalculates from confirmed paid payments and issued credit notes; it does not create payments.</p>
                <label className={styles.control} style={{ marginTop: 10 }}>
                  Approval note (optional)
                  <textarea className={styles.noteInput} value={approvalNote} onChange={(e) => setApprovalNote(e.target.value)} placeholder="Evidence or approval note" />
                </label>
                <div className={styles.actions}>
                  <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => void runAction('APPROVE')} disabled={busyAction !== null || selected.status !== 'PENDING_APPROVAL'}> {busyAction === 'APPROVE' ? 'Approving…' : 'Approve payable'} </button>
                  <button className={styles.btn} onClick={() => void runAction('REVALIDATE')} disabled={busyAction !== null || !['PENDING_APPROVAL', 'ON_HOLD'].includes(selected.status)}>{busyAction === 'REVALIDATE' ? 'Revalidating…' : 'Revalidate match'}</button>
                  <button className={styles.btn} onClick={() => void runAction('RECONCILE')} disabled={busyAction !== null}>{busyAction === 'RECONCILE' ? 'Reconciling…' : 'Refresh reconciliation'}</button>
                </div>
              </div>

              <div className={styles.subsection}>
                <h4>Payment records</h4>
                <p className={styles.small}>Only externally confirmed PAID records with a paid timestamp count toward settlement reconciliation; failed or pending records are shown but excluded.</p>
                {detail?.payments?.length ? (
                  <ul className={styles.list}>
                    {detail.payments.map((p) => (
                      <li key={p.id}>
                        <div><strong>{fmtMoney(p.amount, p.currency)}</strong> <span className={styles.muted}>· {p.status}</span></div>
                        <div className={styles.small}>{p.paymentNumber} · {p.method} · {p.paidAt ? `paid ${fmtDateTime(p.paidAt)}` : 'no confirmed paid timestamp'} {p.referenceCode ? `· ref ${p.referenceCode}` : ''}</div>
                      </li>
                    ))}
                  </ul>
                ) : <p className={styles.small}>No payment records linked to this invoice.</p>}
              </div>

              <div className={styles.subsection}>
                <h4>Credit notes</h4>
                {detail?.creditNotes?.length ? (
                  <ul className={styles.list}>
                    {detail.creditNotes.map((n) => (
                      <li key={n.id}>
                        <div><strong>{fmtMoney(n.amount, n.currency)}</strong> <span className={styles.muted}>· {n.status}</span></div>
                        <div className={styles.small}>{n.number}{n.reason ? ` · ${n.reason}` : ''}</div>
                      </li>
                    ))}
                  </ul>
                ) : <p className={styles.small}>No credit notes recorded.</p>}
              </div>

              <div className={styles.subsection}>
                <h4>Reconciliation basis</h4>
                {detail?.reconciliation.evidence?.length ? (
                  <ul className={styles.list}>
                    {detail.reconciliation.evidence.map((line) => <li key={line} className={styles.small}>{line}</li>)}
                  </ul>
                ) : null}
                {detail?.receiptLines?.length ? (
                  <ul className={styles.list} style={{ marginTop: 10 }}>
                    {detail.receiptLines.map((line, i) => (
                      <li key={`${line.grnNumber}-${i}`}>
                        <div><strong>{line.productName ?? line.sku ?? 'Order line'}</strong> <span className={styles.muted}>· {line.grnNumber}</span></div>
                        <div className={styles.small}>Accepted {line.acceptedQuantity} / {line.orderedQuantity} ordered (received {line.receivedQuantity}, rejected {line.rejectedQuantity}) × {fmtMoney(line.unitPrice, selected.currency)} = <span className={styles.numeric}>{fmtMoney(line.acceptedValue, selected.currency)}</span></div>
                      </li>
                    ))}
                  </ul>
                ) : <p className={styles.small}>No accepted goods receipt lines found for this order.</p>}
              </div>

              <div className={styles.subsection}>
                <h4>Audit trail</h4>
                {detail?.auditEntries?.length ? (
                  <ul className={styles.list}>
                    {detail.auditEntries.map((a) => {
                      const changes = a.changes && typeof a.changes === 'object' ? a.changes as Record<string, unknown> : null;
                      const kind = typeof changes?.kind === 'string' ? changes.kind : null;
                      return (
                        <li key={a.id}>
                          <div><strong>{kind ?? a.actionType ?? 'EVENT'}</strong> <span className={styles.muted}>· {a.actorRole ?? 'system'}{a.actorId ? ` (${a.actorId})` : ''}</span></div>
                          <div className={styles.small}>{fmtDateTime(a.createdAt)}{a.entityName ? ` · ${a.entityName}` : ''}</div>
                        </li>
                      );
                    })}
                  </ul>
                ) : <p className={styles.small}>No audit entries found for this payable/invoice.</p>}
              </div>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

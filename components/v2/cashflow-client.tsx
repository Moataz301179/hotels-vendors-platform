'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, CreditCard, Landmark, Percent, Receipt, ShieldCheck, TrendingUp } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './cashflow.module.css';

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

type CreditFacility = {
  id: string;
  hotelId: string;
  status: string;
  limit: number | string | null;
  utilized: number | string | null;
  interestRate: number | string | null;
  factoringCompanyId: string | null;
};

const number = (v: number | string | null) => (v == null ? '—' : Number(v) || 0);
const statusTone = (s: string) => (s === 'APPROVED' || s === 'DISBURSED' || s === 'SETTLED' ? styles.toneGreen : s === 'REJECTED' || s === 'DEFAULTED' ? styles.toneRed : styles.toneAmber);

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
      .then(([f, o]) => {
        if (!active) return;
        setRequests(f.requests ?? []);
        setOrders(o.orders ?? []);
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : 'Unable to load cashflow.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pending = useMemo(() => orders.filter((o) => o.status === 'PENDING_APPROVAL' || o.status === 'APPROVED').length, [orders]);
  const totalOrders = useMemo(() => orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0), [orders]);

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">Cashflow · Money in view</span>
        <h2>Where the money sits, what is due, what is still in motion.</h2>
        <p>Hotel sees credit on terms; supplier sees cash via funder; funder sees referrals; admin sees overview. Cash price never shown to hotel; funder fee never shown to hotel.</p>
      </div>
      <div className={styles.metrics} aria-label="Cashflow summary">
        <div className={styles.metric}><span>Open orders</span><strong>{pending}</strong></div>
        <div className={styles.metric}><span>Order value</span><strong>{totalOrders.toLocaleString('en-EG')} EGP</strong></div>
        <div className={styles.metric}><span>Factoring requests</span><strong>{requests.length}</strong></div>
      </div>
    </header>

    {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div>}

    <section className={styles.section} aria-labelledby="cashflow-requests-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Factoring status</span>
          <h2 id="cashflow-requests-title">Factoring requests</h2>
          <p>Funded against a valid ETA invoice through a licensed funder, so the same invoice can never be financed twice. Settlement is typically within 48 hours.</p>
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
                  <td><span className={`chip ${statusTone(r.status)}`}>{r.status}</span></td>
                  <td className={styles.numeric}>{number(r.requestedAmount).toLocaleString('en-EG')} EGP</td>
                  <td>{r.factoringCompanyId ?? '—'}</td>
                  <td>{r.disbursedAt ? new Date(r.disbursedAt).toLocaleDateString('en-EG') : '—'}</td>
                  <td>{r.settledAt ? new Date(r.settledAt).toLocaleDateString('en-EG') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.empty}>No factoring requests yet. A request is raised only after an invoice is valid with ETA.</p>
      )}
    </section>

    <section className={styles.section} aria-labelledby="cashflow-orders-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Orders</span>
          <h2 id="cashflow-orders-title">Order values</h2>
          <p>Every order with its total and payment term, following one status from approval through to settlement.</p>
        </div>
        <CreditCard size={24} aria-hidden="true" />
      </div>
      {loading ? <p className={styles.empty} role="status">Loading orders…</p> : orders.length ? (
        <div className={styles.table}>
          <table className="table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Status</th>
                <th>Total</th>
                <th>Payment term</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.orderNumber ?? o.id.slice(-8).toUpperCase()}</td>
                  <td><span className={`chip ${statusTone(o.status)}`}>{o.status}</span></td>
                  <td className={styles.numeric}>{number(o.total).toLocaleString('en-EG')} EGP</td>
                  <td>{o.status === 'PENDING_APPROVAL' ? '90 days @ 0%' : o.status === 'APPROVED' ? '90 days @ 0%' : 'Per terms'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.empty}>No orders yet. Approved purchase orders appear here with their value and payment term.</p>
      )}
    </section>

    <p className={styles.disclaimer}>
      Hotels Vendors operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.
    </p>
  </div>;
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Package, Search, ShieldCheck, Truck } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './po-journey.module.css';

type JourneyEvent = {
  id: string;
  orderId: string;
  pillar: string;
  phase: string;
  actorRole: string;
  fromStatus: string | null;
  toStatus: string | null;
  payload: Record<string, unknown>;
  evidenceHash: string;
  previousEventId: string | null;
  correlationId: string;
  slaDeadlineAt: string | null;
  slaBreachedAt: string | null;
  createdAt: string;
};

type JourneyState = {
  correlationId: string;
  orderId: string;
  currentPhase: string | null;
  currentPillar: string | null;
  lastEventId: string;
  events: JourneyEvent[];
};

type OrderRow = {
  id: string;
  orderNumber: string | null;
  status: string;
  total: number | string | null;
  etaCompliance: string;
  items: { product: { name: string; sku: string } | null }[];
};

const STEPS = ['Initiation', 'Packing', 'Dispatch', 'GPS + Temp', 'Receiving', 'GRN', 'Invoice'];
const phaseToStep = (phase: string) => {
  if (phase.includes('REQUISITION') || phase.includes('RFQ')) return 0;
  if (phase.includes('QUOTE') || phase.includes('CONFIRMED')) return 1;
  if (phase.includes('CARRIER') || phase.includes('SHIPMENT')) return 2;
  if (phase.includes('IN_TRANSIT') || phase.includes('DELIVERY_EVIDENCE')) return 3;
  if (phase.includes('RECEIPT') || phase.includes('RECEIVE')) return 4;
  if (phase.includes('GRN')) return 5;
  if (phase.includes('ETA') || phase.includes('INVOICE') || phase.includes('FUNDING')) return 6;
  return -1;
};

const toneFor = (s: string) => (s === 'ACCEPTED' || s === 'DELIVERED' || s === 'SETTLED' ? styles.toneGreen : s === 'REJECTED' || s === 'BLOCKED' ? styles.toneRed : styles.toneAmber);

export function PoJourneyClient({ initialCorrelationId }: { initialCorrelationId: string | null }) {
  const [correlationId, setCorrelationId] = useState(initialCorrelationId ?? '');
  const [journey, setJourney] = useState<JourneyState | null>(null);
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (id: string) => {
    if (!id.trim()) return;
    setLoading(true);
    setError('');
    try {
      const [j, o] = await Promise.all([
        requestJson<JourneyState>(`/api/v2/po-journey/${encodeURIComponent(id)}`),
        requestJson<{ orders: OrderRow[] }>('/api/v2/orders'),
      ]);
      setJourney(j);
      // Only show the order this journey actually belongs to. Falling back to
      // the first available order displays unrelated commercial data.
      const match = (o.orders ?? []).find((x) => x.id === j.orderId) ?? null;
      setOrder(match);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load journey.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCorrelationId) void load(initialCorrelationId);
  }, [initialCorrelationId, load]);

  const currentStep = journey ? phaseToStep(journey.currentPhase ?? '') : -1;
  // Evidence can be attached to any event in the chain, not only the first.
  const findEvidence = (...keys: string[]) => {
    for (const event of journey?.events ?? []) {
      for (const key of keys) {
        const value = event.payload?.[key];
        if (value != null && value !== '') return value;
      }
    }
    return null;
  };
  const etaUuid = findEvidence('etaUuid', 'eta_uuid') as string | null;
  const driverCode = findEvidence('driverCode', 'deliveryCode') as string | null;
  const tempLog = findEvidence('tempLog') as { pickup?: number; arrival?: number } | null;

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">PO Journey · 7-step timeline</span>
        <h1 className="sr-only">PO Journey</h1>
        <h2>Initiation → Packing → Dispatch → GPS + Temp → Receiving → GRN → Invoice</h2>
        <p>Enter a correlationId to inspect the journey activity records. ETA UUID, driver code, and temp log appear when recorded on the events.</p>
      </div>
      <div className={styles.search}>
        <input
          type="text"
          value={correlationId}
          onChange={(e) => setCorrelationId(e.target.value)}
          placeholder="correlationId"
          aria-label="Correlation ID"
        />
        <button className="btn btn-blue" onClick={() => void load(correlationId)}><Search size={16} /> Load journey</button>
      </div>
    </header>

    {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div>}

    <section className={styles.section} aria-labelledby="journey-timeline-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Timeline</span>
          <h2 id="journey-timeline-title">Journey steps</h2>
          <p>Current phase: {journey?.currentPhase ?? '—'} · Pillar: {journey?.currentPillar ?? '—'}</p>
        </div>
        <Truck size={24} aria-hidden="true" />
      </div>
      <ol className={styles.timeline}>
        {STEPS.map((step, i) => (
          <li key={step} className={`${styles.step} ${i === currentStep ? styles.stepCurrent : ''} ${i < currentStep ? styles.stepDone : ''}`}>
            <span className={styles.node}>{i < currentStep ? <CheckCircle2 size={16} /> : i + 1}</span>
            <div><strong>{step}</strong><small>{i === currentStep ? 'Current' : i < currentStep ? 'Completed' : 'Pending'}</small></div>
          </li>
        ))}
      </ol>
    </section>

    <section className={styles.section} aria-labelledby="journey-evidence-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Evidence</span>
          <h2 id="journey-evidence-title">ETA UUID · Driver code · Temp log</h2>
          <p>ETA UUID is unique per invoice. Temp log required at pickup AND arrival. 2–4 °C GREEN · 4.1–6.0 °C YELLOW · {'>'} 6.0 °C RED.</p>
        </div>
        <ShieldCheck size={24} aria-hidden="true" />
      </div>
      <div className={styles.evidenceGrid}>
        <div className={styles.evidenceCard}><span>ETA UUID</span><strong className={styles.uuid}>{etaUuid ?? 'Not assigned'}</strong></div>
        <div className={styles.evidenceCard}><span>Driver / delivery code</span><strong>{driverCode ?? 'Not assigned'}</strong></div>
        <div className={styles.evidenceCard}><span>Temp pickup</span><strong>{tempLog?.pickup != null ? `${tempLog.pickup} °C` : '—'}</strong></div>
        <div className={styles.evidenceCard}><span>Temp arrival</span><strong>{tempLog?.arrival != null ? `${tempLog.arrival} °C` : '—'}</strong></div>
      </div>
    </section>

    <section className={styles.section} aria-labelledby="journey-events-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Journey activity records</span>
          <h2 id="journey-events-title">Event log</h2>
          <p>Each event links to the previous via evidenceHash. SLA breach shown when deadline passes.</p>
        </div>
        <Clock size={24} aria-hidden="true" />
      </div>
      {loading ? <p className={styles.empty} role="status">Loading events…</p> : journey?.events.length ? (
        <div className={styles.table}>
          <table className="table">
            <thead>
              <tr><th>Pillar</th><th>Phase</th><th>Actor</th><th>From → To</th><th>Evidence hash</th><th>When</th></tr>
            </thead>
            <tbody>
              {journey.events.map((e) => (
                <tr key={e.id}>
                  <td><span className={`chip ${toneFor(e.pillar)}`}>{e.pillar}</span></td>
                  <td>{e.phase}</td>
                  <td>{e.actorRole}</td>
                  <td>{e.fromStatus ?? '—'} → {e.toStatus ?? '—'}</td>
                  <td className={styles.uuid}>{e.evidenceHash.slice(0, 16)}…</td>
                  <td>{new Date(e.createdAt).toLocaleString('en-EG')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.empty}>No journey events. Enter a correlationId to load the chain.</p>
      )}
    </section>

    <section className={styles.section} aria-labelledby="journey-order-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Order</span>
          <h2 id="journey-order-title">Linked order</h2>
          <p>Order pulls from catalog via OrderItem.productId. No catalog item = NOT IN CATALOG.</p>
        </div>
        <Package size={24} aria-hidden="true" />
      </div>
      {order ? (
        <div className={styles.table}>
          <table className="table">
            <thead><tr><th>Order</th><th>Status</th><th>ETA compliance</th><th>Total</th><th>Items</th></tr></thead>
            <tbody>
              <tr>
                <td>{order.orderNumber ?? order.id.slice(-8).toUpperCase()}</td>
                <td><span className={`chip ${toneFor(order.status)}`}>{order.status}</span></td>
                <td><span className={`chip ${toneFor(order.etaCompliance)}`}>{order.etaCompliance}</span></td>
                <td className={styles.numeric}>{Number(order.total ?? 0).toLocaleString('en-EG')} EGP</td>
                <td>{(order.items ?? []).map((it) => it.product ? `${it.product.name} · ${it.product.sku}` : 'NOT IN CATALOG').join(', ') || '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.empty}>No order linked to this journey.</p>
      )}
    </section>

    <p className={styles.disclaimer}>
      HOTELSVENDORS records procurement workflow evidence. External parties retain their own decision, contracting and settlement obligations.
    </p>
  </div>;
}
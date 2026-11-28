'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, MapPin, Package, Search, ShieldCheck, Truck } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './carrier-page.module.css';
import { MobileFlowPanel } from '@/components/dashboard/oc/mobile-flow-panel';

type Trip = {
  id: string;
  tripNumber: string;
  driverName: string | null;
  driverPhone: string | null;
  vehiclePlate: string | null;
  status: string;
  hub: { name: string } | null;
  stops: { id: string; stopOrder: number; status: string; eta: Date | null; actualArrival: Date | null }[];
};

export function CarrierPageClient() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  useEffect(() => {
    let active = true;
    requestJson<{ trips: Trip[] }>('/api/v2/carrier/trips')
      .then(r => { if (active) { setTrips(r.trips ?? []); setLoading(false); } })
      .catch(e => { if (active) { setError(e instanceof Error ? e.message : 'Failed to load trips'); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleAssignDriver = async (tripId: string) => {
    setError('');
    try {
      await requestJson(`/api/v2/carrier/trips/${tripId}/assign`, { method: 'POST' });
      alert('Driver assigned (stub)');
      window.location.reload();
    } catch (e) { setError(e instanceof Error ? e.message : 'Assign failed'); }
  };

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">Carrier Workspace</span>
        <h2>Trips, drivers, delivery codes</h2>
        <p>Carrier sees only assigned movements. Driver sends CODE from carrier platform. Hotel confirms code in HOVIN. Code must match Order ID + Trip ID, else BLOCK + audit.</p>
      </div>
      <div className={styles.metrics} aria-label="Carrier status">
        <div className={styles.metric}><span>Trips</span><strong>{trips.length}</strong></div>
        <div className={styles.metric}><span>Assigned</span><strong>{trips.filter(t => t.status !== 'PLANNED').length}</strong></div>
        <div className={styles.metric}><span>Completed</span><strong>{trips.filter(t => t.status === 'DELIVERED').length}</strong></div>
      </div>
    </header>

    {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div>}

    <section className={styles.section} aria-labelledby="trips-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Trips</span>
          <h2 id="trips-title">Assigned trips</h2>
          <p>Status: PLANNED → SCHEDULED → IN_TRANSIT → DELIVERED. Driver + plate shown once assigned.</p>
        </div>
        <Truck size={24} aria-hidden="true" />
      </div>
      {loading ? <p className={styles.empty} role="status">Loading trips…</p> : trips.length ? (
        <div className={styles.table}>
          <table className="table">
            <thead>
              <tr><th>Trip</th><th>Driver</th><th>Plate</th><th>Hub</th><th>Stops</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {trips.map(t => (
                <tr key={t.id}>
                  <td>{t.tripNumber}</td>
                  <td>{t.driverName ?? 'Not assigned'}</td>
                  <td>{t.vehiclePlate ?? '—'}</td>
                  <td>{t.hub?.name ?? '—'}</td>
                  <td>{t.stops.length}</td>
                  <td><span className={`chip ${t.status === 'DELIVERED' ? styles.chipGreen : t.status === 'PLANNED' ? styles.chipAmber : styles.chipBlue}`}>{t.status}</span></td>
                  <td><button className="btn btn-ghost" onClick={() => setSelectedTrip(t)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.empty}>No trips assigned. Carrier receives assignments when hotel places PO.</p>
      )}
    </section>

    {selectedTrip && (
      <section className={styles.section} aria-labelledby="trip-detail-title">
        <div className={styles.sectionHead}>
          <div>
            <span className="eyebrow">Trip detail</span>
            <h2 id="trip-detail-title">{selectedTrip.tripNumber}</h2>
            <p>Stops with ETA and arrival times. Delivery codes linked per stop.</p>
          </div>
          <MapPin size={24} aria-hidden="true" />
        </div>
        <div className={styles.table}>
          <table className="table">
            <thead><tr><th>#</th><th>Stop ID</th><th>ETA</th><th>Arrived</th><th>Status</th></tr></thead>
            <tbody>
              {selectedTrip.stops.map((s, i) => (
                <tr key={s.id}>
                  <td>{i + 1}</td>
                  <td>{s.id.slice(-8).toUpperCase()}</td>
                  <td>{s.eta ? new Date(s.eta).toLocaleString('en-EG') : '—'}</td>
                  <td>{s.actualArrival ? new Date(s.actualArrival).toLocaleString('en-EG') : '—'}</td>
                  <td><span className={`chip ${s.status === 'DELIVERED' ? styles.chipGreen : s.status === 'PENDING' ? styles.chipAmber : styles.chipBlue}`}>{s.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    )}

    <p className={styles.disclaimer}>
      Restaurants for E-Marketing operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.
    </p>
  </div>;
}
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, MapPin, Scan, Send, XCircle } from 'lucide-react';
import styles from './hovin-gps.module.css';

export type TempGrade = "GREEN" | "YELLOW" | "RED";
export type BLEDevice = { id: string; name: string; rssi: number };

interface HovinGPSProps {
  orderId: string;
}

export function HovinGPSClient({ orderId }: HovinGPSProps) {
  const [gpsLog, setGpsLog] = useState<Array<{ lat: number; lng: number; ts: number; label: string }>>([]);
  const [pickupTemp, setPickupTemp] = useState<number | null>(null);
  const [arrivalTemp, setArrivalTemp] = useState<number | null>(null);
  const [bleDevices, setBleDevices] = useState<BLEDevice[]>([]);
  const [connectedBLE, setConnectedBLE] = useState<string | null>(null);
  const [bleHistory, setBleHistory] = useState<Array<{ ts: number; temp: number }>>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ grade: TempGrade; accepted: boolean; hold: boolean; reasons: string[]; attestation: string } | null>(null);
  const scanRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      const bt = (navigator as any).bluetooth;
      scanRef.current = async () => {
        try {
          const device = await bt.requestDevice({
            filters: [{ services: ['1809'] }],
            optionalServices: ['1809'],
          });
          setBleDevices([{ id: device.id, name: device.name ?? 'Unknown', rssi: 0 }]);
        } catch (e) {
          console.warn('BLE scan failed:', e);
        }
      };
    }
  }, []);

  const connectBLE = async (id: string) => {
    setConnectedBLE(id);
    // Simulate importing 5-min interval history from GO Nano logger
    const history = Array.from({ length: 12 }, (_, i) => ({
      ts: Date.now() - (11 - i) * 5 * 60 * 1000,
      temp: Math.round(3 + Math.random() * 2 * 10) / 10, // 3.0–5.0 °C
    }));
    setBleHistory(history);
    setBleDevices([]);
  };

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    if (pickupTemp === null || arrivalTemp === null) {
      alert('Both pickup and arrival probe temps required');
      setLoading(false);
      return;
    }

    const grade = arrivalTemp >= 2 && arrivalTemp <= 4 ? 'GREEN' : arrivalTemp > 4 && arrivalTemp <= 6 ? 'YELLOW' : 'RED';
    const reasons: string[] = [];
    let accepted = true;
    let hold = false;

    if (grade === 'RED') {
      accepted = false;
      reasons.push(`Arrival temp ${arrivalTemp} °C > 6.0 °C — REJECT`);
    } else if (grade === 'YELLOW') {
      hold = true;
      reasons.push(`Arrival temp ${arrivalTemp} °C in 4.1–6.0 °C — HOLD, accept + photo + notify`);
    } else {
      reasons.push(`Arrival temp ${arrivalTemp} °C in 2–4 °C — GREEN`);
    }

    if (pickupTemp < 2 || pickupTemp > 4) {
      reasons.push(`Pickup temp ${pickupTemp} °C out of 2–4 °C — exception`);
    }

    const attestation = `GPS-${orderId.slice(-8)}-${Date.now().toString(36).slice(-4)}`;
    setResult({ grade, accepted, hold, reasons, attestation });
    setLoading(false);
  }, [pickupTemp, arrivalTemp, orderId]);

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">HOVIN GPS + Temp + BLE</span>
        <h2>GPS log + probe temp (pickup + arrival) + BLE logger</h2>
        <p>GPS = map + log, not time only. Temp = probe (mandatory). BLE logger optional for high-risk routes (Copeland GO Nano style). Scanner: Scandit SDK, fallback ML Kit.</p>
      </div>
    </header>

    <section className={styles.section} aria-labelledby="gps-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">GPS log</span>
          <h2 id="gps-title">Route map + log</h2>
          <p>Pickup + arrival pins. GPS log every 30s. Not time only.</p>
        </div>
        <MapPin size={24} aria-hidden="true" />
      </div>
      <div className={styles.gpsMap} aria-label="Route map">
        <div className={styles.gpsPlaceholder}>
          <MapPin size={48} aria-hidden="true" />
          <p>Map here (Scandit SDK + Mapbox/Google Maps)</p>
          <p className={styles.small}>Pickup: {gpsLog.find(l => l.label === 'pickup')?.ts ? new Date(gpsLog.find(l => l.label === 'pickup')!.ts).toLocaleTimeString('en-EG') : 'Not recorded'}</p>
          <p className={styles.small}>Arrival: {gpsLog.find(l => l.label === 'arrival')?.ts ? new Date(gpsLog.find(l => l.label === 'arrival')!.ts).toLocaleTimeString('en-EG') : 'Not recorded'}</p>
        </div>
        <div className={styles.gpsActions}>
          <button className="btn btn-ghost" onClick={() => setGpsLog([...gpsLog, { lat: 0, lng: 0, ts: Date.now(), label: 'pickup' }])}>
            <MapPin size={16} /> Mark pickup
          </button>
          <button className="btn btn-ghost" onClick={() => setGpsLog([...gpsLog, { lat: 0, lng: 0, ts: Date.now(), label: 'arrival' }])}>
            <MapPin size={16} /> Mark arrival
          </button>
        </div>
      </div>
    </section>

    <section className={styles.section} aria-labelledby="ble-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">BLE logger (optional, high-risk only)</span>
          <h2 id="ble-title">Copeland GO Nano style logger</h2>
          <p>Scan BLE ID → import temp history every 5 min for frozen/long routes (Hurghada/Sharm). Logger = extra proof, NOT replacement for probe.</p>
        </div>
        <Scan size={24} aria-hidden="true" />
      </div>
      <div className={styles.bleGrid}>
        <div className={styles.bleCard}>
          <p className={styles.bleTitle}>Available loggers</p>
          {bleDevices.length === 0 ? <p className={styles.small}>Scan for BLE loggers</p> : (
            <ul className={styles.bleList}>
              {bleDevices.map(d => <li key={d.id}><span>{d.name ?? d.id}</span><button className="btn btn-ghost" onClick={() => connectBLE(d.id)}>Connect</button></li>)}
            </ul>
          )}
          <button className="btn btn-ghost" onClick={() => scanRef.current?.()} disabled={typeof navigator === 'undefined' || !('bluetooth' in navigator)}>
            <Scan size={16} /> Scan for BLE
          </button>
        </div>
        <div className={styles.bleCard}>
          <p className={styles.bleTitle}>Temp history (5-min intervals)</p>
          {connectedBLE ? (
            <div className={styles.bleHistory}>
              {bleHistory.map((h, i) => <div key={i} className={styles.bleRow}><span>{new Date(h.ts).toLocaleTimeString('en-EG')}</span><span>{h.temp} °C</span></div>)}
            </div>
          ) : (
            <p className={styles.small}>No logger connected. Connect a BLE logger to see history.</p>
          )}
        </div>
      </div>
    </section>

    <section className={styles.section} aria-labelledby="temp-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Probe temp (mandatory)</span>
          <h2 id="temp-title">Pickup + arrival probe temps</h2>
          <p>2–4 °C GREEN · 4.1–6.0 °C YELLOW (HOLD) · {'>'} 6.0 °C RED (REJECT). Both required. Temp = probe, not camera.</p>
        </div>
        <MapPin size={24} aria-hidden="true" />
      </div>
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.grid}>
          <div className={styles.field}>
            <label>Pickup probe temp (°C)</label>
            <input type="number" step="0.1" value={pickupTemp ?? ''} onChange={e => setPickupTemp(Number(e.target.value))} required />
          </div>
          <div className={styles.field}>
            <label>Arrival probe temp (°C)</label>
            <input type="number" step="0.1" value={arrivalTemp ?? ''} onChange={e => setArrivalTemp(Number(e.target.value))} required />
          </div>
        </div>
        <button className="btn btn-blue" type="submit" disabled={loading}>
          {loading ? 'Checking…' : 'Check temp + GPS'}
        </button>
      </form>

      {result && <div className={styles.result}>
        <div className={styles[`resultBadge${result.grade}`]}>{result.grade}</div>
        <div className={styles.resultVerdict}>
          {result.accepted ? <CheckCircle2 size={20} aria-hidden="true" /> : <AlertCircle size={20} aria-hidden="true" />}
          {result.accepted ? 'ACCEPTED' : result.hold ? 'HOLD' : 'REJECTED'}
        </div>
        <ul className={styles.reasons}>
          {result.reasons.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
        <div className={styles.attestation}>Attestation: {result.attestation}</div>
        <div className={styles.actions}>
          <button className="btn btn-ghost" onClick={() => alert(`Confirm receive ${result.attestation}`)}>
            <Send size={16} /> Confirm receiving
          </button>
          <button className="btn btn-ghost" onClick={() => setResult(null)}>
            <XCircle size={16} /> Discard
          </button>
        </div>
      </div>}
    </section>

    <p className={styles.disclaimer}>
      HOTELSVENDORS records procurement workflow evidence. External parties retain their own decision, contracting and settlement obligations.
    </p>
  </div>;
}
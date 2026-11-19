'use client';

import { useCallback, useState } from 'react';
import { AlertCircle, CheckCircle2, Scan, Send, XCircle } from 'lucide-react';
import styles from './hovin-scanner.module.css';

export type TempGrade = "GREEN" | "YELLOW" | "RED";

export interface ScanResult {
  grade: TempGrade;
  accepted: boolean;
  hold: boolean;
  reasons: string[];
  attestation: string;
}

function tempGrade(probeTemp: number): TempGrade {
  if (probeTemp >= 2 && probeTemp <= 4) return "GREEN";
  if (probeTemp > 4 && probeTemp <= 6) return "YELLOW";
  if (probeTemp > 6) return "RED";
  return "RED"; // below 2 °C also out of range
}

interface HovinScannerProps {
  orderId: string;
}

export function HovinScannerClient({ orderId }: HovinScannerProps) {
  const [barcode, setBarcode] = useState("");
  const [weight, setWeight] = useState("");
  const [probeTemp, setProbeTemp] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [damaged, setDamaged] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    const temp = Number(probeTemp);
    const qty = 1; // default quantity

    const grade = tempGrade(temp);
    const reasons: string[] = [];
    let accepted = true;
    let hold = false;

    if (grade === "RED") {
      accepted = false;
      reasons.push(`Temp ${temp} °C > 6.0 °C — REJECT`);
    } else if (grade === "YELLOW") {
      hold = true;
      reasons.push(`Temp ${temp} °C in 4.1–6.0 °C — HOLD, accept + photo + notify`);
    } else {
      reasons.push(`Temp ${temp} °C in 2–4 °C — GREEN`);
    }

    if (damaged) {
      reasons.push("Damaged detected — human decides Reject vs Partial");
    }
    if (!photo && grade !== "GREEN") {
      reasons.push("Photo required for exception — HOLD");
      hold = true;
      accepted = false;
    }

    const attestation = `SCAN-${orderId.slice(-8)}-${Date.now().toString(36).slice(-4)}`;

    setResult({ grade, accepted, hold, reasons, attestation });
    setLoading(false);
  }, [barcode, weight, probeTemp, photo, damaged, orderId]);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setPhoto(file);
  };

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">HOVIN Scanner</span>
        <h2>Receiving scan · Order {orderId}</h2>
        <p>Barcode + weight + probe temp + photo for exceptions. Temp = probe, not camera.</p>
      </div>
    </header>

    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.grid}>
        <div className={styles.field}>
          <label>Barcode</label>
          <input
            type="text"
            required
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="Scan item barcode"
          />
        </div>
        <div className={styles.field}>
          <label>Weight (kg)</label>
          <input
            type="number"
            step="0.1"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="0"
          />
        </div>
        <div className={styles.field}>
          <label>Probe temp (°C)</label>
          <input
            type="number"
            step="0.1"
            value={probeTemp}
            onChange={(e) => setProbeTemp(e.target.value)}
            placeholder="e.g. 3.2"
          />
        </div>
        <div className={styles.field}>
          <label>Photo (required if not GREEN)</label>
          <input type="file" accept="image/*" onChange={handlePhoto} />
        </div>
        <div className={styles.field}>
          <label className={styles.checkboxLabel}>
            <input type="checkbox" checked={damaged} onChange={(e) => setDamaged(e.target.checked)} /> Damaged
          </label>
        </div>
      </div>

      <button className={styles.btnScan} type="submit" disabled={loading}>
        <Scan size={18} aria-hidden="true" />
        {loading ? "Scanning…" : "Scan receiving"}
      </button>
    </form>

    {result && <div className={styles.result}>
      <div className={`${styles.resultBadge} ${result.grade === 'GREEN' ? styles.resultBadgeGREEN : result.grade === 'YELLOW' ? styles.resultBadgeYELLOW : styles.resultBadgeRED}`}>{result.grade}</div>
      <div className={styles.resultVerdict}>
        {result.accepted ? <CheckCircle2 size={20} aria-hidden="true" /> : <AlertCircle size={20} aria-hidden="true" />}
        {result.accepted ? "ACCEPTED" : result.hold ? "HOLD" : "REJECTED"}
      </div>
      <ul className={styles.reasons}>
        {result.reasons.map((r, i) => <li key={i}>{r}</li>)}
      </ul>
      <div className={styles.attestation}>Attestation: {result.attestation}</div>
      <div className={styles.actions}>
        <button className={styles.btnConfirm} onClick={() => alert(`Confirm receive ${result.attestation}`)}>
          <Send size={16} /> Confirm receiving
        </button>
        <button className={styles.btnCancel} onClick={() => setResult(null)}>
          <XCircle size={16} /> Discard
        </button>
      </div>
    </div>}
  </div>;
}
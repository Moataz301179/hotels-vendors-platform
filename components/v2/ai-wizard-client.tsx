'use client';

import { useCallback, useState } from 'react';
import { ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './ai-wizard.module.css';

type WizardStep = 'department' | 'product' | 'debate' | 'decide';
type AgentFindings = { name: string; role: string; evidence: string; percent: number; suggestion: string; blocked: boolean };

const STAGE: WizardStep[] = ['department', 'product', 'debate', 'decide'];

type AIWizrdState = { step: WizardStep; department: string; occupancy: number; stockDays: number; product: string; targetPrice: number | null; findings: AgentFindings[]; options: Option[] };
type Option = { id: string; label: string; price: number; percent: string; rationale: string; action: 'approve' | 'change' | 'skip'; autoApprove?: boolean };

export function AiWizardClient() {
  const [stepIndex, setStepIndex] = useState(0);
  const [state, setState] = useState<AIWizrdState>({
    step: 'department', department: '', occupancy: 0, stockDays: 0, product: '', targetPrice: null, findings: [], options: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const step = STAGE[stepIndex];

  const runDiagnostic = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await requestJson<{ findings: AgentFindings[]; options: Option[] }>('/api/v2/ai/diagnostic', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          department: state.department,
          occupancy: state.occupancy,
          stockDays: state.stockDays,
          product: state.product,
          targetPrice: state.targetPrice,
        }),
      });
      setState({ ...state, findings: res.findings ?? [], options: res.options ?? [], step: 'debate' });
      setStepIndex(2);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Diagnostic failed.');
    } finally {
      setLoading(false);
    }
  }, [state]);

  const handleApprove = useCallback(async (optionId: string) => {
    setLoading(true);
    setError('');
    try {
      await requestJson('/api/v2/po/create', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ optionId, department: state.department }),
      });
      setState({ ...state, step: 'decide' });
      setStepIndex(3);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PO creation failed.');
    } finally {
      setLoading(false);
    }
  }, [state]);

  if (step === 'department') {
    return <div className={styles.surface}>
      <header className={styles.hero}>
        <div>
          <span className="eyebrow">AI Diagnostic · Wizard stage 1 of 4</span>
          <h2>Department, occupancy, stock</h2>
          <p>Agent never decides alone. It reads what you enter, suggests a product target, then you approve.</p>
        </div>
      </header>
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void runDiagnostic(); }}>
        <div className={styles.field}>
          <label>Department</label>
          <select required value={state.department} onChange={(e) => setState({ ...state, department: e.target.value })}>
            <option value="">Choose department</option>
            <option value="F&B">F&B</option><option value="Housekeeping">Housekeeping</option>
            <option value="Guest Supplies">Guest Supplies</option><option value="FF&E">FF&E</option><option value="Services">Services</option>
          </select>
        </div>
        <div className={styles.field}>
          <label>Occupancy %</label>
          <input type="number" min="0" max="100" required value={state.occupancy} onChange={(e) => setState({ ...state, occupancy: Number(e.target.value) || 0 })} />
        </div>
        <div className={styles.field}>
          <label>Stock days left</label>
          <input type="number" min="0" required value={state.stockDays} onChange={(e) => setState({ ...state, stockDays: Number(e.target.value) || 0 })} />
        </div>
        <button className="btn btn-blue" type="submit"><ArrowRight size={16} /> Run diagnostic</button>
      </form>
      <p className={styles.disclaimer}>
        Auto-approve is OFF. You must approve every PO before anything moves.
      </p>
    </div>;
  }

  if (step === 'product') {
    return <div className={styles.surface}>
      <header className={styles.hero}>
        <div>
          <span className="eyebrow">AI Diagnostic · Wizard stage 2 of 4</span>
          <h2>Product / Target price</h2>
          <p>Pick a product from your catalog. Target price = what you're willing to pay on credit terms.</p>
        </div>
      </header>
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void runDiagnostic(); }}>
        <div className={styles.field}>
          <label>Product</label>
          <input type="text" required value={state.product} onChange={(e) => setState({ ...state, product: e.target.value })} placeholder="e.g. Chicken 50kg" />
        </div>
        <div className={styles.field}>
          <label>Target price · EGP</label>
          <input type="number" step="0.01" required value={state.targetPrice ?? ''} onChange={(e) => setState({ ...state, targetPrice: Number(e.target.value) || null })} />
        </div>
        <button className="btn btn-blue" type="submit"><ArrowRight size={16} /> Run diagnostic</button>
      </form>
    </div>;
  }

  if (step === 'debate') {
    return <div className={styles.surface}>
      <header className={styles.hero}>
        <div>
          <span className="eyebrow">AI Diagnostic · Wizard stage 3 of 4</span>
          <h2>Agent debate — evidence and % math</h2>
          <p>Five agents present evidence. Compliance can BLOCK. No agent auto-approves. You see two options to choose from.</p>
        </div>
      </header>
      {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div>}
      <div className={styles.debateGrid}>
        {state.findings.map((f, i) => (
          <div key={i} className={styles.card}>
            <div className={styles.cardHead}>
              <strong>{f.name}</strong><span className={styles.role}>{f.role}</span>
            </div>
            <p className={styles.evidence}>{f.evidence}</p>
            <div className={styles.percent}>{f.percent}%</div>
            <p className={styles.suggestion}>{f.suggestion}</p>
            {f.blocked && <span className={styles.blocked}>BLOCKED by Compliance</span>}
          </div>
        ))}
      </div>
      <div className={styles.options}>
        <span className={styles.eyebrow}>Two options for you</span>
        {state.options.map((o) => (
          <div key={o.id} className={styles.option}>
            <div className={styles.optionHead}>
              <strong>{o.label}</strong><span className={styles.price}>{o.price.toLocaleString('en-EG')} EGP</span>
            </div>
            <p>{o.rationale}</p>
            <div className={styles.percent}>{o.percent}</div>
            <div className={styles.actions}>
              <button className={`btn ${o.action === 'approve' ? 'btn-blue' : 'btn-ghost'}`} onClick={() => void handleApprove(o.id)}>Approve</button>
              <button className="btn btn-ghost" onClick={() => alert('Change opens wizard with adjusted parameter')}>Change</button>
              <button className="btn btn-ghost" onClick={() => setState({ ...state, step: 'decide' })}>Skip</button>
            </div>
          </div>
        ))}
      </div>
      <button className="btn btn-ghost" onClick={() => void runDiagnostic()}><RefreshCw size={16} /> Re-run diagnostic</button>
    </div>;
  }

  if (step === 'decide') {
    return <div className={styles.surface}>
      <header className={styles.hero}>
        <div>
          <span className="eyebrow">AI Diagnostic · Wizard stage 4 of 4</span>
          <h2>Decision recorded</h2>
          <p>PO created for your department. No money moves until you approve payment terms.</p>
        </div>
      </header>
      <div className={styles.statusCard}>
        <CheckCircle2 size={48} aria-hidden="true" />
        <strong>Approved — waiting for your payment decision.</strong>
        <p>Commercial and funding terms are recorded on the transaction and reviewed at the authorized payment stage. No amount is estimated here.</p>
      </div>
    </div>;
  }

  return null;
}
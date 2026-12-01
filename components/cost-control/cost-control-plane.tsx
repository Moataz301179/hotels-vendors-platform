'use client';

import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import styles from './cost-control.module.css';

type DecisionRow = {
  skuId: string;
  action: string;
  recommendedBuyQty: number;
  daysOfCoverBefore: number | null;
  daysOfCoverAfter: number | null;
  estimatedSpendEgp: number;
  reasons: string[];
};

type ConceptPayload = {
  mode: string;
  disclaimer: string;
  evidenceGrade: string;
  auditorVerdict: string;
  artifactHash: string;
  signalBundleHash: string;
  solverSemVer: string;
  weekId: string;
  totalRecommendedSpendEgp: number;
  profile: {
    profileVersion: string;
    storageModel: string;
    portfolioTopology: string;
  };
  constraints: { budget: string; serviceFloor: string; dataComplete: string };
  decisions: DecisionRow[];
};

function actionClass(action: string) {
  switch (action) {
    case 'DEFER':
      return styles.actionDefer;
    case 'HOLD':
      return styles.actionHold;
    case 'DO_NOT_BUY':
      return styles.actionDoNotBuy;
    case 'BUY':
      return styles.actionBuy;
    case 'BUY_LESS':
      return styles.actionBuyLess;
    case 'PROTECT_BUY':
      return styles.actionProtectBuy;
    default:
      return undefined;
  }
}

/**
 * Cost Control Plane — primary SaaS decision workspace (concept preview).
 * Not a dashboard feature chip. OpenCode owns shell/nav redesign integration.
 */
export function CostControlPlane() {
  const [storage, setStorage] = useState<'FULL' | 'NONE'>('FULL');
  const [data, setData] = useState<ConceptPayload | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (model: 'FULL' | 'NONE') => {
    setLoading(true);
    setError('');
    try {
      const payload = await requestJson<ConceptPayload>(
        `/api/v2/cost-control/concept?storage=${model}`,
      );
      setData(payload);
    } catch (cause) {
      setData(null);
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to load Cost Control Plane concept.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(storage);
  }, [load, storage]);

  const fmt = (n: number) =>
    n.toLocaleString('en-EG', { maximumFractionDigits: 0 });

  return (
    <section
      className={styles.panel}
      aria-label="Cost Control Plane decisions"
      data-product="cost-control-plane"
      data-mode="concept-preview"
    >
      <div className={styles.panelHead}>
        <div>
          <span className="eyebrow">Primary product class</span>
          <h2>This week’s one-truth decisions</h2>
          <p className={styles.disclaimer}>
            {data?.disclaimer ??
              'CONCEPT PREVIEW — synthetic beachhead SKUs, not live hotel data. Recommend-only; humans still authorize spend and raise the purchase order.'}
          </p>
        </div>
        <div className={styles.tools}>
          <label className={styles.storage}>
            Profile
            <select
              value={storage}
              onChange={(e) => setStorage(e.target.value as 'FULL' | 'NONE')}
              aria-label="Storage profile"
            >
              <option value="FULL">FULL storage</option>
              <option value="NONE">NONE storage</option>
            </select>
          </label>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void load(storage)}
            disabled={loading}
          >
            <RefreshCw size={14} aria-hidden="true" /> Re-run
          </button>
        </div>
      </div>

      {loading ? <p role="status">Running deterministic solver…</p> : null}
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}

      {data && !loading ? (
        <>
          <div className={styles.meta}>
            <span>
              Week <strong>{data.weekId}</strong>
            </span>
            <span>
              Grade <strong>{data.evidenceGrade}</strong>
            </span>
            <span>
              Auditor <strong>{data.auditorVerdict}</strong>
            </span>
            <span>
              Spend proposed <strong>{fmt(data.totalRecommendedSpendEgp)} EGP</strong>
            </span>
            <span>
              Solver <strong>{data.solverSemVer}</strong>
            </span>
          </div>
          <p className={styles.hash}>
            artifactHash <code>{data.artifactHash.slice(0, 16)}…</code>
            {' · '}
            signal <code>{data.signalBundleHash.slice(0, 12)}…</code>
            {' · '}
            profile <code>{data.profile.profileVersion}</code>
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Action</th>
                  <th>Qty</th>
                  <th>Cover →</th>
                  <th>EGP</th>
                  <th>Why</th>
                </tr>
              </thead>
              <tbody>
                {data.decisions.map((row) => (
                  <tr key={row.skuId}>
                    <td>{row.skuId}</td>
                    <td>
                      <span className={`${styles.action} ${actionClass(row.action) ?? ''}`}>
                        {row.action}
                      </span>
                    </td>
                    <td>{row.recommendedBuyQty}</td>
                    <td>
                      {row.daysOfCoverBefore ?? '—'} → {row.daysOfCoverAfter ?? '—'}d
                    </td>
                    <td>{fmt(row.estimatedSpendEgp)}</td>
                    <td>
                      <small>{row.reasons.join(', ')}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.foot}>
            Same freeze + same profile always reproduces the same hash. Toggle FULL vs NONE to see
            client tailoring without forking the engine. Acceptance here is not expenditure
            approval. This plane collapses Ops / Budget / Finance debates before purchasing
            executes.
          </p>
        </>
      ) : null}
    </section>
  );
}

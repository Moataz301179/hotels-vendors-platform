'use client';

import Link from 'next/link';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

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
  placement?: { primary: string; deep: string; nav: string };
};

type Props = {
  /** Compact card for /dashboard; full for /pre-po */
  variant?: 'compact' | 'full';
};

export function PrePoDecisionPanel({ variant = 'compact' }: Props) {
  const [storage, setStorage] = useState<'FULL' | 'NONE'>('FULL');
  const [data, setData] = useState<ConceptPayload | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (model: 'FULL' | 'NONE') => {
    setLoading(true);
    setError('');
    try {
      const payload = await requestJson<ConceptPayload>(
        `/api/v2/pre-po/concept?storage=${model}`,
      );
      setData(payload);
    } catch (cause) {
      setData(null);
      setError(cause instanceof Error ? cause.message : 'Unable to load Pre-PO concept.');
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
      className={`card pre-po-panel pre-po-panel-${variant}`}
      aria-label="Pre-PO cost control decisions"
      data-mode="concept-preview"
    >
      <div className="pre-po-panel-head">
        <div>
          <span className="eyebrow">Pre-PO Cost Control</span>
          <h2>This week’s one-truth decisions</h2>
          <p className="pre-po-disclaimer">
            {data?.disclaimer ??
              'CONCEPT PREVIEW — synthetic beachhead SKUs, not live hotel data. Recommend-only; humans still authorize and raise the PO.'}
          </p>
        </div>
        <div className="pre-po-panel-tools">
          <label className="pre-po-storage">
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
          {variant === 'compact' ? (
            <Link href="/pre-po" className="ops-band-link">
              Open Pre-PO <ArrowRight size={13} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {loading ? <p role="status">Running deterministic solver…</p> : null}
      {error ? (
        <p role="alert" className="pre-po-error">
          {error}
        </p>
      ) : null}

      {data && !loading ? (
        <>
          <div className="pre-po-meta">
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
          <p className="pre-po-hash">
            artifactHash <code>{data.artifactHash.slice(0, 16)}…</code>
            {' · '}
            signal <code>{data.signalBundleHash.slice(0, 12)}…</code>
            {' · '}
            profile <code>{data.profile.profileVersion}</code>
          </p>
          <div className="pre-po-table-wrap">
            <table className="pre-po-table">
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
                      <span className={`pre-po-action pre-po-action-${row.action.toLowerCase()}`}>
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
          <p className="pre-po-foot">
            Same freeze + same profile always reproduces the same hash. Toggle FULL vs NONE to see
            client tailoring without forking the engine. Acceptance here is not expenditure approval.
          </p>
        </>
      ) : null}
    </section>
  );
}

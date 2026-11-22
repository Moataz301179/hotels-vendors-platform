'use client';

import Link from 'next/link';
import { PrePoDecisionPanel } from '@/components/pre-po/pre-po-decision-panel';

/**
 * Deep surface for Pre-PO one-truth cost control (concept preview).
 * Primary teaser also lives on /dashboard for HOTEL role.
 */
export default function PrePoPage() {
  return (
    <div className="role-dashboard ops-console pre-po-page">
      <header className="role-dashboard-hero">
        <div>
          <span className="eyebrow">Plan and control</span>
          <h1>Pre-PO Cost Control</h1>
          <p>
            Deterministic one-truth recommendations before the purchase order. Client-tailored via
            profile (storage, weights, budget). Recommend-only — Finance and Purchasing still
            authorize money and raise the PO.
          </p>
        </div>
        <Link href="/dashboard" className="btn btn-ghost">
          Back to Today
        </Link>
      </header>
      <PrePoDecisionPanel variant="full" />
      <section className="card pre-po-docs">
        <span className="eyebrow">Architecture</span>
        <h2>Where this comes from</h2>
        <ul>
          <li>
            Seed of record: <code>docs/strategy/pre-po-one-truth-solver-architecture-agreement.md</code>
          </li>
          <li>
            Concept tests: <code>npm run test:solver -- tests/unit/pre-po-one-truth-concept.spec.ts</code>
          </li>
          <li>
            Engine: <code>lib/pre-po/one-truth/</code> (no LLM on the decision path)
          </li>
        </ul>
      </section>
    </div>
  );
}

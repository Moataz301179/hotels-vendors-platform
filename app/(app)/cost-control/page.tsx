'use client';

import { CostControlPlane } from '@/components/cost-control/cost-control-plane';
import styles from '@/components/cost-control/cost-control.module.css';

/**
 * Cost Control Plane — primary HotelsVendors SaaS product class.
 * Standalone workspace. OpenCode owns dashboard/shell redesign; do not embed
 * this as a Today feature. Shell tab/nav wiring belongs to that redesign.
 */
export default function CostControlPage() {
  return (
    <div className={styles.workspace} data-product="cost-control-plane">
      <header className={styles.hero}>
        <div>
          <span className="eyebrow">HotelsVendors · Decision SaaS</span>
          <h1>Cost Control Plane</h1>
          <p>
            Tenant-configurable one-truth recommendations that collapse Operations, Budgeting, and
            Finance debates before purchasing executes. Primary product class — not an ordering
            accessory. Recommend-only until humans authorize spend.
          </p>
        </div>
      </header>
      <CostControlPlane />
      <section className={styles.docs}>
        <span className="eyebrow">Architecture</span>
        <h2>Product class, not a feature chip</h2>
        <ul>
          <li>
            Framing: <code>docs/strategy/pre-po-cost-intelligence-wedge-decision.md</code>
          </li>
          <li>
            Seed of record:{' '}
            <code>docs/strategy/pre-po-one-truth-solver-architecture-agreement.md</code>
          </li>
          <li>
            Concept tests:{' '}
            <code>npm run test:solver -- tests/unit/pre-po-one-truth-concept.spec.ts</code>
          </li>
          <li>
            Engine: <code>lib/pre-po/one-truth/</code> (deterministic; no LLM on the decision path)
          </li>
        </ul>
      </section>
    </div>
  );
}

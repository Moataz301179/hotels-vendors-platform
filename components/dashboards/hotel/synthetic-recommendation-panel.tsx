import "server-only";

import { Fragment } from "react";
import {
  SYNTHETIC_DEMO_STATES,
  SYNTHETIC_RECOMMENDATION_DEMO,
} from "@/lib/demo/synthetic-recommendation-demo";
import { canRenderSyntheticRecommendationDemo } from "@/lib/demo/synthetic-panel-boundary";
import styles from "./synthetic-recommendation-panel.module.css";

/**
 * Static, read-only buyer UI demo. It is mounted only by a caller that has
 * already passed the server-side gate below; it performs no validation,
 * recalculation, approval, order, release, payment, or external request.
 */
export function SyntheticRecommendationPanel() {
  if (!canRenderSyntheticRecommendationDemo()) return null;

  const demo = SYNTHETIC_RECOMMENDATION_DEMO;
  const executionStatus = Object.entries(demo.executionStatus) as Array<[string, string]>;
  const stateControlClass: Record<string, string> = {
    ready: styles.stateControlReady,
    stale: styles.stateControlStale,
    incomplete: styles.stateControlIncomplete,
    empty: styles.stateControlEmpty,
  };

  return (
    <section className={styles.panel} aria-labelledby="synthetic-recommendation-title">
      <header className={styles.header}>
        <div>
          <span className="eyebrow">Development-only UI demo · synthetic evidence</span>
          <h2 id="synthetic-recommendation-title">Synthetic recommendation preview</h2>
          <p>{demo.headline}</p>
        </div>
        <div className={styles.states} aria-label="Demo status">
          <span className={styles.state}>NON-BINDING</span>
          <span className={styles.state}>SYNTHETIC DATA</span>
          <span className={styles.state}>{demo.nextStep}</span>
        </div>
      </header>

      <fieldset className={styles.demo}>
        <legend>Local UI demos · simulated states, not adapter checks</legend>
        {SYNTHETIC_DEMO_STATES.map((state, index) => {
          const control = stateControlClass[state.id];
          return (
            <Fragment key={state.id}>
              <input
                className={`${styles.demoRadio} ${control}`}
                type="radio"
                name="synthetic-recommendation-demo-state"
                id={control}
                defaultChecked={index === 0}
              />
              <label className={styles.demoLabel} htmlFor={control}>
                {state.label}
              </label>
            </Fragment>
          );
        })}

        <div className={styles.demoStates}>
          <div className={`${styles.demoState} ${styles.stateReady}`}>
            <p className={styles.simulatedNote}>
              Simulated ready state. Shows the saved synthetic result only; no recalculation was run.
            </p>

            <dl className={styles.summary} aria-label="Synthetic summary">
              <div><dt>Total</dt><dd>{demo.totalEgp} {demo.currency}</dd></div>
              <div><dt>Line items</dt><dd>{demo.recommendedItems.length}</dd></div>
              <div><dt>Supplier aliases</dt><dd>3</dd></div>
              <div><dt>Budget check</dt><dd>2 within budget</dd></div>
            </dl>

            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <caption className={styles.caption}>
                  Saved allocation over synthetic quotes · no current-price guarantee
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Category</th>
                    <th scope="col">Supplier alias</th>
                    <th scope="col">Period</th>
                    <th scope="col">Qty</th>
                    <th scope="col">Unit</th>
                    <th scope="col">Unit note</th>
                    <th scope="col">Synthetic unit price (EGP)</th>
                    <th scope="col">Synthetic line total (EGP)</th>
                    <th scope="col">Terms</th>
                  </tr>
                </thead>
                <tbody>
                  {demo.recommendedItems.map((item, index) => (
                    <tr key={`${item.supplier}-${item.product}-${item.period}-${index}`}>
                      <td>{item.product}</td>
                      <td>{item.category}</td>
                      <td>{item.supplier}</td>
                      <td>{item.period}</td>
                      <td>{item.quantity}</td>
                      <td>{item.unit}</td>
                      <td>{item.unitNote}</td>
                      <td className={styles.numeric}>{item.unitPriceEgp}</td>
                      <td className={styles.numeric}>{item.lineTotalEgp}</td>
                      <td>{item.paymentTerms}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" colSpan={8}>Synthetic total (EGP)</th>
                    <td className={styles.numeric}>{demo.totalEgp}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className={styles.lowerGrid}>
              <div>
                <h3>Budget use in the saved snapshot</h3>
                <div className={styles.tableScroll}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th scope="col">Category</th>
                        <th scope="col">Budget (EGP)</th>
                        <th scope="col">Recommended (EGP)</th>
                        <th scope="col">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {demo.budgets.map((budget) => (
                        <tr key={budget.category}>
                          <td>{budget.category}</td>
                          <td className={styles.numeric}>{budget.budgetEgp}</td>
                          <td className={styles.numeric}>{budget.recommendedSpendEgp}</td>
                          <td>{budget.withinBudget ? "Within budget" : "Over budget"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3>Saved synthetic constraint evidence</h3>
                <p className={styles.savedBadge}>SAVED SYNTHETIC</p>
                <p className={styles.ruleList}>{demo.rulesCheckedByEngine.join(" · ")}</p>
                <p className={styles.violations}>
                  Violations reported: <strong>{demo.violationsReported}</strong>
                </p>
                <p className={styles.boundaryNote}>
                  This is saved synthetic evidence. It is not live validation, an authority decision, or a
                  current-price guarantee.
                </p>
              </div>
            </div>

            <div className={styles.lowerGrid}>
              <div>
                <h3>Cost basis in the saved synthetic quotes</h3>
                <ul className={styles.notes}>
                  <li>{demo.costBasis.included.replace(" x ", " × ")}</li>
                  <li>{demo.costBasis.tax} {demo.costBasis.unknownRealCosts}</li>
                  <li>{demo.costBasis.delivery}</li>
                  <li>{demo.costBasis.units}</li>
                </ul>
              </div>
              <div>
                <h3>Excluded from this calculation</h3>
                <ul className={styles.notes}>
                  {demo.exclusions.map((exclusion) => <li key={exclusion}>{exclusion}</li>)}
                </ul>
                <p className={styles.boundaryNote}>This is not landed-cost optimization.</p>
              </div>
            </div>

            <div>
              <h3>Saved synthetic explanation</h3>
              <ul className={styles.notes}>
                {demo.explanation.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </div>

            <footer className={styles.footer}>
              <div>
                <strong>Next step: {demo.nextStep}</strong>
                <p>{demo.nextStepText}</p>
              </div>
              <ul className={styles.execution} aria-label="Execution status">
                {executionStatus.map(([label, status]) => (
                  <li key={label}>{label}: {status}</li>
                ))}
              </ul>
            </footer>
          </div>

          <div className={`${styles.demoState} ${styles.stateStale}`}>
            <h3>Recalculation required</h3>
            <p className={styles.simulatedNote}>Simulated stale state. No adapter check was run.</p>
            <p>No current recommendation, allocation, total, or budget result is presented as ready.</p>
          </div>

          <div className={`${styles.demoState} ${styles.stateIncomplete}`}>
            <h3>Incomplete · blocked</h3>
            <p className={styles.simulatedNote}>Simulated blocked state. No adapter check was run.</p>
            <p>No allocation or total is available. Nothing is presented as a ready saved result.</p>
          </div>

          <div className={`${styles.demoState} ${styles.stateEmpty}`}>
            <h3>Empty</h3>
            <p className={styles.simulatedNote}>Simulated empty state. No adapter check was run.</p>
            <p>No saved result is present. There is no allocation or total to show.</p>
          </div>
        </div>
      </fieldset>

      <p className={styles.disclaimer}>
        Static buyer-display shape: <code>{demo.schema}</code>. This panel contains no live checks, transaction
        actions, supplier identities or source links, and it does not execute the solver or adapter.
      </p>
    </section>
  );
}

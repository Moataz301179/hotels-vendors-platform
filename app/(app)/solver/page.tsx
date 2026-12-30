import Link from "next/link";
import { Chip, OpsEmpty, OpsHeader, OpsMetric, OpsSection, OpsTable } from "@/components/ops/primitives";
import { SolverBriefPanel } from "@/components/solver-dashboard/solver-brief-panel";
import styles from "@/components/solver-dashboard/solver-dashboard.module.css";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { requireActorRole } from "@/lib/v2-auth";
import { loadSolverDashboard } from "@/lib/solver-dashboard/load";
import {
  buildDecisionHierarchy,
  buildPropertyViews,
  countDecisions,
  EXECUTION_CONTRACT,
  SOLVER_CAPABILITIES,
} from "@/lib/solver-dashboard/model";

export const dynamic = "force-dynamic";

/**
 * Solver decision-management dashboard.
 *
 * Shows only what the source can back:
 *  - the computed requirement plan per property (lib/requirements/plan.ts);
 *  - the read-only Solver brief APIs;
 *  - an explicit dependency record for every ADR-0002 capability whose
 *    backend does not exist yet (directives, auditor, approvals, versions,
 *    execution, scheduling). No approval or execution control is rendered and
 *    no recommendation, verdict, approval or outcome is fabricated.
 */
export default async function SolverDashboardPage() {
  const actor = await requireActorRole(["HOTEL", "ADMIN"]);
  let canReadPlan = true;
  try {
    await requirePermission(
      { userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole },
      "order:read",
    );
  } catch (error) {
    if (error instanceof PermissionDeniedError) canReadPlan = false;
    else throw error;
  }

  if (!canReadPlan) {
    return (
      <>
        <OpsHeader
          eyebrow="Solver · decision management"
          title="Solver decisions"
          lead="Decision management for hotel purchasing. This view reads recorded tenant data only; it never approves, schedules or executes anything."
        />
        <OpsSection title="Access denied">
          <OpsEmpty
            title="You do not have permission to read the requirement plan"
            hint="The Solver dashboard requires the order:read permission for this organisation. Ask an administrator to grant it, or return to your workspace."
            action={<Link className="btn btn-ghost" href="/dashboard">Back to dashboard</Link>}
          />
        </OpsSection>
      </>
    );
  }

  const data = await loadSolverDashboard(actor);
  const views = buildPropertyViews(data.properties);
  const counts = countDecisions(views);
  const levels = buildDecisionHierarchy({ lineCount: counts.total });
  const scopeLabel =
    data.scope.scope === "tenant"
      ? "Managed hotel tenants (ADMIN)"
      : data.scope.hotelId
        ? "Bound hotel (HOTEL)"
        : "Tenant-wide (HOTEL)";

  return (
    <>
      <OpsHeader
        eyebrow="Solver · decision management"
        title="Solver decisions"
        lead="Decision management for hotel purchasing. The requirement plan and read-only Solver briefs are computed from recorded records; directive approval, independent assurance, finance approval, decision versions and execution are not implemented and are shown as unavailable."
        actions={<Link className="btn btn-ghost" href="/properties">Properties &amp; plans</Link>}
      />

      <div className="ops-metrics" aria-label="Solver decision summary">
        <OpsMetric
          label="Properties in scope"
          value={views.length}
          detail={scopeLabel}
        />
        <OpsMetric
          label="Computed requirement lines"
          value={counts.total}
          detail="Next 7 days, recomputed on read"
        />
        <OpsMetric
          label="Funded lines"
          value={counts.fund}
          detail={`${counts.defer} deferred · ${counts.flag} flagged`}
        />
        <OpsMetric
          label="Plan window"
          value={`${data.from} – ${data.through}`}
          detail="UTC delivery dates"
        />
      </div>

      <p className={styles.freshness} data-testid="solver-freshness">
        Computed {data.generatedAt.slice(0, 16).replace("T", " ")} UTC from recorded Sense inputs. This is a live read of{" "}
        <code>lib/requirements/plan.ts</code> — no decision is stored, versioned or approved by this page.
      </p>

      <OpsSection
        title="Decision hierarchy"
        count={levels.length}
        hint="ADR-0002 levels L0–L3. L0 and L1 are specified but have no persisted directive model; L2 and L3 show the computed requirement plan only, never an approved schedule."
      >
        <div className={styles.levelGrid} data-testid="solver-hierarchy">
          {levels.map((level) => (
            <article
              key={level.code}
              className={`${styles.levelCard} ${level.state === "not_implemented" ? styles.levelCardAbsent : ""}`}
              data-level={level.code}
              data-state={level.state}
            >
              <div className={styles.levelHead}>
                <span className={styles.levelCode}>{level.code}</span>
                <Chip label={level.stateLabel} tone={level.state === "not_implemented" ? "neutral" : "warning"} />
              </div>
              <h3 className={styles.levelTitle}>{level.title}</h3>
              <p className={styles.levelSummary}>{level.summary}</p>
              {level.dependency ? <p className={styles.levelDependency}>Dependency: {level.dependency}</p> : null}
            </article>
          ))}
        </div>
      </OpsSection>

      <OpsSection
        title="Computed requirement lines"
        count={counts.total}
        hint="Real rows from lib/requirements/plan.ts for the next 7 days, grouped by property. They show the recommended order quantity, spend decision, timing and the evidence behind it; supplier selection, supplier cost and binding delivery terms are not computed for a line."
      >
        {views.length === 0 ? (
          <OpsEmpty
            title="No property is linked to this account"
            hint="A property must belong to your organisation before a requirement plan can be computed."
            action={<Link className="btn btn-ghost" href="/properties">Open properties</Link>}
          />
        ) : counts.total === 0 ? (
          <OpsEmpty
            title="No requirement line computed for this window"
            hint="Record occupancy or guests, product norms, opening stock and the period budget on a property's Sense screen; the plan reads them on the next load."
            action={<Link className="btn btn-ghost" href="/properties">Open properties</Link>}
          />
        ) : (
          views.map((view) => (
            <div key={view.propertyId} className={styles.propertyBlock} data-testid="solver-property">
              <div className={styles.propertyHead}>
                <h3 className={styles.propertyName}>{view.property}</h3>
                <p className={styles.propertyMeta}>
                  {view.lines.length} line{view.lines.length === 1 ? "" : "s"} · {view.from} – {view.through} (UTC)
                </p>
              </div>
              {view.lines.length === 0 ? (
                <p className={styles.propertyMeta}>No requirement line computed for this property in this window.</p>
              ) : (
                <OpsTable
                  columns={[
                    { key: "date", label: "Delivery date" },
                    { key: "orderBy", label: "Order by" },
                    { key: "product", label: "Product" },
                    { key: "required", label: "Required", align: "right" },
                    { key: "orderQuantity", label: "Order qty", align: "right" },
                    { key: "spend", label: "Funded spend", align: "right" },
                    { key: "decision", label: "Budget decision" },
                    { key: "impact", label: "Service impact & evidence" },
                  ]}
                  rows={view.lines.map((line) => ({
                    key: line.key,
                    cells: {
                      date: line.date,
                      orderBy: line.orderBy,
                      product: line.product,
                      required: line.requiredQuantity === null ? "Unknown" : `${line.requiredQuantity} ${line.unit}`,
                      orderQuantity: line.orderQuantity === null ? "Unknown" : `${line.orderQuantity} ${line.unit}`,
                      spend: line.spend === null ? "—" : line.spend,
                      decision: <Chip label={line.decisionLabel.toUpperCase()} tone={line.decisionTone} />,
                      impact: (
                        <>
                          <div className={styles.impact}>{line.impact}</div>
                          <details className={styles.evidence}>
                            <summary>Evidence ({line.evidence.length})</summary>
                            <dl className={styles.evidenceGrid}>
                              {line.evidence.map((item) => (
                                <div key={item.label} style={{ display: "contents" }}>
                                  <dt>{item.label}</dt>
                                  <dd>{item.value}</dd>
                                </div>
                              ))}
                            </dl>
                          </details>
                        </>
                      ),
                    },
                  }))}
                />
              )}
            </div>
          ))
        )}
      </OpsSection>

      <OpsSection
        title="Control, assurance and execution"
        count={SOLVER_CAPABILITIES.length}
        hint="What ADR-0002 requires and what exists in source today. Nothing here is simulated: a capability without a backend shows its dependency and renders no control."
      >
        <p className={styles.contract} role="note">
          {EXECUTION_CONTRACT}
        </p>
        <div className={styles.capabilityGrid} data-testid="solver-capabilities">
          {SOLVER_CAPABILITIES.map((capability) => {
            const available = capability.status === "available";
            return (
              <article
                key={capability.id}
                className={`${styles.capabilityCard} ${available ? "" : styles.capabilityAbsent}`}
                data-capability={capability.id}
                data-status={capability.status}
              >
                <div className={styles.capabilityHead}>
                  <h3 className={styles.capabilityTitle}>{capability.title}</h3>
                  <Chip label={available ? "Available" : "Not implemented"} tone={available ? "positive" : "neutral"} />
                </div>
                <p className={styles.capabilitySummary}>{capability.summary}</p>
                <p className={styles.capabilityDependency}>
                  {available ? "Source" : "Missing dependency"}: {capability.dependency}
                </p>
              </article>
            );
          })}
        </div>
      </OpsSection>

      <OpsSection
        title="Read-only Solver briefs"
        hint="The existing read-only endpoints, integrated as they are: decision briefs, supplier performance and departmental budget briefs."
      >
        <SolverBriefPanel />
      </OpsSection>

      <OpsSection
        title="Scope and access"
        hint="Tenant boundaries and permissions applied by this page and the read-only Solver APIs."
      >
        <div className={styles.scopeGrid}>
          <div className={styles.scopeItem}>
            <span className={styles.scopeLabel}>Signed-in platform role</span>
            <span className={styles.scopeValue}>{data.scope.platformRole}</span>
          </div>
          <div className={styles.scopeItem}>
            <span className={styles.scopeLabel}>Read scope</span>
            <span className={styles.scopeValue}>{scopeLabel}</span>
          </div>
          <div className={styles.scopeItem}>
            <span className={styles.scopeLabel}>Tenant boundary</span>
            <span className={styles.scopeValue}>From the authenticated session only</span>
          </div>
        </div>
        <p className={styles.scopeLabel} style={{ marginTop: 12 }}>
          Access requires the HOTEL or ADMIN platform role (<code>requireActorRole</code>) and the{" "}
          <code>order:read</code> permission. The solver brief APIs apply the same role gate; HOTEL actors are scoped to
          their tenant (and bound hotel where present) and ADMIN reaches only managed hotel tenants.
        </p>
      </OpsSection>
    </>
  );
}

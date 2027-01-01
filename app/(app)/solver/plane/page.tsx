import Link from "next/link";
import { Chip, OpsEmpty, OpsHeader, OpsSection } from "@/components/ops/primitives";
import { requireActorRole } from "@/lib/v2-auth";
import { resolveSolverBriefScope } from "@/lib/procurement/solver/scope";
import { getPlaneForScope } from "@/lib/planning/service";
import styles from "./plane.module.css";

export const dynamic = "force-dynamic";

const money = (value: unknown, currency = "EGP") => {
  const n = Number(value);
  return `${currency} ${Number.isFinite(n) ? n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0.00"}`;
};
const day = (value: Date | string | null | undefined) =>
  value ? new Date(value).toISOString().slice(0, 10) : "—";

/**
 * Procurement decision plane (ADR-0002) — persisted L0 command → L1 category
 * allocations → L2 weekly schedules → L3 execution lines, with the latest
 * auditor verdicts and approvals recorded against each artefact. Read-only:
 * writes happen through the permission-gated /api/v1/planning/* routes.
 */
export default async function SolverPlanePage() {
  const actor = await requireActorRole(["HOTEL", "ADMIN"]);
  const scope = resolveSolverBriefScope(actor);

  if (!scope.ok) {
    return (
      <>
        <OpsHeader
          eyebrow="Solver · decision plane"
          title="Decision plane"
          lead="Persisted procurement directives, allocations, schedules and execution lines."
        />
        <OpsSection title="Property binding required">
          <OpsEmpty
            title="A property binding is required to read the decision plane"
            hint="Your hotel role is not bound to a property. Only an authorised multi-property role (OWNER or REGIONAL_GM) may read tenant-wide plan data."
            action={<Link className="btn btn-ghost" href="/solver">Back to Solver</Link>}
          />
        </OpsSection>
      </>
    );
  }

  const { directives, verdicts, executions } = await getPlaneForScope({
    tenantId: scope.tenantId,
    hotelId: scope.hotelId,
  });
  const latestVerdict = (type: string, id: string) =>
    verdicts.find((v) => v.artefactType === type && v.artefactId === id) ?? null;

  return (
    <>
      <OpsHeader
        eyebrow="Solver · decision plane"
        title="Decision plane"
        lead="Persisted procurement directives (L0) → category allocations (L1) → weekly schedules (L2) → execution lines (L3). Every artefact is hashed, tenant-scoped and shown with its latest independent verdict and approvals."
        actions={<Link className="btn btn-ghost" href="/solver">Back to Solver</Link>}
      />

      {directives.length === 0 ? (
        <OpsSection title="No directives recorded">
          <OpsEmpty
            title="No procurement directive exists for this scope yet"
            hint="Directives are proposed through POST /api/v1/planning/directives by an actor holding planning:propose (solver agent or platform admin), then verified (planning:verify) and approved by hotel supervision and finance before any schedule can be executed."
            action={<Link className="btn btn-ghost" href="/solver">Back to Solver</Link>}
          />
        </OpsSection>
      ) : (
        <OpsSection title="Decision hierarchy" count={directives.length} hint="Most recent period first.">
          <div className={styles.wrap}>
            {directives.map((directive) => {
              const verdict = latestVerdict("DIRECTIVE", directive.id);
              const approvals = directive.approvals;
              const totalScheduled = directive.schedules.reduce(
                (sum, s) => sum + s.lines.reduce((lineSum, line) => lineSum + Number(line.quantity) * Number(line.unitPrice), 0),
                0,
              );
              return (
                <article key={directive.id} className={styles.directive}>
                  <header className={styles.directiveHead}>
                    <div>
                      <span className={styles.level}>L0 · DIRECTIVE · v{directive.version}</span>
                      <h3 className={styles.title}>
                        {day(directive.periodStart)} → {day(directive.periodEnd)}
                        {directive.propertyId ? ` · ${directive.propertyId}` : " · group / tenant scope"}
                      </h3>
                      <p className={styles.meta}>
                        Envelope {money(directive.budgetEnvelope, directive.currency)} · scheduled value {money(totalScheduled, directive.currency)}
                      </p>
                      <p className={styles.hash}>hash {directive.hash.slice(0, 16)}…</p>
                    </div>
                    <div>
                      <Chip label={directive.status} />
                      {verdict ? <Chip label={`verdict ${verdict.verdict}`} /> : <Chip label="no verdict" />}
                    </div>
                  </header>

                  <div className={styles.block}>
                    <h4 className={styles.blockTitle}>L1 · Category allocations</h4>
                    <ul className={styles.rows}>
                      <li className={`${styles.row} ${styles.rowHead}`}>
                        <span>Category</span><span>Budget</span><span>Tolerance</span><span>Hash</span>
                      </li>
                      {directive.allocations.map((allocation) => (
                        <li key={allocation.id} className={styles.row}>
                          <span>{allocation.category}</span>
                          <span>{money(allocation.budget, directive.currency)}</span>
                          <span>{allocation.tolerancePct == null ? "—" : `${Number(allocation.tolerancePct)}%`}</span>
                          <span className={styles.hash}>{allocation.hash.slice(0, 10)}…</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className={styles.block}>
                    <h4 className={styles.blockTitle}>L2 · Weekly schedules &amp; L3 · execution lines</h4>
                    {directive.schedules.length === 0 ? (
                      <p className={styles.meta}>No weekly schedule yet. A schedule is derived from an allocation and may never exceed its budget.</p>
                    ) : (
                      directive.schedules.map((schedule) => {
                        const scheduleVerdict = latestVerdict("SCHEDULE", schedule.id);
                        const executed = executions.find((e) => e.scheduleId === schedule.id) ?? null;
                        return (
                          <div key={schedule.id} className={styles.block}>
                            <p className={styles.meta}>
                              <strong>{schedule.category}</strong> · week {day(schedule.weekStart)} → {day(schedule.weekEnd)} · v{schedule.version} ·{" "}
                              <Chip label={schedule.status} />{" "}
                              {scheduleVerdict ? <Chip label={`verdict ${scheduleVerdict.verdict}`} /> : <Chip label="no verdict" />}{" "}
                              {executed ? <Chip label={`execution ${executed.status}`} /> : null}
                            </p>
                            <ul className={styles.rows}>
                              <li className={`${styles.row} ${styles.rowHead}`}>
                                <span>Line</span><span>Qty × unit</span><span>Delivery</span><span>Status</span>
                              </li>
                              {schedule.lines.map((line) => (
                                <li key={line.id} className={`${styles.row} ${styles.lineRow}`}>
                                  <span>{line.description ?? line.productId ?? "Line"}</span>
                                  <span>{Number(line.quantity)} × {money(line.unitPrice, line.currency)}</span>
                                  <span>{day(line.deliveryDate)}</span>
                                  <span>{line.status}{line.immutableAt ? " · locked" : ""}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className={styles.block}>
                    <h4 className={styles.blockTitle}>Approvals</h4>
                    {approvals.length === 0 ? (
                      <p className={styles.meta}>No approval recorded. Hotel supervision and finance approval are separate authorities; finance requires a VERIFIED verdict first.</p>
                    ) : (
                      <ul className={styles.rows}>
                        {approvals.map((approval) => (
                          <li key={approval.id} className={styles.row}>
                            <span>{approval.authority.replaceAll("_", " ").toLowerCase()}</span>
                            <span>{approval.decision.toLowerCase()}</span>
                            <span>{day(approval.createdAt)}</span>
                            <span className={styles.hash}>{approval.artefactHash.slice(0, 10)}…</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </OpsSection>
      )}
    </>
  );
}

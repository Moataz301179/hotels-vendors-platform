/**
 * Procurement + Budgetary — Dimension Jobs (M5.5).
 *
 * Jobs J1–J6 (§1.2): `math` (daily), `verification` (hourly), `watch` (every 4h),
 * `handlePQCommerceAssignment` (per-event). All are idempotent, tenant-scoped (G1).
 * Squads (4-squad): growth, operations, intelligence, execution (per `lib/queue.ts` pattern).
 */
export const DIMENSION_JOBS = [
  { id: "math", cadence: "daily+on-change", squad: "growth", spec: "recompute heat (§5.3); refresh time-spent series (§5.4). Pure-function math, idempotent, host-task safe" },
  { id: "verification", cadence: "hourly", squad: "verify", spec: "re-fetch sourceUrl, check confidence ≥ threshold, flag stale (§5.3)" },
  { id: "watch", cadence: "every4h", squad: "watch", spec: "poll suppliers in `sources`, `isStale` triggers. BullMQ dedupe via `jobId`" },
  { id: "handlePQCommerceAssignment", cadence: "per-event", squad: "host-task", spec: "pure function, assign PQ PO to AgentBudget/DimensionStore bucket per ControlToggle. Idempotent via `idempotencyKey`" },
];

/** M5-G3: jobs.ts lists all 6 jobs with schedules + targets (J1–J6). */
export function jobs(): Array<{ id: string; cadence: string; squad: string; spec: string; target: string }> {
  return [
    { id: "J1", cadence: "every 15 min", squad: "compute", spec: "LatestPriceWinnerHeat", target: "compute-price-winner-heat (§1.2 J1)" },
    { id: "J2", cadence: "hourly", squad: "watch", spec: "TimeSpentRecord", target: "compute-time-spent (§1.2 J2)" },
    { id: "J3", cadence: "every 5 min", squad: "grow", spec: "DimensionRecord", target: "ingest-dimension (§1.2 J3)" },
    { id: "J4", cadence: "daily", squad: "grow", spec: "status = EXPIRED on rows past validUntil; prune rows older than retentionDays (180d)", target: "expire-dimension-records (§1.2 J4)" },
    { id: "J5", cadence: "every 6 h", squad: "grow", spec: "Refresh LatestPriceWinnerHeat.heatScore + status = STALE when data > 7 d old", target: "sync-dimension-heats (§1.2 J5)" },
    { id: "J6", cadence: "daily", squad: "grow", spec: "Emit metrics: rows/day, storage MB, write amplification — feeds §4 G1–G3", target: "dimension-metrics-report (§1.2 J6)" },
  ];
}

/** M5-G3: job definitions test (§1.2). */
export function allJobs(): typeof DIMENSION_JOBS {
  return DIMENSION_JOBS;
}

/** M5-G3: jobs list test (§1.2). */
export function jobIds(): string[] {
  return allJobs().map((j) => j.id);
}

/** M5-G3: job list (§1.2). */
export function jobsByTarget(): Array<{ id: string; cadence: string; squad: string; target: string }> {
  return jobs();
}

export { allJobs as jobsAll, jobs as jobsWithTargets };

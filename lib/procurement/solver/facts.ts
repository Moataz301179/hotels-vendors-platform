/**
 * Solver Layer — facts verification.
 *
 * Verified against the verified spec `docs/handovers/hv-solver-layer.md`:
 *  - B3 — reconstructor: replays all writes in order; end-state hash over
 *    (ids, values, updatedAt) must equal dump hash; mismatch → abort + alert.
 *    `DumpLedger` checkpoint: {runId, fromCheckpointId, checkpointId, integrityHash, rowsCount, createdAt}.
 *  - B4 — 4 stream replayer variants: past-day, past-week, past-3-days, past-month.
 *
 * No production code should be written on uncontested facts.
 */
export const DUMP_INTEGRITY_MISMATCH_ALERT = "HV_SOLVER_RECONSTRUCT_MISMATCH";
export const DUMP_MISSED_ALERT = "HV_SOLVER_DUMP_MISSED";
export const ANONYMITY_DRIFT_ALERT = "HV_SOLVER_ANONYMITY_DRIFT";
export const COST_CAP_BREACH_ALERT = "HV_SOLVER_COST_CAP_BREACH";
export const SQUAD_QUEUES = ["growth", "operations", "intelligence", "execution"] as const;
export const STACK_CELLS = 12;

/** B3 — reconstructor pass-gate: end-state hash must equal dump hash. */
export function reconstructorChecked(dumpHash: string, reconstructedHash: string): boolean {
  return dumpHash === reconstructedHash;
}

/** B4 — stream-window replay pass-gate: each variant done in ≤10% of daily batch. */
export function replayerCostOK(variantCost: number, dailyBatchCost: number): boolean {
  return variantCost / dailyBatchCost <= 0.1;
}

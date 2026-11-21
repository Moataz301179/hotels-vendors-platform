/**
 * Procurement + Budgetary Module — M5.6 dimension-store cost-reduction goals.
 *
 * - Incremental recompute: `math` only recomputes rows where `updatedAt` within last 24h
 *   (target: 95% no-op jobs).
 * - Verification uses cached `sourceUrl` for 24h; extends only if `isStale` after 72h.
 * - Parallel fetch cap: 4 concurrent source requests.
 * - Hot cache TTL: 60s.
 * - Target: dimension-store cost flat within +10%/mo while keeping verification daily (§4.3).
 */
export const DIMENSION_STORE_COST_GOALS = {
  incrementalRecomputeWindowHours: 24,
  verificationCacheHours: 24,
  verificationStaleAfterDays: 3,
  verificationParallelFetchCap: 4,
  hotCacheTtlSeconds: 60,
  targetCostFlatWithinPctPerMonth: 10,
  noOpTargetPct: 95,
};

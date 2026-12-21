/**
 * Cold-chain temperature control.
 *
 * Recorded operating rule (HARNESS_PROMPT_AUTONOMOUS_SYSTEM_v2.md, HV system
 * auditor "Wrong temp thresholds"):
 *   2.0 – 4.0 °C  → GREEN  (accepted)
 *   4.1 – 6.0 °C  → YELLOW (HOLD: requires a recorded human decision)
 *   > 6.0 °C      → RED    (reject)
 *   6.0 exactly   → YELLOW
 *   6.1           → RED
 *
 * The band is fixed by the control, not by a free-text product range. A product
 * range may narrow the accepted band further, but it may never widen it past
 * the RED cutoff.
 */

export const COLD_CHAIN_MIN_C = 2;
export const COLD_CHAIN_MAX_C = 4;
export const COLD_CHAIN_HOLD_MAX_C = 6;

export type TemperatureVerdict = "GREEN" | "HOLD" | "REJECT";

export function classifyColdChainTemperature(celsius: number): TemperatureVerdict {
  if (!Number.isFinite(celsius)) return "REJECT";
  if (celsius < COLD_CHAIN_MIN_C || celsius > COLD_CHAIN_HOLD_MAX_C) return "REJECT";
  if (celsius > COLD_CHAIN_MAX_C) return "HOLD";
  return "GREEN";
}

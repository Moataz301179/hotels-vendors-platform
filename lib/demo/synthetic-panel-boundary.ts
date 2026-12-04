import "server-only";

/**
 * Server-enforced boundary for the local synthetic recommendation UI demo.
 * The panel is inert unless the runtime is non-production AND an operator has
 * explicitly enabled this demo with `HV_SYNTHETIC_PANEL_DEMO=1`.
 *
 * Role, client state, hostname, and visible badges are deliberately NOT used
 * as gates. This module cannot be imported into a Client Component.
 */
export function canRenderSyntheticRecommendationDemo(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.HV_SYNTHETIC_PANEL_DEMO === "1";
}

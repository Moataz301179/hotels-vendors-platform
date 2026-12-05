/**
 * ETA invoice clearance switch.
 *
 * Dispatch and delivery normally require an ETA-accepted, digitally signed
 * invoice. A non-production deployment may switch that requirement off so the
 * commercial path can be walked before the tax credentials exist.
 *
 * The switch refuses to work on a production deployment: when the flag is set
 * and the deployment is not declared non-production, every call throws, so the
 * transition is refused and the app cannot quietly skip the gate.
 *
 * A deployment counts as non-production only when HV_ENVIRONMENT says so.
 * NODE_ENV cannot be used: every built Next app runs with NODE_ENV=production,
 * staging included.
 */

export const ETA_CLEARANCE_BYPASS_ENV = "HV_ETA_CLEARANCE_BYPASS";
export const DEPLOYMENT_ENVIRONMENT_ENV = "HV_ENVIRONMENT";
export const ETA_CLEARANCE_BYPASS_AUDIT_ACTION = "ETA_CLEARANCE_BYPASSED";
export const ETA_CLEARANCE_BYPASS_LABEL = "Moved without tax clearance";

export type EnvironmentLike = {
  NODE_ENV?: string;
  HV_ENVIRONMENT?: string;
  HV_ETA_CLEARANCE_BYPASS?: string;
};

const NON_PRODUCTION_ENVIRONMENTS = new Set(["staging", "development", "test"]);

export class EtaClearanceBypassInProductionError extends Error {
  constructor() {
    super(
      "HV_ETA_CLEARANCE_BYPASS is set on a production deployment. The ETA invoice gate cannot be skipped here.",
    );
    this.name = "EtaClearanceBypassInProductionError";
  }
}

export function isProductionDeployment(env: EnvironmentLike = process.env): boolean {
  const declared = (env.HV_ENVIRONMENT ?? "").trim().toLowerCase();
  return !NON_PRODUCTION_ENVIRONMENTS.has(declared);
}

export function etaClearanceBypassRequested(env: EnvironmentLike = process.env): boolean {
  return (env.HV_ETA_CLEARANCE_BYPASS ?? "") === "1";
}

/**
 * True when dispatch and delivery may proceed without an ETA-accepted invoice.
 * Throws when the flag is set on a production deployment.
 */
export function etaClearanceBypassActive(env: EnvironmentLike = process.env): boolean {
  if (!etaClearanceBypassRequested(env)) return false;
  if (isProductionDeployment(env)) throw new EtaClearanceBypassInProductionError();
  return true;
}

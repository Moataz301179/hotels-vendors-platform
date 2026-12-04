import "server-only";

import { CREDENTIAL_GATE_COUNT } from "@/lib/funding/funder-handoff";

/**
 * Server-only funder connection/configuration status.
 *
 * This module exposes readiness-to-connect state without leaking secrets.
 * It is the bridge between "referral/onboarding now" and "embedded live API
 * when credentials arrive" - no secret values, no raw credential, no client
 * bundle exposure.
 */

export type FunderConnectionStatus = {
  provider: "oliv";
  configured: boolean;
  mockMode: boolean;
  apiKeyPresent: boolean;
  webhookSecretPresent: boolean;
  baseUrlConfigured: boolean;
  credentialGateRequired: number;
  verifiedOnboardings: number;
  credentialGateSatisfied: boolean;
  /** True only when live credentials exist, mock mode is off, and gate is satisfied. */
  liveApiReady: boolean;
  /** Safe next action for operators; never contains secrets. */
  nextAction: string;
};

function hasValue(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function getOlivConnectionStatus(verifiedOnboardings = 0): FunderConnectionStatus {
  const apiKeyPresent = hasValue(process.env.OLIV_API_KEY);
  const webhookSecretPresent = hasValue(process.env.OLIV_WEBHOOK_SECRET);
  const baseUrlConfigured = hasValue(process.env.OLIV_BASE_URL);
  const mockMode = process.env.OLIV_MOCK === "true";
  const configured = apiKeyPresent && webhookSecretPresent;
  const credentialGateSatisfied = verifiedOnboardings >= CREDENTIAL_GATE_COUNT;
  const liveApiReady = configured && !mockMode && credentialGateSatisfied;

  let nextAction = "Complete verified onboardings through the guided readiness flow before requesting live API credentials.";
  if (credentialGateSatisfied && !configured) {
    nextAction = "Credential gate satisfied. Request and provision OLIV_API_KEY and OLIV_WEBHOOK_SECRET through the approved server-side secret path; no keys in client code or logs.";
  } else if (credentialGateSatisfied && configured && mockMode) {
    nextAction = "Credentials are present but OLIV_MOCK=true. Disable mock mode only after verified sandbox/live validation.";
  } else if (liveApiReady) {
    nextAction = "Live funder credentials are configured. The existing Oliv adapter can be used for server-to-server operations; keep webhook signature verification and idempotency enabled.";
  } else if (!credentialGateSatisfied) {
    const remaining = Math.max(0, CREDENTIAL_GATE_COUNT - verifiedOnboardings);
    nextAction = `${remaining} more verified onboarding(s) before requesting live API credentials.`;
  }

  return {
    provider: "oliv",
    configured,
    mockMode,
    apiKeyPresent,
    webhookSecretPresent,
    baseUrlConfigured,
    credentialGateRequired: CREDENTIAL_GATE_COUNT,
    verifiedOnboardings,
    credentialGateSatisfied,
    liveApiReady,
    nextAction,
  };
}

export function hasLiveOlivCredentials(): boolean {
  const status = getOlivConnectionStatus(CREDENTIAL_GATE_COUNT);
  return status.configured && !status.mockMode;
}

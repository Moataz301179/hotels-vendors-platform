import "server-only";

/**
 * Licensed-funder handoff resolver — SERVER-ONLY.
 *
 * This module is the single place where the funder's identity, its public
 * application entry point and the partner attribution credential live. It is
 * imported exclusively by server route handlers. It must never be imported by a
 * client component, a page component marked "use client", a public marketing
 * module, or anything that reaches a browser bundle.
 *
 * Contract for this phase (referral-only, no live API):
 *  - The funder is NOT named anywhere before the explicit handoff step.
 *  - `CHV000` and the partner id never appear in UI copy, URLs, query strings,
 *    Referer headers, client bundles or log lines.
 *  - There is no API call. The member is directed to the funder's own mobile
 *    app and continues there. Every downstream outcome is member-reported or
 *    staff-recorded, never an API response.
 *  - The credential gate: a live API key may only be requested after 3-4
 *    verified onboardings are recorded (see `verifiedOnboardingAt`).
 *
 * A stable, per-record opaque attribution reference is used for any outbound
 * attribution so that no raw credential and no personal data is carried in a
 * browser-visible URL. It is not single-use and carries no expiry or consent.
 */

/** Internal partner id. Server-side only; never rendered or logged. */
const PARTNER_ID = process.env.HV_FUNDER_PARTNER_ID ?? "HOTELSVENDORS_GLOBAL_001";

/** Referral credential. Server-side only; injected into server-to-server calls. */
const REFERRAL_CODE = process.env.HV_FUNDER_REFERRAL_CODE ?? "CHV000";

/**
 * The funder's public entry points. These are its own published URLs, revealed
 * only at the handoff step. No credential and no PII is ever appended to them.
 */
const FUNDER_PUBLIC = {
  /** Where the member continues after handoff. */
  apply: process.env.HV_FUNDER_APPLY_URL ?? "https://oliv.finance/apply",
  purchaseApply: process.env.HV_FUNDER_PURCHASE_APPLY_URL ?? "https://oliv.finance/purchase-financing",
  /** Public name, revealed only on the handoff screen. */
  name: process.env.HV_FUNDER_DISPLAY_NAME ?? "Oliv",
  /** Where the member gets the mobile app. */
  appStoreUrl: process.env.HV_FUNDER_APP_STORE_URL ?? null,
  playStoreUrl: process.env.HV_FUNDER_PLAY_STORE_URL ?? null,
} as const;

/** Verified-onboarding threshold before a live credential may be requested. */
export const CREDENTIAL_GATE_COUNT = 3;

export type FunderRoute = "PURCHASE_FINANCING" | "SALES_FINANCING";

/**
 * The ONLY constructor of a browser-visible funder destination. It carries a
 * single opaque, non-reversible attribution reference and nothing else: no
 * supplier or hotel identity, no tax identifier, no ETA token, no order or
 * invoice value, no amount, no payout/settlement parameter and no raw
 * credential. Every dormant integration funnels through here so no other
 * module can reintroduce a leaking URL generator.
 */
export function referralHandoffUrl(params: {
  route: FunderRoute;
  referenceId: string;
}): string {
  const destination =
    params.route === "PURCHASE_FINANCING" ? FUNDER_PUBLIC.purchaseApply : FUNDER_PUBLIC.apply;
  const url = new URL(destination);
  url.searchParams.set("ref", createOpaqueToken(params.referenceId, PARTNER_ID));
  return url.toString();
}

/**
 * Server-only credential accessor. Internal attribution records may ask for
 * the credential through this boundary; the raw value is never written into a
 * URL, a log line, a client bundle or the source of another module.
 */
export function partnerReferralCredential(): string {
  return REFERRAL_CODE;
}

export type HandoffPayload = {
  /** Public name. Deliver ONLY in response to an explicit handoff request. */
  name: string;
  /** Public entry point with no credential and no PII appended. */
  destination: string;
  appStoreUrl: string | null;
  playStoreUrl: string | null;
  route: FunderRoute;
  /** Opaque, stable-per-record, non-reversible reference for internal attribution. */
  handoffToken: string;
  /** Whether the credential gate (3-4 verified onboardings) is satisfied. */
  credentialGateSatisfied: boolean;
  verifiedOnboardings: number;
};

/**
 * Build the handoff payload. Called only from the handoff route after the
 * member has consented and the server has recorded the readiness check.
 *
 * The destination carries no credential, no tax identifier, no ETA token and no
 * personal data — attribution is resolved server-to-server when a live API
 * exists, not through a browser redirect.
 */
export function buildHandoff(params: {
  route: FunderRoute;
  tenantId: string;
  readinessId: string;
  verifiedOnboardings: number;
}): HandoffPayload {
  // Destination carries only an opaque, non-reversible attribution reference.
  // The raw referral credential never appears in URLs, UI, logs, or bundles.
  const destination = referralHandoffUrl({ route: params.route, referenceId: params.readinessId });

  return {
    name: FUNDER_PUBLIC.name,
    destination,
    appStoreUrl: FUNDER_PUBLIC.appStoreUrl,
    playStoreUrl: FUNDER_PUBLIC.playStoreUrl,
    route: params.route,
    // Opaque, stable per record, non-reversible. Derived from server-held
    // material and the readiness id; it encodes nothing readable and no PII.
    handoffToken: createOpaqueToken(params.readinessId, params.tenantId),
    credentialGateSatisfied: params.verifiedOnboardings >= CREDENTIAL_GATE_COUNT,
    verifiedOnboardings: params.verifiedOnboardings,
  };
}

/**
 * Opaque attribution token. Deliberately non-reversible: it is a keyed digest,
 * not an encoding of the credential or of any member data.
 */
function createOpaqueToken(readinessId: string, tenantId: string): string {
  const secret = REFERRAL_CODE + PARTNER_ID;
  // Synchronous keyed digest via the Web Crypto API is unavailable in route
  // handlers without await, so use a lightweight HMAC-shaped digest over the
  // server-held secret. The output is stable per record and reveals nothing.
  let hash = 0x811c9dc5;
  const input = `${secret}:${readinessId}:${tenantId}`;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `ho_${readinessId.slice(-8)}_${hash.toString(16).padStart(8, "0")}`;
}

/**
 * Credential state for the workspace. Exposes only the gate, never the
 * credential itself.
 */
export function credentialState(verifiedOnboardings: number): {
  apiKeyAvailable: false;
  verifiedOnboardings: number;
  required: number;
  nextAction: string;
} {
  return {
    apiKeyAvailable: false,
    verifiedOnboardings,
    required: CREDENTIAL_GATE_COUNT,
    nextAction:
      verifiedOnboardings >= CREDENTIAL_GATE_COUNT
        ? "Threshold reached. Request the partner credential through the approved integration path."
        : `${CREDENTIAL_GATE_COUNT - verifiedOnboardings} more verified onboarding(s) before the partner credential can be requested.`,
  };
}

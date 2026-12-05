/**
 * Release path gate.
 *
 * The outbound release call and the funder callback stay switched off until
 * Oliv's own documentation confirms the instruction lookup path, the signature
 * header name, and the event id and timestamp field names. See
 * docs/evidence/payment-release-protections.md.
 *
 * Off by default everywhere. The test environment switches it on so the
 * machinery can be exercised; production switches it on only after those names
 * are confirmed against Oliv's docs.
 */
export function releasePathEnabled(): boolean {
  const raw = process.env.HV_RELEASE_PATH_ENABLED;
  if (raw === "true") return true;
  if (raw === "false") return false;
  return process.env.NODE_ENV === "test" || process.env.VITEST === "true";
}

export const RELEASE_PATH_DISABLED_BODY = {
  error: "RELEASE_PATH_DISABLED",
  detail:
    "The payment release path is switched off. Oliv's instruction lookup path, signature header, event id and timestamp field are unconfirmed, so no release is sent and no callback is verified. Set HV_RELEASE_PATH_ENABLED=true only once those are confirmed against Oliv's own documentation.",
} as const;

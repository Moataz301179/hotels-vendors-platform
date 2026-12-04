import "server-only";

import { FunderRegistry, type FunderAdapter } from "@/lib/funders/gateway";
import { getOlivConnectionStatus } from "@/lib/funding/funder-connection";

type OlivReviewInput = { signalId: string; grantId: string; snapshotId: string; idempotencyKey: string };

/**
 * Minimal live-ready adapter shell. It becomes operational only when server-side
 * Oliv credentials are provisioned. No secrets are stored here; the existing
 * Oliv adapter reads env vars server-side.
 */
class OlivLiveAdapter implements FunderAdapter {
  readonly id = "oliv";
  readonly clientId = process.env.OLIV_CLIENT_ID || "oliv";
  readonly available: boolean;

  constructor(available: boolean) {
    this.available = available;
  }

  async sendReview(_input: OlivReviewInput): Promise<{ externalReference: string }> {
    if (!this.available) throw new Error("FUNDER_UNAVAILABLE");
    // Live request path is handled by lib/payments/oliv once credentials exist.
    // This registry adapter is the provisioned connection marker; do not fake a reference.
    throw new Error("FUNDER_LIVE_REQUEST_NOT_WIRED");
  }

  async verifyEvent(rawBody: string, signature: string): Promise<null> {
    if (!this.available) throw new Error("FUNDER_UNAVAILABLE");
    // Signature verification remains in the Oliv adapter/webhook handlers.
    void rawBody;
    void signature;
    return null;
  }
}

export function getConfiguredFunderRegistry(verifiedOnboardings = 0): FunderRegistry {
  const status = getOlivConnectionStatus(verifiedOnboardings);
  const adapters: FunderAdapter[] = [];
  if (status.liveApiReady) {
    adapters.push(new OlivLiveAdapter(true));
  }
  return new FunderRegistry(adapters);
}

const CLERK_DEV_FRONTEND_API = "https://*.clerk.accounts.dev";
const CLERK_PROTECT = "https://*.protect.clerk.com";

/**
 * Clerk publishable keys encode the configured Frontend API hostname. Deriving
 * CSP origins from that key keeps staging and production auth assets aligned
 * with the Clerk instance selected for the build.
 */
export function clerkFrontendApiOrigin(publishableKey: string | undefined): string | null {
  const match = publishableKey?.match(/^pk_(?:test|live)_([A-Za-z0-9+/_=-]+)$/);
  if (!match) return null;

  try {
    const encoded = match[1].replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(encoded).replace(/\$$/, "").toLowerCase();
    if (!/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(decoded)) return null;
    return `https://${decoded}`;
  } catch {
    return null;
  }
}

export function buildClerkContentSecurityPolicy(publishableKey: string | undefined, nonce: string): string {
  const frontendApiOrigin = clerkFrontendApiOrigin(publishableKey);
  const clerkOrigins = [frontendApiOrigin, CLERK_DEV_FRONTEND_API].filter(Boolean).join(" ");
  const productionAccountsOrigin = frontendApiOrigin === "https://clerk.hotelsvendors.com"
    ? "https://accounts.hotelsvendors.com"
    : "";
  const configuredClerkOrigins = [clerkOrigins, productionAccountsOrigin].filter(Boolean).join(" ");

  const development = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' ${development ? "'unsafe-eval'" : "'strict-dynamic'"} ${configuredClerkOrigins} https://challenges.cloudflare.com ${CLERK_PROTECT}`,
    "worker-src 'self' blob:",
    // Clerk's prebuilt components inject runtime CSS without our response nonce.
    // Its documented CSP requires inline styles in production as well.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    // Published supplier images are reviewed before activation and are loaded
    // directly by the browser. Keep the policy HTTPS-only: no server-side
    // image proxy fetches untrusted supplier URLs.
    "img-src 'self' data: blob: https: https://img.clerk.com",
    // ETA and funder endpoints are server-only (G4 invisible bridge; referral-only
    // funder handoff). They must never appear in a browser connect-src policy.
    `connect-src 'self' ${configuredClerkOrigins} https://*.clerk.accounts.dev https://api.clerk.com https://api.clerk.dev https://clerk-telemetry.com wss://*.clerk.accounts.dev https://api.fawry.com https://*.protect.clerk.com:*`,
    `frame-src 'self' ${configuredClerkOrigins} https://*.clerk.accounts.dev https://challenges.cloudflare.com ${CLERK_PROTECT}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

/**
 * Single source of truth for paths that search engines must not crawl or
 * index. `/suppliers$` is exact: `/suppliers` is an authenticated workspace
 * root, while `/suppliers/registry` and the `/suppliers/{city}` editorial pages
 * are public. A trailing `/` denotes a path prefix; everything else is exact
 * or a path-prefix match on a segment boundary.
 */
export const CRAWL_DISALLOW_PATHS = [
  "/api/",
  "/workspace/",
  "/dashboard",
  "/orders",
  "/funding",
  "/admin",
  "/account",
  "/suppliers$",
  "/suppliers/stock",
  "/suppliers/fee-invoices",
  "/carrier",
  "/intelligence",
  "/security/",
  "/connections",
  "/eta-compliance",
  "/onboarding",
  "/register",
  "/sign-in",
  "/sign-up",
  "/auth-complete",
  "/forgot-password",
  "/verify-email",
  "/login",
] as const;

const EXACT_PATHS = new Set(
  CRAWL_DISALLOW_PATHS.filter((entry) => entry.endsWith("$")).map((entry) => entry.slice(0, -1)),
);

const PREFIX_PATHS = CRAWL_DISALLOW_PATHS.filter((entry) => !entry.endsWith("$")).map((entry) =>
  entry.replace(/\/$/, ""),
);

export function isPrivateCrawlPath(pathname: string): boolean {
  if (EXACT_PATHS.has(pathname)) return true;
  return PREFIX_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

import { safeReturnPath } from "@/lib/auth/return-path";

/**
 * Clerk's OAuth callback uses the configured /sign-in route even when the
 * branded entry screen is /login. The mounted Clerk component must match the
 * route currently handling the callback or it will render an empty shell.
 */
export function clerkSignInPath(pathname: string) {
  return pathname === "/sign-in" || pathname.startsWith("/sign-in/") ? "/sign-in" : "/login";
}

export function authContinuePath(returnTo: string | null | undefined) {
  return `/auth/continue?returnTo=${encodeURIComponent(safeReturnPath(returnTo))}`;
}

/**
 * OAuth callback parameters can contain an absolute URL. Keep only the
 * same-application continuation route and discard every other destination.
 */
export function clerkCallbackContinuePath(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value, "http://hotelsvendors.local");
    if (url.pathname !== "/auth/continue") return null;
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

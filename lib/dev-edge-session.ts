import { jwtVerify } from "jose";

/** Edge-safe mirror of local dev/demo sign-in gate. Never active in production. */
export function devSignInEnabled(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return process.env.HV_DEMO_AUTH === "1" || process.env.HV_DEV_SIGNIN_ENABLED === "1";
}

export async function hasValidDevSession(token?: string): Promise<boolean> {
  if (!devSignInEnabled() || !token) return false;
  const secret = process.env.SESSION_SECRET || "dev-secret-do-not-use-in-production";
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return Boolean(payload.userId && payload.tenantId && payload.platformRole);
  } catch {
    return false;
  }
}

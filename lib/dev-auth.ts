import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { isDemoAuthEnabled } from "@/lib/demo-auth/config";

/**
 * Local audit sign-in, reconciled with OC demo auth.
 * Inert unless local demo auth is enabled (HV_DEMO_AUTH=1 or HV_DEV_SIGNIN_ENABLED=1)
 * and NODE_ENV !== production. Roles map to pre-existing ACTIVE server-bound users;
 * client never supplies tenant/permission/approval state.
 */
export const DEV_ROLE_EMAILS = {
  HOTEL: "demo-approver@oc.local",
  HOTEL_APPROVER: "demo-approver@oc.local",
  RECEIVING_CLERK: "demo-receiving@oc.local",
  FINANCE: "demo-finance@oc.local",
  SUPPLIER: "demo-supplier@oc.local",
  SHIPPING: "demo-carrier@oc.local",
  CARRIER: "demo-carrier@oc.local",
  FACTORING: "demo-finance@oc.local",
  ADMIN: "demo-admin@oc.local",
} as const;

export type DevRole = keyof typeof DEV_ROLE_EMAILS;

export function isDevSignInEnabled(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return isDemoAuthEnabled() || process.env.HV_DEV_SIGNIN_ENABLED === "1";
}

export function verifyDevKey(candidate: string): boolean {
  const expected = process.env.HV_DEV_SIGNIN_KEY || process.env.HV_DEMO_SIGNIN_KEY || "oc-demo-local-key";
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function resolveDevUser(role: DevRole) {
  const email = DEV_ROLE_EMAILS[role];
  if (!email) return null;
  return prisma.user.findFirst({
    where: { email, status: "ACTIVE", deletedAt: null },
  });
}

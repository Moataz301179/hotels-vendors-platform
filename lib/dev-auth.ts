import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";

/**
 * Local audit sign-in. This is deliberately inert unless BOTH conditions hold:
 * the runtime is not production, and the operator explicitly enabled it.
 * Roles are mapped here on the server to pre-existing, server-bound users;
 * the client never supplies a tenant, permission, or approval state.
 */
export const DEV_ROLE_EMAILS = {
  HOTEL: "hotelsvendors@gmail.com",
  SUPPLIER: "support@hotelsvendors.com",
  SHIPPING: "mozixwatt@gmail.com",
  FACTORING: "moatazceo@hotelsvendors.com",
  ADMIN: "reem@hotelsvendors.com",
} as const;

export type DevRole = keyof typeof DEV_ROLE_EMAILS;

export function isDevSignInEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.HV_DEV_SIGNIN_ENABLED === "1";
}

export function verifyDevKey(candidate: string): boolean {
  const expected = process.env.HV_DEV_SIGNIN_KEY;
  if (!expected) return false;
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

/**
 * Preview-only dev sign-in primitives. No key or token is ever stored here;
 * this module only describes the operator's input and the server's response.
 */

export const DEV_ROLES = ["HOTEL", "SUPPLIER", "SHIPPING", "FACTORING", "ADMIN"] as const;
export type DevRole = (typeof DEV_ROLES)[number];

export function isDevRole(value: unknown): value is DevRole {
  return typeof value === "string" && (DEV_ROLES as readonly string[]).includes(value);
}

export type DevSignInRequest = {
  origin: string;
  key: string;
  role: DevRole;
};

export type DevSignInResult = {
  accountId: string;
  email: string | null;
  platformRole: string;
  tenantId: string;
};

export type DevSignInErrorCode =
  | "DEV_ORIGIN_REQUIRED"
  | "DEV_ORIGIN_INVALID"
  | "DEV_ORIGIN_INSECURE"
  | "DEV_KEY_REQUIRED"
  | "DEV_ROLE_INVALID"
  | "DEV_SIGNIN_NETWORK"
  | "DEV_SIGNIN_UNAUTHORIZED"
  | "DEV_SIGNIN_FORBIDDEN"
  | "DEV_SIGNIN_NOT_FOUND"
  | "DEV_SIGNIN_FAILED"
  | "DEV_SIGNIN_RESPONSE_INVALID";

/** Messages are operator-facing and never contain the key or the token. */
export class DevSignInError extends Error {
  constructor(public readonly code: DevSignInErrorCode, message: string) {
    super(message);
    this.name = "DevSignInError";
  }
}

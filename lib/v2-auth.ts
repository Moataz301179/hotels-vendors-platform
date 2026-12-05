import { createHash } from "node:crypto";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import type { PlatformRole, User } from "@prisma/client";
import { redirect } from "next/navigation";

export async function getActor(): Promise<User | null> {
  return getActorInternal(false);
}

/**
 * Onboarding-only actor resolution.
 *
 * Used exclusively by the Clerk completion handoff (/auth/continue) and the
 * onboarding endpoint (/api/v2/onboarding). It returns a user who is still
 * PENDING_VERIFICATION so the handoff can route them to onboarding instead of
 * looping back to login. It is NOT a general bypass: it is never called from
 * protected operational APIs or dashboards, and a user resolved this way is
 * still blocked from every permissioned action by the route-level gates.
 */
export async function getOnboardingActor(roleHint?: "HOTEL" | "SUPPLIER"): Promise<User | null> {
  return getActorInternal(true, roleHint);
}

async function getActorInternal(allowPending: boolean, roleHint?: "HOTEL" | "SUPPLIER", provision = true): Promise<User | null> {
  const { userId } = await auth();
  if (!userId) return null;
  const cu = await currentUser();
  if (!cu) return null;
  const primaryEmail = cu.emailAddresses.find(address => address.id === cu.primaryEmailAddressId);
  // Phone identities (supplier sign-up) resolve by phone when Clerk holds no
  // email for the session. The email path below is untouched: an identity that
  // carries an email never reaches the phone branch.
  const phoneNumbers = cu.phoneNumbers ?? [];
  const primaryPhone =
    phoneNumbers.find(number => number.id === cu.primaryPhoneNumberId) ?? phoneNumbers[0] ?? null;
  if (!primaryEmail) {
    if (!primaryPhone) return null;
    return resolveActorByPhone(userId, primaryPhone, allowPending);
  }
  // Bind database authorization to the Clerk-assigned primary identity.
  // Active users require a verified primary email. A user still completing
  // onboarding is let through ONLY when allowPending is set, and only by the
  // two onboarding endpoints — never by protected operational APIs.
  const email = primaryEmail.emailAddress.toLowerCase();
  const isVerified = primaryEmail.verification?.status === "verified";
  let user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    // Trusted identity binding: a row carrying a Clerk subject must belong to
    // this Clerk session. Without this, an unverified email could claim
    // another person's existing pending record by email alone. Legacy rows
    // created before Clerk binding (no clerkUserId) still match by email.
    if (user.clerkUserId && user.clerkUserId !== userId) return null;
    // A verified email can recover only a public Hotel or Vendor legacy row.
    // Admin and partner roles require an explicit Clerk subject binding; a
    // new test identity must never inherit elevated access from an old email.
    if (!user.clerkUserId) {
      if (!isVerified || !["HOTEL", "SUPPLIER"].includes(user.platformRole)) return null;
      // Clerk's currentUser() is cached for the lifetime of a request. The
      // workspace handoff writes platformRole then immediately re-resolves the
      // actor, so callers that just wrote the role pass it explicitly. Without
      // this hint the stale cached metadata made provisioning return null and
      // the endpoint answered 409 on every choice.
      const signupIntent = roleHint ?? String(cu.unsafeMetadata?.platformRole || "").toUpperCase();
      if (signupIntent && signupIntent !== user.platformRole) return null;

      // Legacy public identities are bound at their first verified Clerk
      // session. The conditional write is deliberate: concurrent sessions
      // cannot replace a subject that has already claimed this account.
      const bound = await prisma.user.updateMany({
        where: { id: user.id, clerkUserId: null },
        data: { clerkUserId: userId },
      });
      if (bound.count !== 1) return null;
      user = { ...user, clerkUserId: userId };
    }
    if (user.deletedAt) return null;
    if (user.status === "PENDING_VERIFICATION") return allowPending ? user : null;
    if (user.status !== "ACTIVE") return null;
    if (!isVerified) return null;
    return user;
  }

  // Operational identity resolution must never create or return a pending account.
  if (!allowPending || !provision) return null;

  // Signup role is onboarding intent only. After provisioning, DB platformRole is authoritative.
  // ADMIN can never be self-provisioned from Clerk metadata.
  const requestedRole = roleHint ?? String(cu.unsafeMetadata?.platformRole || "").toUpperCase();
  // Public Clerk metadata is user-editable. Only hotel and supplier are public signup roles;
  // carriers and funders must be provisioned through controlled partner onboarding.
  if (!["HOTEL", "SUPPLIER"].includes(requestedRole)) return null;
  const platformRole = requestedRole as PlatformRole;
  const slug = `hv-${createHash("sha256").update(userId).digest("hex")}`;
  user = await prisma.$transaction(async tx => {
    const tenant = await tx.tenant.upsert({
      where: { slug }, update: {},
      create: { name: cu.firstName ? `${cu.firstName}'s Workspace` : "HotelsVendors Workspace", slug, type: platformRole === "SUPPLIER" ? "SUPPLIER" : "HOTEL_GROUP" },
    });
    const roleName = `${platformRole}_USER`;
    const role = await tx.role.upsert({where:{tenantId_name:{tenantId:tenant.id,name:roleName}},update:{},create:{name:roleName,tenantId:tenant.id}});
    // A supplier must be able to read assigned RFQs, submit quotes, and then
    // advance only its own approved orders through confirmation and dispatch.
    // The lifecycle route still enforces supplier binding, payment guarantee,
    // and the allowed state transition; these permissions do not grant access
    // to another tenant's records.
    const permissionCodes = platformRole === "SUPPLIER"
      ? ["order:read", "quote:submit", "order:confirm", "order:update"]
      : ["order:read", "order:create"];
    for (const code of permissionCodes) {
      const permission = await tx.permission.upsert({
        where: { code },
        update: {},
        create: {
          code,
          name: ({
            "order:read": "View Orders",
            "order:create": "Create Purchase Orders",
            "quote:submit": "Submit Supplier Quotes",
            "order:confirm": "Confirm Approved Orders",
            "order:update": "Update Delivery Status",
          } as Record<string, string>)[code] ?? code,
          description: ({
            "order:read": "View assigned procurement requests, quotes, and orders",
            "order:create": "Create procurement orders from approved commercial terms",
            "quote:submit": "Submit a fixed response to an explicitly granted RFQ",
            "order:confirm": "Confirm an order after the hotel records payment authority",
            "order:update": "Record delivery progress for the bound supplier order",
          } as Record<string, string>)[code] ?? "Organization-scoped procurement permission",
        },
      });
      await tx.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
    return tx.user.upsert({where:{email},update:{},create:{email,name:[cu.firstName,cu.lastName].filter(Boolean).join(" ")||email,clerkUserId: userId,platformRole,tenantId:tenant.id,roleId:role.id,status:"PENDING_VERIFICATION"}});
  });
  // Another request may have inserted this email after the initial lookup.
  // Never rebind that identity, and apply the same checks to the upsert result.
  if (user.clerkUserId !== userId || user.deletedAt) return null;
  if (user.status === "PENDING_VERIFICATION") return user;
  if (user.status !== "ACTIVE" || !isVerified) return null;
  return user;
}

/**
 * Supplier stock upload actor: a SUPPLIER who is ACTIVE or still
 * PENDING_VERIFICATION may upload private stock. Same Clerk binding and
 * verified-email checks as every actor; SUSPENDED/deleted users stay null.
 * Grants nothing beyond private upload. Never provisions: an identity with no
 * existing User row gets null instead of a new tenant/user/role, so a GET of
 * the stock route or page cannot create records. Buyer-visible listings are
 * Products published only through admin catalog review.
 */
export async function getSupplierStockActor(): Promise<User | null> {
  const user = await getActorInternal(true, undefined, false);
  return user && user.platformRole === "SUPPLIER" ? user : null;
}

export async function requireActor() {
  const user = await getActor();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

/** Server-side page gate. Sidebar visibility is not authorization. */
export async function requireActorRole(allowedRoles: PlatformRole[]) {
  const user = await getActor();
  if (!user) redirect("/login");
  if (!allowedRoles.includes(user.platformRole)) redirect("/dashboard?access=denied");
  return user;
}

/** Digits only, leading plus kept, so +20 106 000 1828 and +201060001828 match. */
export function normalizePhone(value: string | null | undefined): string | null {
  if (!value) return null;
  const digits = value.replace(/[^0-9]/g, "");
  if (digits.length < 8) return null;
  return `+${digits}`;
}

/**
 * Actor resolution for a session whose identity is a phone number.
 *
 * Deliberately narrower than the email path. A phone identity never provisions
 * an account and never claims an unbound row: the row must already carry this
 * Clerk subject. Active users require a verified phone. Every status and
 * deletion gate is the same as the email path.
 */
async function resolveActorByPhone(
  userId: string,
  primaryPhone: { phoneNumber: string | null; verification?: { status?: string } | null },
  allowPending: boolean,
): Promise<User | null> {
  const phone = normalizePhone(primaryPhone.phoneNumber);
  if (!phone) return null;
  const isVerified = primaryPhone.verification?.status === "verified";
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) return null;
  if (!user.clerkUserId || user.clerkUserId !== userId) return null;
  if (user.deletedAt) return null;
  if (user.status === "PENDING_VERIFICATION") return allowPending ? user : null;
  if (user.status !== "ACTIVE") return null;
  if (!isVerified) return null;
  return user;
}

import { createHash } from "node:crypto";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import type { PlatformRole, User } from "@prisma/client";
import { ensureHotelOwnerRole } from "@/lib/auth/hotel-owner-role";
import { isHotelsVendorsPlatformRole } from "@/lib/auth/role-policy";
import { redirect } from "next/navigation";

export async function getActor(): Promise<User | null> {
  // Local-only scenario seam. It is never active in production and accepts
  // only an explicit scratch-database marker set by the sandbox runner.
  if (
    process.env.NODE_ENV !== "production"
    && process.env.HV_CREDIT_SANDBOX_DATABASE === "hv_credit_sandbox"
    && process.env.HV_CREDIT_SANDBOX_ACTOR_ID
  ) {
    return prisma.user.findFirst({
      where: { id: process.env.HV_CREDIT_SANDBOX_ACTOR_ID, status: "ACTIVE", deletedAt: null },
    });
  }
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

/**
 * Resolve an already-provisioned onboarding actor without creating a tenant,
 * role, permission or user row. Authenticated workspace-opening endpoints use
 * this function; provisioning remains confined to the sign-up completion
 * handoff.
 */
export async function getExistingOnboardingActor(roleHint?: "HOTEL" | "SUPPLIER"): Promise<User | null> {
  return getActorInternal(true, roleHint, false);
}

async function getActorInternal(allowPending: boolean, roleHint?: "HOTEL" | "SUPPLIER", provision = true): Promise<User | null> {
  const { userId } = await auth();
  if (!userId) return null;
  const cu = await currentUser();
  if (!cu) return null;
  const primaryEmail = cu.emailAddresses.find(address => address.id === cu.primaryEmailAddressId);
  if (!primaryEmail) return null;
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
    const needsBind = !user.clerkUserId;
    if (needsBind) {
      // A partner account an administrator provisioned (a funder console
      // account) carries no Clerk subject until its person first signs in. It
      // may bind only because the row is already tied to a partner record, so
      // an unbound row can never be claimed by a public signup.
      const partnerProvisioned = user.platformRole === "FACTORING" && Boolean(user.factoringCompanyId);
      if (!isVerified || (!["HOTEL", "SUPPLIER"].includes(user.platformRole) && !partnerProvisioned)) return null;
      // Clerk's currentUser() is cached for the lifetime of a request. The
      // workspace handoff writes platformRole then immediately re-resolves the
      // actor, so callers that just wrote the role pass it explicitly. Without
      // this hint the stale cached metadata made provisioning return null and
      // the endpoint answered 409 on every choice.
      const signupIntent = roleHint ?? String(cu.unsafeMetadata?.platformRole || "").toUpperCase();
      if (signupIntent && signupIntent !== user.platformRole) return null;
    }

    // The bind happens only where access is granted. Writing clerkUserId to a row that is then
    // refused leaves a soft-deleted or suspended account claimed by a session that cannot use it.
    // The conditional write is deliberate: concurrent sessions cannot replace a subject that has
    // already claimed this account.
    const row = user;
    const grant = async () => {
      if (!needsBind) return row;
      const bound = await prisma.user.updateMany({
        where: { id: row.id, clerkUserId: null },
        data: { clerkUserId: userId },
      });
      if (bound.count !== 1) return null;
      return { ...row, clerkUserId: userId };
    };

    if (user.deletedAt) return null;
    // Onboarding-only access also requires a verified primary email: hybrid activation
    // relies on email verification as the account-activation condition.
    if (user.status === "PENDING_VERIFICATION") return allowPending && isVerified ? await grant() : null;
    if (user.status !== "ACTIVE") return null;
    if (!isVerified) return null;
    return await grant();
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
    const created = await tx.user.upsert({where:{email},update:{},create:{email,name:[cu.firstName,cu.lastName].filter(Boolean).join(" ")||email,clerkUserId: userId,platformRole,tenantId:tenant.id,roleId:role.id,status:"PENDING_VERIFICATION"}});
    // The first user of a hotel tenant is its owner from the moment the tenant exists.
    // The role is decided by the row that exists, not by the requested intent: a
    // concurrent request can have created this identity with a different role.
    if (created.platformRole === "HOTEL") await ensureHotelOwnerRole(tx, { tenantId: tenant.id, userId: created.id });
    return created;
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
  if (!user) {
    // A Clerk session that exists but resolves to no workspace must never go
    // back to /login. Signing in again produces the same session, the callback
    // returns here, and the browser ping-pongs between the guard and Clerk —
    // exactly the loop the owner hit opening the admin desk from HOVIN
    // (2026-12-26). /auth/complete is the terminal route: it resolves a
    // provisionable workspace, or states the real reason in words. Only a
    // genuinely session-less visitor sees the sign-in page.
    const { userId } = await auth();
    redirect(userId ? "/auth/complete" : "/login");
  }
  // HOTELSVENDORS serves hotels, suppliers, carriers, funders and platform admin.
  // Any other legacy platform role (for example MARKETING) is not an app actor.
  if (!isHotelsVendorsPlatformRole(user.platformRole)) redirect("/?access=denied");
  if (!allowedRoles.includes(user.platformRole)) redirect("/dashboard?access=denied");
  return user;
}

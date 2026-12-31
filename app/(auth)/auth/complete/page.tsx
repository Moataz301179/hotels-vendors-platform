import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getExistingOnboardingActor, getOnboardingActor } from "@/lib/v2-auth";
import { isHotelsVendorsPlatformRole } from "@/lib/auth/role-policy";
import { recordIdentityConflict } from "@/lib/auth/identity-conflict";

/**
 * Post-auth completion page. This is the only place a public signup role is
 * provisioned. The role must already be present in Clerk unsafeMetadata from
 * /hotels/signup or /suppliers/signup; a signed-in session never gets a
 * post-auth role picker.
 */
export default async function AuthComplete() {
  const { userId } = await auth();
  if (!userId) redirect("/login?redirect_url=%2Fauth%2Fcomplete");

  const [actor, clerkUser] = await Promise.all([getExistingOnboardingActor(), currentUser()]);
  if (actor) {
    if (!isHotelsVendorsPlatformRole(actor.platformRole)) redirect("/?access=denied");
    redirect(actor.status === "PENDING_VERIFICATION" ? "/onboarding" : "/dashboard");
  }

  const role = String(clerkUser?.unsafeMetadata?.platformRole || "").toUpperCase();
  if (role !== "HOTEL" && role !== "SUPPLIER") {
    return <main className="hv-auth-page"><div className="hv-auth-shell hv-auth-shell-login"><section className="hv-auth-form-panel" aria-labelledby="complete-error-title"><div className="hv-auth-form-heading"><h2 id="complete-error-title">Workspace cannot be provisioned automatically.</h2><p>No workspace type was selected during sign-up. This cannot be self-corrected — the platform requires a workspace type to be recorded at signup for security and tenant-isolation reasons.</p><p>Contact <a href="mailto:support@hotelsvendors.com" style={{color:"var(--ink)",textDecoration:"underline"}}>support@hotelsvendors.com</a> with the email you signed in with, and the team will provision your workspace manually after verifying that the identity is genuine.</p></div><div className="hv-auth-trust"><div><p style={{margin:0}}><strong>Why this is not self-service.</strong> The role determines which organisation data your account can reach. Choosing it after authentication would allow a user to select a different organisation type than they registered for.</p></div></div><p><Link href="/" style={{color:"var(--ink)"}}>Return to homepage</Link></p></section></div></main>;
  }

  // Keep redirect() outside the try/catch. It throws Next.js's internal
  // NEXT_REDIRECT signal; catching it would turn a successful handoff into a
  // false "service unavailable" screen.
  let created: Awaited<ReturnType<typeof getOnboardingActor>> = null;
  let provisioningFailed = false;
  let existingHref: string | null = null;
  try {
    const existing = await getExistingOnboardingActor(role as "HOTEL" | "SUPPLIER");
    if (existing) {
      existingHref = existing.status === "PENDING_VERIFICATION" ? "/onboarding" : "/dashboard";
    } else {
      const client = await import("@clerk/nextjs/server").then(m => m.clerkClient());
      await (await client).users.updateUserMetadata(userId, { unsafeMetadata: { platformRole: role } });
      created = await getOnboardingActor(role as "HOTEL" | "SUPPLIER");
    }
  } catch {
    provisioningFailed = true;
  }

  if (existingHref) redirect(existingHref);
  if (provisioningFailed) {
    return <main className="hv-auth-page"><div className="hv-auth-shell hv-auth-shell-login"><section className="hv-auth-form-panel"><div className="hv-auth-form-heading"><h2>Identity service is temporarily unavailable.</h2><p>Nothing was created and no data was lost. Retry shortly, or contact support@hotelsvendors.com if the problem persists.</p></div><p><Link href="/login" style={{color:"var(--ink)"}}>Return to sign-in</Link></p></section></div></main>;
  }

  if (!created || !["HOTEL", "SUPPLIER"].includes(created.platformRole)) {
    // No second database read is needed here. getOnboardingActor(null) returning
    // null after the controlled attempt already means this identity cannot bind
    // to the role recorded at signup. The response must not reveal whether some
    // other account exists for the email.
    const email = clerkUser?.emailAddresses.find(a => a.id === clerkUser.primaryEmailAddressId)?.emailAddress?.toLowerCase() ?? "";
    const existingIdentity = email
      ? await import("@/lib/prisma").then(m => m.prisma.user.findUnique({ where: { email }, select: { id: true, platformRole: true, tenantId: true, clerkUserId: true } })).catch(() => null)
      : null;
    const review = email
      ? await recordIdentityConflict({
          clerkUserId: userId,
          email,
          requestedRole: role as "HOTEL" | "SUPPLIER",
          ...(existingIdentity && existingIdentity.clerkUserId === userId
            ? { existingUserId: existingIdentity.id, existingRole: existingIdentity.platformRole, tenantId: existingIdentity.tenantId, reason: "SIGNUP_ROLE_CONFLICT" as const }
            : { existingRole: existingIdentity?.platformRole ?? "UNBOUND_CLERK_IDENTITY", tenantId: existingIdentity?.tenantId, reason: "CLERK_SUBJECT_NOT_BOUND" as const }),
          requestedMetadata: { source: "auth/complete", existingClerkSubjectBound: Boolean(existingIdentity?.clerkUserId === userId) },
        }).catch(() => null)
      : null;
    return <main className="hv-auth-page"><div className="hv-auth-shell hv-auth-shell-login"><section className="hv-auth-form-panel" aria-labelledby="complete-conflict-title"><div className="hv-auth-form-heading"><h2 id="complete-conflict-title">Workspace cannot be provisioned for this sign-in.</h2><p>Contact support@hotelsvendors.com with the email you signed in with. An authorised support operator will review the identity and resolve any existing organization conflict without moving data automatically.</p>{review ? <p>Review reference: <strong>{review.reviewId}</strong></p> : null}</div><p><Link href="/" style={{color:"var(--ink)"}}>Return to homepage</Link></p></section></div></main>;
  }

  redirect("/onboarding");
}

import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { getOnboardingActor } from "@/lib/v2-auth";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import Link from "next/link";

const TITLE = "Complete workspace setup";
const TITLE_AR = "إكمال إنشاء مساحة العمل";

/**
 * Post-auth completion page. Replaces /register?choose=1.
 *
 * Security rule (2026-12-21): a signed-in person with no workspace never
 * sees a self-service role picker. This page either:
 *   (a) auto-provisions the workspace from the role already in Clerk
 *       unsafeMetadata (ActorSignup wrote it at signup time), or
 *   (b) shows a hard, non-dismissible error redirecting to support.
 */

export default async function AuthComplete() {
  const { userId } = await auth();
  if (!userId) redirect("/login?redirect_url=%2Fauth%2Fcomplete");

  const [actor, clerkUser] = await Promise.all([getOnboardingActor(), currentUser()]);
  if (actor) {
    // Workspace already provisioned — onboarding or dashboard, not a picker.
    redirect(actor.status === "PENDING_VERIFICATION" ? "/onboarding" : "/dashboard");
  }

  const role = String(clerkUser?.unsafeMetadata?.platformRole || "").toUpperCase();
  if (role !== "HOTEL" && role !== "SUPPLIER") {
    // Orphan: role never set or not a public role. Hard error, not a picker.
    return <main className="hv-auth-page"><div className="hv-auth-shell hv-auth-shell-login"><section className="hv-auth-form-panel" aria-labelledby="complete-error-title"><div className="hv-auth-form-heading"><h2 id="complete-error-title">Workspace cannot be provisioned automatically.</h2><p>No workspace type was selected during sign-up. This cannot be self-corrected — the platform requires a workspace type to be recorded at signup for security and tenant-isolation reasons.</p><p>Contact <a href="mailto:support@hotelsvendors.com" style={{color:"#473F50",textDecoration:"underline"}}>support@hotelsvendors.com</a> with the email you signed in with, and the team will provision your workspace manually (after verifying that the identity is genuine).</p></div><div className="hv-auth-trust"><div><p style={{margin:0}}><strong>Why this is not self-service.</strong> The role determines which organisation data your account can reach. Choosing it after authentication, without the sign-up flow's checks, would allow a user to select a different organisation type than they registered for.</p></div></div><p><Link href="/" style={{color:"#473F50"}}>Return to homepage</Link></p></section></div></main>;
  }

  // Role is present and is a public role. Provision server-side.
  try {
    const existing = await getOnboardingActor(role as "HOTEL" | "SUPPLIER");
    if (existing) redirect(existing.status === "PENDING_VERIFICATION" ? "/onboarding" : "/dashboard");

    const publicRoles = ["HOTEL", "SUPPLIER"] as const;
    const client = await import("@clerk/nextjs/server").then(m => m.clerkClient());
    const cu = await currentUser();
    await (await client).users.updateUserMetadata(userId, { unsafeMetadata: { platformRole: role } });
    const created = await getOnboardingActor(role as "HOTEL" | "SUPPLIER");

    if (!created || !publicRoles.includes(created.platformRole as typeof publicRoles[number])) {
      const primary = cu?.emailAddresses.find(a => a.id === cu.primaryEmailAddressId);
      const email = primary?.emailAddress.toLowerCase();
      const conflicting = email
        ? await prisma.user.findUnique({ where: { email }, select: { id: true } }).catch(() => null)
        : null;
      // A pre-existing row this identity cannot bind is a conflict, not transient.
      return <main className="hv-auth-page"><div className="hv-auth-shell hv-auth-shell-login"><section className="hv-auth-form-panel" aria-labelledby="complete-conflict-title"><div className="hv-auth-form-heading"><h2 id="complete-conflict-title">Workspace cannot be provisioned for this sign-in.</h2><p>{conflicting ? "This email already belongs to a workspace of another type. Use the matching workspace, or contact support@hotelsvendors.com to move the record." : "The workspace could not be provisioned. Contact support@hotelsvendors.com with the email you signed in with."}</p></div><p><Link href="/" style={{color:"#473F50"}}>Return to homepage</Link></p></section></div></main>;
    }
    redirect("/onboarding");
  } catch {
    return <main className="hv-auth-page"><div className="hv-auth-shell hv-auth-shell-login"><section className="hv-auth-form-panel"><div className="hv-auth-form-heading"><h2>Identity service is temporarily unavailable.</h2><p>Nothing was created and no data was lost. Retry shortly, or contact support@hotelsvendors.com if the problem persists.</p></div><p><Link href="/login" style={{color:"#473F50"}}>Return to sign-in</Link></p></section></div></main>;
  }

  // Provision success — redirect runs above; this return is a safety net.
  return null;
}

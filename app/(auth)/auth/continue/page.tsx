import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getOnboardingActor } from "@/lib/v2-auth";
import { safeReturnPath } from "@/lib/auth/return-path";

type ContinuePageProps = {
  searchParams: Promise<{ returnTo?: string }>;
};

/**
 * Every Clerk completion returns here first. It creates the local HOTEL or
 * SUPPLIER application record when appropriate, sends pending registrations
 * to onboarding, and only then releases active users to their requested page.
 *
 * This is the ONLY caller of getOnboardingActor, which is why a user still
 * completing their profile can reach the onboarding step instead of looping
 * back to login. It is not a general bypass: every protected operational API
 * and dashboard still resolves the actor through getActor, which rejects
 * PENDING_VERIFICATION users.
 */
export default async function AuthContinue({ searchParams }: ContinuePageProps) {
  const user = await getOnboardingActor();
  if (!user) {
    // A Clerk session that resolves to no organization record must not be sent
    // back to /login: the user already signed in, so that reads as a broken
    // login and leaves them with no way forward. Distinguish "not signed in"
    // from "signed in but not provisioned" and land on an explicit state page.
    const { userId } = await auth();
    redirect(userId ? "/auth/unlinked" : "/login");
  }

  if (user.status === "PENDING_VERIFICATION") redirect("/onboarding");

  const params = await searchParams;
  redirect(safeReturnPath(params.returnTo));
}

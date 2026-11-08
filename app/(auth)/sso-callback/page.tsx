import { redirect } from "next/navigation";
import { getOnboardingActor } from "@/lib/v2-auth";
import { safeReturnPath } from "@/lib/auth/return-path";

type SsoCallbackProps = {
  searchParams: Promise<{ returnTo?: string; [key: string]: string | undefined }>;
};

/**
 * Compatibility route for the configured CLERK_REDIRECT_URL
 * (https://hotelsvendors.com/sso-callback). Clerk's hosted flows may still
 * target /sso-callback even though the application renders Clerk in-app at
 * /login and completes the handoff at /auth/continue. Without this route the
 * configured redirect lands on a 404 after a successful sign-in.
 *
 * It performs no provisioning of its own: it delegates to the same resolution
 * rules as /auth/continue and never grants access the actor does not hold.
 */
export default async function SsoCallback({ searchParams }: SsoCallbackProps) {
  const user = await getOnboardingActor();
  if (!user) redirect("/login");

  if (user.status === "PENDING_VERIFICATION") redirect("/onboarding");

  const params = await searchParams;
  redirect(safeReturnPath(params.returnTo));
}

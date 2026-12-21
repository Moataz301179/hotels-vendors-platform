import { safeReturnPath } from "@/lib/auth/return-path";

export type HandoffActor = { status: string } | null;

/**
 * Decides where a completed Clerk session goes.
 *
 * Security rule (owner directive 2026-12-21): a signed-in person with no
 * workspace never reaches a self-service role picker. They either (a) have
 * a role already in Clerk unsafeMetadata (ActorSignup wrote it) → the
 * /auth/complete server page provisions, or (b) they orphaned and must
 * contact support. The /register?choose=1 screen is no longer reachable
 * from the post-auth flow.
 */
export function decideHandoff(input: {
  signedIn: boolean;
  actor: HandoffActor;
  publicRoleDeclared: boolean;
  returnTo?: string | null;
}) {
  if (!input.signedIn) return { href: "/login?redirect_url=%2Fauth%2Fcontinue" };
  if (input.actor?.status === "PENDING_VERIFICATION") return { href: "/onboarding" };
  if (input.actor) return { href: safeReturnPath(input.returnTo) };
  // Unlinked session: always go to /auth/complete, which either auto-provisions
  // (role in metadata) or shows a hard error (role not set). Never a picker.
  return { href: "/auth/complete" };
}

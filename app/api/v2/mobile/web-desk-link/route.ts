import { NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { requireHovinActor } from "@/lib/mobile/auth";
import { loadSession, type PhoneActor } from "@/lib/mobile/phone-work";
import { mobileRateLimit } from "@/lib/mobile/rate-limit";

/**
 * Signed HOVIN → web desk handoff.
 *
 * The phone's "Open the web desk" used to open the web URL in Safari with no
 * browser session. Safari hit /login from scratch, and an unresolved session
 * was sent to /auth/complete, which only knows how to provision HOTEL and
 * SUPPLIER sign-ups. The platform administrator landed on "Identity service is
 * temporarily unavailable" instead of the admin desk (owner report 2026-12-29).
 *
 * This endpoint mints a short-lived Clerk sign-in ticket for the already
 * authenticated HOVIN actor, so the browser opens the desk as the same person
 * without a second sign-in or any provisioning path.
 *
 * Boundaries:
 * - G2: authorization runs first; the ticket is minted for the Clerk subject
 *   bound to the authenticated database actor, never for a client-supplied id.
 * - The browser destination is limited to the desk path the server itself
 *   assigned to this actor's plan, so the handoff cannot be turned into an
 *   open redirect or point another role at a desk that is not theirs.
 */

const TICKET_TTL_SECONDS = 120;

export async function POST(request: Request) {
  const limited = await mobileRateLimit(request);
  if (limited) return limited;

  const authResult = await requireHovinActor();
  if ("response" in authResult) return authResult.response;
  const actor = authResult.actor;

  let body: { path?: unknown };
  try {
    body = (await request.json()) as { path?: unknown };
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }
  const requested = typeof body.path === "string" ? body.path.trim() : "";

  const session = await loadSession(actor as PhoneActor);
  const deskBase = session.plan.deskPath.startsWith("/") ? session.plan.deskPath : `/${session.plan.deskPath}`;
  // Only the assigned desk path or a section beneath it; no traversal, no
  // protocol-relative or query-carrying values.
  const path = requested || deskBase;
  const allowed = path === deskBase || path.startsWith(`${deskBase}/`);
  const safe = path.startsWith("/") && !path.startsWith("//") && !path.includes("\\") && !path.includes("..") && !path.includes("?");
  if (!allowed || !safe) {
    return NextResponse.json({ error: "DESK_PATH_NOT_ALLOWED", deskPath: deskBase }, { status: 403 });
  }

  if (!actor.clerkUserId) {
    return NextResponse.json({ error: "CLERK_IDENTITY_NOT_BOUND" }, { status: 409 });
  }

  try {
    const client = await clerkClient();
    const ticket = await client.signInTokens.createSignInToken({
      userId: actor.clerkUserId,
      expiresInSeconds: TICKET_TTL_SECONDS,
    });
    const origin = new URL(request.url).origin;
    const url = new URL("/login", origin);
    url.searchParams.set("redirect_url", path);
    url.searchParams.set("__clerk_ticket", ticket.token);
    return NextResponse.json({ url: url.toString(), expiresInSeconds: TICKET_TTL_SECONDS });
  } catch {
    return NextResponse.json({ error: "HANDOFF_UNAVAILABLE" }, { status: 502 });
  }
}

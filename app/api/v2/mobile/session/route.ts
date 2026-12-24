import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { loadSession, type PhoneActor } from "@/lib/mobile/phone-work";
import { mobileRateLimit } from "@/lib/mobile/rate-limit";

/** The phone asks the server which workspace this account owns. */
export async function GET(request: Request) {
  const limited = await mobileRateLimit(request);
  if (limited) return limited;
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  return NextResponse.json(await loadSession(actor as PhoneActor));
}

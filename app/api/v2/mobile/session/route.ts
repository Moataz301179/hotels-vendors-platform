import { NextResponse } from "next/server";
import { requireHovinActor } from "@/lib/mobile/auth";
import { loadSession, type PhoneActor } from "@/lib/mobile/phone-work";
import { mobileRateLimit } from "@/lib/mobile/rate-limit";

/** The phone asks the server which workspace this account owns. */
export async function GET(request: Request) {
  const limited = await mobileRateLimit(request);
  if (limited) return limited;
  const authResult = await requireHovinActor();
  if ("response" in authResult) return authResult.response;
  const actor = authResult.actor;
  return NextResponse.json(await loadSession(actor as PhoneActor));
}

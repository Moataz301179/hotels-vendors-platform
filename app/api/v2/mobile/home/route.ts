import { NextResponse } from "next/server";
import { requireHovinActor } from "@/lib/mobile/auth";
import { loadHome, type PhoneActor } from "@/lib/mobile/phone-work";
import { mobileRateLimit } from "@/lib/mobile/rate-limit";

/** Role home: membership, permissions, tasks, and the server's next proposal. */
export async function GET(request: Request) {
  const limited = await mobileRateLimit(request);
  if (limited) return limited;
  const authResult = await requireHovinActor();
  if ("response" in authResult) return authResult.response;
  const actor = authResult.actor;
  return NextResponse.json(await loadHome(actor as PhoneActor));
}

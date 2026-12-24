import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { loadHome, type PhoneActor } from "@/lib/mobile/phone-work";
import { mobileRateLimit } from "@/lib/mobile/rate-limit";

/** Role home: membership, permissions, tasks, and the server's next proposal. */
export async function GET(request: Request) {
  const limited = await mobileRateLimit(request);
  if (limited) return limited;
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  return NextResponse.json(await loadHome(actor as PhoneActor));
}

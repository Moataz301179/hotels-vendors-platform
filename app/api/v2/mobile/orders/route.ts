import { NextResponse } from "next/server";
import { requireHovinActor } from "@/lib/mobile/auth";
import { listPhoneOrders, loadSession, type PhoneActor } from "@/lib/mobile/phone-work";
import { mobileRateLimit } from "@/lib/mobile/rate-limit";

export async function GET(request: Request) {
  const limited = await mobileRateLimit(request);
  if (limited) return limited;
  const authResult = await requireHovinActor();
  if ("response" in authResult) return authResult.response;
  const actor = authResult.actor;
  const phone = actor as PhoneActor;
  const session = await loadSession(phone);
  if (session.plan.workspace === "desk") return NextResponse.json({ error: "MOBILE_DESK_REQUIRED", deskPath: session.plan.deskPath }, { status: 403 });
  if (!session.plan.capabilities.includes("orders") && session.plan.workspace !== "carrier-code") {
    return NextResponse.json({ error: "ORDER_READ_PERMISSION_REQUIRED" }, { status: 403 });
  }
  return NextResponse.json({ orders: await listPhoneOrders(phone, session.plan) });
}

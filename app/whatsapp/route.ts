import { NextResponse } from "next/server";

/**
 * Ana onboarding launcher endpoint.
 *
 * The floating button links here, never to a raw number. The destination
 * number is read only from the server-only ANA_WHATSAPP_NUMBER environment
 * variable (international digits, no "+", e.g. 2010xxxxxxxx). No number is
 * ever rendered in the UI or committed to source. If the variable is not
 * configured, the endpoint returns 503 instead of inventing a destination.
 */
const MESSAGE = "Hi Ana, I'd like to onboard on HotelsVendors";

export function GET(request: Request) {
  const raw = (process.env.ANA_WHATSAPP_NUMBER ?? "").replace(/[^\d]/g, "");
  if (raw.length < 10) {
    return new NextResponse("Ana onboarding is not configured.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const url = `https://wa.me/${raw}?text=${encodeURIComponent(MESSAGE)}`;
  return NextResponse.redirect(url, { status: 307 });
}

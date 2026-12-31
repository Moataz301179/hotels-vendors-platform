import { NextResponse } from "next/server";
import { isEgyptianAnaNumber } from "@/lib/marketing/ana-number";

/**
 * Ana onboarding launcher endpoint.
 *
 * The floating button links here, never to a raw number. The destination
 * number is read only from the server-only ANA_WHATSAPP_NUMBER environment
 * variable (international digits, no "+", e.g. 2010xxxxxxxx). No number is
 * ever rendered in the UI or committed to source. If the variable is not
 * configured, or is not an Egyptian number, the endpoint returns 503 instead
 * of redirecting a visitor to the wrong country.
 */
const MESSAGE = "Hi Ana, I'd like to onboard on HotelsVendors";

export function GET(_request: Request) {
  const raw = (process.env.ANA_WHATSAPP_NUMBER ?? "").replace(/[^\d]/g, "");
  if (!isEgyptianAnaNumber(raw)) {
    return new NextResponse(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Chat with Ana — HotelsVendors</title></head><body style="margin:0;background:var(--pal-black);color:var(--pal-ivory);font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh"><main style="max-width:420px;padding:32px;text-align:center"><h1 style="font-size:22px;margin:0 0 12px">Chat with Ana</h1><p style="line-height:1.6;color:var(--pal-taupe)">Ana onboarding opens shortly. Meanwhile, create your account to begin — Ana will be with you at onboarding.</p><p style="margin-top:24px"><a href="/register" style="display:inline-block;padding:12px 24px;border:1px solid var(--pal-taupe);color:var(--pal-ivory);text-decoration:none">Create account</a></p></main></body></html>`,
      {
        status: 503,
        headers: { "Cache-Control": "no-store", "Content-Type": "text/html; charset=utf-8" },
      },
    );
  }
  const url = `https://wa.me/${raw}?text=${encodeURIComponent(MESSAGE)}`;
  return NextResponse.redirect(url, { status: 307 });
}

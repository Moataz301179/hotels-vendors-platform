import { NextResponse } from "next/server";
export async function GET(request: Request) {
  if (process.env.HV_DEV_AUTH_BYPASS !== "true" || process.env.NODE_ENV === "production") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const email = new URL(request.url).searchParams.get("email")?.toLowerCase();
  if (!email) return NextResponse.json({ error: "EMAIL_REQUIRED" }, { status: 400 });
  const res = NextResponse.redirect(new URL("/dashboard", request.url));
  res.cookies.set("hv_dev_user_email", email, { httpOnly: true, sameSite: "lax", path: "/" });
  return res;
}
export async function POST(request: Request) {
  if (process.env.HV_DEV_AUTH_BYPASS !== "true" || process.env.NODE_ENV === "production") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const body = await request.json().catch(() => null) as { email?: string } | null;
  const email = body?.email?.toLowerCase();
  if (!email) return NextResponse.json({ error: "EMAIL_REQUIRED" }, { status: 400 });
  const res = NextResponse.json({ ok: true, email });
  res.cookies.set("hv_dev_user_email", email, { httpOnly: true, sameSite: "lax", path: "/" });
  return res;
}

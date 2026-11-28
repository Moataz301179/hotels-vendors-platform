import { NextResponse } from "next/server";
export async function GET(request: Request) {
  const res = NextResponse.redirect(new URL('/login', request.url));
  res.cookies.set('hv_dev_user_email', '', { path:'/', maxAge:0 });
  return res;
}

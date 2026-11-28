import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession } from "@/lib/session";
import { isDevSignInEnabled, resolveDevUser, verifyDevKey } from "@/lib/dev-auth";

const bodySchema = z.object({
  key: z.string().min(1),
  role: z.enum(["HOTEL", "HOTEL_APPROVER", "RECEIVING_CLERK", "FINANCE", "SUPPLIER", "SHIPPING", "CARRIER", "FACTORING", "ADMIN"]),
});

export async function POST(request: Request) {
  if (!isDevSignInEnabled()) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }
  if (!verifyDevKey(parsed.data.key)) {
    return NextResponse.json({ error: "INVALID_KEY" }, { status: 401 });
  }

  const user = await resolveDevUser(parsed.data.role);
  if (!user) {
    return NextResponse.json({ error: "IDENTITY_NOT_PROVISIONED" }, { status: 403 });
  }

  // Clear stale Clerk/demo cookies so local session is unambiguous.
  const jar = await cookies();
  jar.delete("__session");
  jar.delete("hv_oc_demo");
  const token = await createSession(user.id, user.platformRole, user.tenantId);

  return NextResponse.json({
    ok: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      platformRole: user.platformRole,
      tenantId: user.tenantId,
    },
  });
}

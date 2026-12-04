import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getSessionToken, verifySession } from "@/lib/session";

export type ResolvedIdentity = {
  userId: string;
  tenantId: string;
  platformRole: string;
  email: string | null;
  source: "hv_session" | "clerk";
};

const ROLE_MAP = {
  HOTEL: "HOTEL",
  SUPPLIER: "SUPPLIER",
  FACTORING: "FACTORING",
  SHIPPING: "SHIPPING",
  ADMIN: "ADMIN",
  MARKETING: "MARKETING",
} as const;

export async function resolveIdentity(): Promise<ResolvedIdentity | null> {
  // Prefer verified hv_session for API compatibility.
  const token = await getSessionToken();
  if (token) {
    const session = await verifySession(token);
    if (session?.userId && session?.tenantId && session?.platformRole) {
      const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, tenantId: true, platformRole: true, email: true, status: true },
      });
      if (user && user.status === "ACTIVE") {
        return { userId: user.id, tenantId: user.tenantId, platformRole: user.platformRole, email: user.email, source: "hv_session" };
      }
    }
  }

  // Clerk fallback: deterministic mapping by verified email.
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) return null;
  const clerkUser = await currentUser();
  const email = clerkUser?.emailAddresses?.[0]?.emailAddress?.toLowerCase() || null;
  if (!email) return null;
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, tenantId: true, platformRole: true, email: true, status: true },
  });
  if (!user || user.status !== "ACTIVE") return null;
  const role = (ROLE_MAP as Record<string, string>)[String(user.platformRole).toUpperCase()] || user.platformRole;
  return { userId: user.id, tenantId: user.tenantId, platformRole: role, email: user.email, source: "clerk" };
}

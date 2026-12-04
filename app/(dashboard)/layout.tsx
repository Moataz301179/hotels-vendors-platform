import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "hv_session";

export const metadata: Metadata = {
  title: {
    default: "Dashboard — Hotels Vendors",
    template: "%s — Hotels Vendors",
  },
  description:
    "Role-specific command center for the Egyptian hospitality procurement hub.",
};

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const authResult = await auth();
  const userId = authResult.userId || null;
  const clerkUser = userId ? await currentUser() : null;
  const email = clerkUser?.emailAddresses[0]?.emailAddress || null;
  if (!userId || !email) redirect("/login");
  const dbUser = email ? await prisma.user.findUnique({ where: { email }, select: { id: true, platformRole: true, role: true } }) : null;
  if (!dbUser) redirect("/onboarding");
  const progress = await prisma.onboardingProgress.findUnique({ where: { userId: dbUser.id }, select: { overallStatus: true, eligibilityStatus: true } });
  const eligible = progress?.eligibilityStatus === "ACTIVE_ELIGIBLE" || progress?.overallStatus === "ACTIVE_ELIGIBLE";
  if (!eligible) redirect("/onboarding");
  const role = dbUser.platformRole;
  const segment = (await import("next/headers")).headers().get("x-pathname") || "";
  // Role segment gating fallback: middleware enforces; layout enforces known role roots.
  const roleRoots: Record<string,string[]> = { HOTEL:["/hotel","/orders","/payments","/procurement","/analytics","/settings","/onboarding"], SUPPLIER:["/supplier","/orders","/payments","/analytics","/settings","/onboarding"], FACTORING:["/factoring","/payments","/analytics","/settings","/onboarding"], SHIPPING:["/shipping","/orders","/analytics","/settings","/onboarding"], ADMIN:["/"] };
  if (segment && role !== "ADMIN") {
    const allowed = roleRoots[role] || [];
    const ok = allowed.some((r)=> segment===r || segment.startsWith(r+"/"));
    if (!ok) redirect(allowed[0] || "/login");
  }

  let userData = null;
  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { tenant: { select: { name: true } } },
    });
    if (user) {
      userData = { id: user.id, name: user.name, email: user.email, role: user.role, platformRole: user.platformRole, tenantName: user.tenant?.name, createdAt: user.createdAt.toISOString() };
    }
  } catch {
    // DB unavailable: keep Clerk identity active and render the workspace shell.
  }

  const validRole = role as "admin" | "hotel" | "supplier" | "factoring" | "shipping" | "marketing";

  return (
    <DashboardShell
      role={validRole}
      user={userData || null}
    >
      {children}
    </DashboardShell>
  );
}


import { AppHeader } from "@/components/v2/app-header";
import { Side } from "@/components/v2/side";
import { getActor } from '@/lib/v2-auth';
import { MotionDirector } from '@/components/motion/motion-director';
import { isHotelsVendorsPlatformRole } from '@/lib/auth/role-policy';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  const actor = await getActor();
  if (actor && !isHotelsVendorsPlatformRole(actor.platformRole)) {
    return (
      <main className="app-body" style={{ padding: 24 }} role="alert">
        <h1>Workspace access unavailable</h1>
        <p>This account role is not enabled for HOTELSVENDORS. Use the HOTELSVENDORS account assigned to a hotel, supplier, carrier, funder, or platform administrator.</p>
      </main>
    );
  }
  return (
    <div className="app-shell">
      <MotionDirector />
      <AppHeader role={actor?.platformRole ?? ''} />
      <div className="side-layout">
        <Side role={actor?.platformRole ?? ''} />
        <main className="app-body" data-route-root>{children}</main>
      </div>
    </div>
  );
}

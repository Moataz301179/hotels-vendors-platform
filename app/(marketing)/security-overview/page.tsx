import { publicPageMetadata } from '@/lib/seo';
import { SecurityOverviewPage } from '@/components/marketing/company-pages/security-overview-page';
import "../company-pages.css";

export const metadata = publicPageMetadata('Security, Tenant Access and Audit Controls', 'Learn how HOTELSVENDORS scopes organization access, enforces role checks and supports review of audit records. No security certification is claimed.', '/security-overview');

export default function Page() {
  return <SecurityOverviewPage />;
}

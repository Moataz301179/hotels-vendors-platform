import { publicPageMetadata } from '@/lib/seo';
import { GettingStartedPage } from '@/components/marketing/company-pages/getting-started-page';
import "../company-pages.css";

export const metadata = publicPageMetadata('Before you join | HOTELSVENDORS', 'Understand HOTELSVENDORS organization onboarding, role boundaries and the first sourcing workflow.', '/getting-started');

export default function Page() {
  return <GettingStartedPage />;
}

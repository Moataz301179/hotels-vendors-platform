import { publicPageMetadata } from '@/lib/seo';
import { WalkthroughPage } from '@/components/marketing/company-pages/walkthrough-page';
import "../company-pages.css";

export const metadata = publicPageMetadata('HOTELSVENDORS workflow walkthrough', 'Follow the real HOTELSVENDORS hospitality sourcing workflow from requirement to receiving.', '/walkthrough');

export default function Page() {
  return <WalkthroughPage />;
}

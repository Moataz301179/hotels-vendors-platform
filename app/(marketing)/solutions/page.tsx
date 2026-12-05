import { publicPageMetadata } from '@/lib/seo';
import { SolutionsPage } from '@/components/marketing/company-pages/solutions-page';
import "../company-pages.css";

export const metadata = publicPageMetadata('Hospitality Procurement Network Solutions', 'See how Hotels, Vendors, Carriers and independent funding partners use HOTELSVENDORS to connect controlled sourcing, authority and receiving evidence.', '/solutions');

export default function Page() {
  return <SolutionsPage />;
}

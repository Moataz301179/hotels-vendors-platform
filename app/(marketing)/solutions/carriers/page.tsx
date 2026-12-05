import { publicPageMetadata } from '@/lib/seo';
import { CarriersPage } from '@/components/marketing/company-pages/carriers-page';
import "../../company-pages.css";

export const metadata = publicPageMetadata('Carrier Logistics Workspace for Hotel Deliveries', 'Verified transport partners use HotelsVendors to accept assigned movements, record shipment status, and refer HOVIN delivery codes. Live third-party booking APIs are not connected yet.', '/solutions/carriers');

export default function Page() {
  return <CarriersPage />;
}

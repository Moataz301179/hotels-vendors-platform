import { publicPageMetadata } from '@/lib/seo';
import { SuppliersPage } from '@/components/marketing/company-pages/suppliers-page';
import "../../company-pages.css";

export const metadata = publicPageMetadata('Vendor Sourcing and Hotel RFQs', 'Complete a vendor profile, publish eligible catalogue items for verification and respond to hotel requests assigned to your HOTELSVENDORS account.', '/solutions/suppliers');

export default function SuppliersSolution() {
  return <SuppliersPage />;
}

import { publicPageMetadata } from '@/lib/seo';
import { HotelsPage } from '@/components/marketing/company-pages/hotels-page';
import "../../company-pages.css";

export const metadata = publicPageMetadata('Hotel Procurement and Group Purchasing', 'Bring purchasing demand together across your hotel organization, compare supplier quotes and follow approvals in HOTELSVENDORS.', '/solutions/hotels');

export default function HotelsSolution() {
  return <HotelsPage />;
}

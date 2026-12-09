import { publicPageMetadata } from '@/lib/seo';
import { HotelsJoinPage } from '@/components/marketing/company-pages/hotels-join-page';
import "../../company-pages.css";

export const metadata = publicPageMetadata('Join HOTELSVENDORS as a hotel', 'Create a HOTELSVENDORS hotel workspace to bring your organisation purchasing activity together.', '/hotels/join');

export default function HotelJoin() {
  return <HotelsJoinPage />;
}

import { publicPageMetadata } from '@/lib/seo';
import { FundersPage } from '@/components/marketing/company-pages/funders-page';
import "../../company-pages.css";

export const metadata = publicPageMetadata('Independent Funding Partners for Hospitality Procurement', 'HotelsVendors refers consented operational evidence to independent funders. Underwriting, terms, and disbursement stay with the funder. HotelsVendors is not a lender.', '/solutions/funders');

export default function Page() {
  return <FundersPage />;
}

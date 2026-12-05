import { requireActorRole } from '@/lib/v2-auth';
import { SupplierFeeInvoices } from '@/components/v2/supplier-fee-invoices';

export default async function SupplierFeeInvoicesPage() {
  await requireActorRole(['SUPPLIER']);
  return <main className="workspace-page"><SupplierFeeInvoices /></main>;
}

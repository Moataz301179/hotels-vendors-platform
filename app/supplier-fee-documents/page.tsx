import { requireActorRole } from '@/lib/v2-auth';
import { SupplierFeeInvoices } from '@/components/v2/supplier-fee-invoices';

export default async function SupplierFeeDocumentsPage() {
  await requireActorRole(['SUPPLIER']);
  return <main className="workspace-page" style={{ maxWidth: 1040, margin: '0 auto', padding: 24 }}><SupplierFeeInvoices /></main>;
}

import { requireActorRole } from "@/lib/v2-auth";
import { SupplierStockClient } from "@/components/v2/supplier-stock-client";

export default async function SupplierStockPage() {
  await requireActorRole(['SUPPLIER', 'ADMIN']);
  return <SupplierStockClient />;
}
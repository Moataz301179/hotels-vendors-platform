import { getSupplierStockActor, requireActorRole } from "@/lib/v2-auth";
import { SupplierStockClient } from "@/components/v2/supplier-stock-client";

export default async function SupplierStockPage() {
  const supplier = await getSupplierStockActor();
  if (!supplier) await requireActorRole(['ADMIN']);
  return <SupplierStockClient />;
}
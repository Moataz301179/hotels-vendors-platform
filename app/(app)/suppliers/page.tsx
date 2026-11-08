import { requireActorRole } from "@/lib/v2-auth";
import { CatalogClient } from '@/components/v2/catalog-client';
import {SupplierConsole} from '@/components/v2/supplier-console';
export default async function Suppliers(){await requireActorRole(['SUPPLIER', 'ADMIN']);return <><header className="workspace-page-header"><div className="workspace-page-header-copy"><div className="eyebrow">Vendor workspace</div><h1>Catalogue &amp; sourcing</h1><p className="workspace-page-lead muted">Maintain your own product evidence, respond only to sourcing requests allocated to your organization, and follow confirmed fulfilment.</p></div></header><SupplierConsole/><CatalogClient/></>}

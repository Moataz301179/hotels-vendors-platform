import { requireActorRole } from "@/lib/v2-auth";
import {CarrierConsole} from '@/components/v2/carrier-console';
export default async function Carrier(){await requireActorRole(['SHIPPING', 'ADMIN']);return <><header className="workspace-page-header"><div className="workspace-page-header-copy"><div className="eyebrow">Carrier workspace</div><h1>Delivery tasks</h1><p className="workspace-page-lead muted">Respond to an assigned hotel movement, create a shipment record after acceptance, and preserve pickup and delivery evidence against that handoff.</p></div></header><CarrierConsole/></>}

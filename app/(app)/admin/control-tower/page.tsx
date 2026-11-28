import { requireActorRole } from '@/lib/v2-auth';
import { ControlTowerView } from '@/components/dashboard/oc/control-tower';
import { getControlTowerData } from '@/lib/alerts/control-tower-data';

export const dynamic = 'force-dynamic';

export default async function AdminControlTowerPage() {
  await requireActorRole(['ADMIN']);
  const data = await getControlTowerData();
  return <ControlTowerView data={data} />;
}

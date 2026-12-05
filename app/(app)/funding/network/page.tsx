import { requireActorRole } from '@/lib/v2-auth';
import { NetworkLicenceRegister } from '@/components/v2/network-licence-register';

export default async function NetworkRegisterPage() {
  const actor=await requireActorRole(['ADMIN','HOTEL']);
  return <NetworkLicenceRegister administrator={actor.platformRole === 'ADMIN'} />;
}

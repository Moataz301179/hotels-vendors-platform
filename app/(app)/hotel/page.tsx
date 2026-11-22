import { redirect } from 'next/navigation';
import { requireActorRole } from '@/lib/v2-auth';

export default async function HotelWorkspaceAlias() {
  await requireActorRole(['HOTEL']);
  redirect('/dashboard');
}

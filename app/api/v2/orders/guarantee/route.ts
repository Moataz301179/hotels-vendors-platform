import { NextResponse } from 'next/server';
import { getActor } from '@/lib/v2-auth';

/** Legacy admin guarantee endpoint is closed. Only an assigned funder may record the guarantee. */
export async function POST() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  return NextResponse.json({ error: 'FUNDER_ORDER_ACCEPTANCE_REQUIRED' }, { status: 410 });
}

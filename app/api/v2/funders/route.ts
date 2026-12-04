import {NextResponse} from 'next/server';
import {getActor} from '@/lib/v2-auth';
import {prisma} from '@/lib/prisma';
import {getConfiguredFunderRegistry} from '@/lib/funders/registry';
import {getOlivConnectionStatus} from '@/lib/funding/funder-connection';

export async function GET(){
  const actor=await getActor();
  if(!actor)return NextResponse.json({error:'UNAUTHENTICATED'},{status:401});
  if(!['HOTEL','SUPPLIER','FACTORING','ADMIN'].includes(actor.platformRole))return NextResponse.json({error:'FUNDING_ROLE_REQUIRED'},{status:403});
  const verifiedOnboardings=await prisma.funderReadinessCheck.count({where:{tenantId:actor.tenantId,deletedAt:null,verifiedOnboardingAt:{not:null}}});
  const connection=getOlivConnectionStatus(verifiedOnboardings);
  const connections=getConfiguredFunderRegistry(verifiedOnboardings).connected();
  return NextResponse.json({
    connections,
    dataSharingEnabled:false,
    connection,
    creditLine:{state:connection.liveApiReady?'READY_FOR_LIVE_PULL':'UNAVAILABLE',reason:connection.liveApiReady?'EXTERNAL_FUNDER_PULL_READY':'EXTERNAL_FUNDER_PULL_REQUIRED'},
    reason:connection.liveApiReady
      ? 'Live funder credentials are configured. Credit remains external and funder-controlled; HotelsVendors does not enter balances.'
      : 'No verified live funder connection is active. Referral/onboarding can proceed; embedded API activates only after approved server-side credentials are provisioned.',
  },{headers:{'Cache-Control':'private, no-store'}});
}

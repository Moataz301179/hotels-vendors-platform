'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { requestJson } from '@/lib/v2-http';

export function HotelReadinessStep({ orders = false }: { orders?: boolean }) {
  const [state, setState] = useState<{complete:boolean;platformRole:string;pendingVerification:boolean;financingReadiness?:string}|null>(null);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let active = true;
    requestJson<NonNullable<typeof state>>('/api/v2/onboarding').then(value => {if(active)setState(value)}).catch(()=>{if(active)setUnavailable(true)});
    return ()=>{active=false};
  }, []);
  if (unavailable) return <p role="status">Unable to check financing readiness. Reload to try again.</p>;
  if (!state || state.platformRole !== 'HOTEL' || !state.complete) return null;
  const complete = state.financingReadiness === 'COMPLETE';
  if (orders && complete && !state.pendingVerification) return null;
  return <section className="card workspace-onboarding" style={{marginTop:20}} aria-label="Financing readiness">
    <div className="eyebrow">{orders ? 'Before selecting a funder' : 'Next onboarding step'}</div>
    <h2>Financing readiness</h2>
    <p><strong>{complete ? 'Complete' : state.financingReadiness === 'NOT_STARTED' ? 'Not started' : 'Needs completion'}</strong></p>
    {state.pendingVerification && <p role="status">Order approval is blocked until HotelsVendors verifies your account. Your hotel owner approval rule is already recorded.</p>}
    {!complete && <p>{orders ? 'Funder selection is blocked until your hotel completes financing readiness. You can approve orders once your account is verified; readiness does not block order approval.' : 'Your hotel completes this checklist itself before selecting a funder. This step does not block order approval after account verification.'}</p>}
    {!state.pendingVerification && <Link href="/onboarding/readiness" className="btn btn-blue">{complete ? 'Review financing readiness' : 'Complete financing readiness'}</Link>}
  </section>;
}

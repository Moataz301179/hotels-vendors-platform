'use client';

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

type VerificationState = {
  state: 'VERIFIED' | 'AWAITING_REVIEW' | 'REJECTED';
  note: string | null;
  decidedAt: string | null;
  hasTaxId: boolean;
};

export function SupplierVerificationStatus() {
  const [status, setStatus] = useState<VerificationState | null>(null);

  useEffect(() => {
    let active = true;
    requestJson<VerificationState>('/api/v2/supplier/verification')
      .then((data) => { if (active) setStatus(data); })
      // An administrator viewing this page has no supplier record: stay silent
      // rather than presenting an unavailable service as a verification state.
      .catch(() => { if (active) setStatus(null); });
    return () => { active = false; };
  }, []);

  if (!status || status.state === 'VERIFIED') return null;

  return <section className="card" style={{ padding: 20, marginTop: 16 }} role="status">
    <div className="eyebrow">Verification</div>
    {status.state === 'REJECTED'
      ? <>
          <h2>Your verification was declined.</h2>
          <p>{status.note || 'No reason was recorded on the decision.'}</p>
          <p className="muted">Catalogue, stock and order actions stay unavailable until a reviewer approves the record. Correct the details above and ask for a new review.</p>
          {status.decidedAt && <p className="muted">Decided {new Date(status.decidedAt).toLocaleString()}.</p>}
        </>
      : <>
          <h2>Your Vendor account is awaiting platform review.</h2>
          <p>{status.hasTaxId
            ? 'An operator checks your tax identity and operating details before catalogue, stock and order actions become available.'
            : 'Add your tax ID to your organization details. Verification cannot complete without it.'}</p>
        </>}
  </section>;
}

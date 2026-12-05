'use client';

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

/**
 * The supplier's own credit line, on their account.
 *
 * The figure is the balance an operator recorded from the funder's approval
 * screen. It is labelled as recorded, not as a live funder balance, because no
 * funder API is connected in this phase.
 */

type Payload = {
  readiness: {
    id: string;
    status: string;
    statusLabel: string;
    verdict: string;
    confirmedAt: string | null;
    verifiedAt: string | null;
    resultNote: string | null;
  } | null;
  evidence: { fileName: string; uploadedAt: string } | null;
  facility: {
    availableEgp: string | null;
    creditLimitEgp: string | null;
    utilizedEgp: string | null;
    settlementDays: number;
    status: string;
    approvedAt: string | null;
    recordedAt: string;
  } | null;
};

const money = new Intl.NumberFormat('en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 });

function amount(value: string | null): string | null {
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? money.format(parsed) : null;
}

export function SupplierCreditCard() {
  const [data, setData] = useState<Payload | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    requestJson<Payload>('/api/v2/supplier/credit-line')
      .then((payload) => { if (active) setData(payload); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  if (failed) return null;
  if (data === null) return null;

  const available = data.facility ? amount(data.facility.availableEgp) : null;

  if (available) {
    return <section className="card" style={{ padding: 24, marginTop: 24 }}>
      <div className="workspace-section-heading">
        <div>
          <div className="eyebrow">Credit line</div>
          <h2>{available} available</h2>
          <p className="muted">
            {data.facility?.creditLimitEgp ? <>Limit {amount(data.facility.creditLimitEgp)} · </> : null}
            {data.facility?.utilizedEgp ? <>Used {amount(data.facility.utilizedEgp)} · </> : null}
            Settlement {data.facility?.settlementDays} days
          </p>
        </div>
      </div>
      <p className="muted">
        Recorded by Hotels Vendors from your approval screen on {new Date(data.facility!.recordedAt).toLocaleDateString()}.
        {data.readiness?.resultNote ? <> {data.readiness.resultNote}</> : null}
      </p>
    </section>;
  }

  if (data.readiness) {
    return <section className="card" style={{ padding: 24, marginTop: 24 }}>
      <div className="workspace-section-heading">
        <div>
          <div className="eyebrow">Credit line</div>
          <h2>{data.readiness.statusLabel}</h2>
          <p className="muted">
            {data.readiness.confirmedAt
              ? <>Your approval screen was received on {new Date(data.readiness.confirmedAt).toLocaleDateString()}. We record the balance from it and it appears here.</>
              : <>Your answers are saved. Send the approval screen from your referral to finish.</>}
          </p>
        </div>
      </div>
      {data.evidence ? <p className="muted">Evidence on file: {data.evidence.fileName}</p> : null}
      <p><a href="/register/supplier">Open the credit-line steps</a></p>
    </section>;
  }

  return <section className="card" style={{ padding: 24, marginTop: 24 }}>
    <div className="workspace-section-heading">
      <div>
        <div className="eyebrow">Credit line</div>
        <h2>Not connected yet</h2>
        <p className="muted">A credit line lets you get paid sooner on your invoices. The eligibility check takes a few minutes.</p>
      </div>
    </div>
    <p><a href="/register/supplier">Check your eligibility</a></p>
  </section>;
}

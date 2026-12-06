'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

/**
 * Operator queue for funder referrals: open the member's approval screen and
 * record the balance it shows. The recorded figure is what the supplier sees on
 * their own account, and it is marked staff-recorded.
 */

type Referral = {
  id: string;
  status: string;
  statusLabel: string;
  verdict: string;
  memberConfirmedAt: string | null;
  verifiedOnboardingAt: string | null;
  tenantName: string | null;
  supplier: { id: string; name: string; taxId: string; city: string; governorate: string } | null;
  document: { id: string; fileName: string; fileSize: number; createdAt: string; fileUrl: string } | null;
  facility: { availableEgp: string | null; creditLimitEgp: string | null; settlementDays: number; updatedAt: string } | null;
};

export function SupplierCreditReview() {
  const [rows, setRows] = useState<Referral[] | null>(null);
  const [message, setMessage] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [available, setAvailable] = useState('');
  const [limit, setLimit] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    const data = await requestJson<{ referrals: Referral[] }>('/api/v2/admin/supplier-credit');
    setRows(data.referrals ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    requestJson<{ referrals: Referral[] }>('/api/v2/admin/supplier-credit')
      .then((data) => { if (active) setRows(data.referrals ?? []); })
      .catch((e) => { if (active) setMessage(e instanceof Error ? e.message : 'Unable to load referrals awaiting a balance.'); });
    return () => { active = false; };
  }, []);

  function start(row: Referral) {
    setOpenId(row.id);
    setAvailable(row.facility?.availableEgp ?? '');
    setLimit(row.facility?.creditLimitEgp ?? '');
    setReference('');
    setNote('');
  }

  async function record(row: Referral) {
    const availableValue = Number(available);
    if (!Number.isFinite(availableValue) || availableValue < 0) { setMessage('Enter the available balance shown on the approval screen.'); return; }
    if (note.trim().length < 10) { setMessage('Record a note of at least 10 characters saying what the screenshot shows.'); return; }
    const limitValue = limit.trim() === '' ? undefined : Number(limit);
    if (limitValue !== undefined && (!Number.isFinite(limitValue) || limitValue < availableValue)) { setMessage('The limit must be a number at or above the available balance.'); return; }
    setBusy(row.id);
    try {
      await requestJson('/api/v2/admin/supplier-credit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          readinessId: row.id,
          availableEgp: availableValue,
          ...(limitValue !== undefined ? { creditLimitEgp: limitValue } : {}),
          ...(reference.trim() ? { facilityReference: reference.trim() } : {}),
          note,
        }),
      });
      setMessage(`Balance recorded for ${row.supplier?.name ?? row.tenantName ?? 'the supplier'}. It is on their account now.`);
      await load();
      setOpenId(null);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to record the balance.');
    } finally {
      setBusy('');
    }
  }

  return <section className="card" style={{ padding: 24, marginTop: 24 }}>
    <div className="workspace-section-heading">
      <div>
        <div className="eyebrow">Credit line</div>
        <h2>Approval screens awaiting a balance</h2>
        <p>A supplier who confirmed their application has sent the approval screen from the funder&apos;s app. Open it, read the balance, and record it here. The supplier sees the recorded figure on their account.</p>
      </div>
    </div>

    {message && <p className="workspace-status" role="status">{message}</p>}

    {rows === null ? <p className="muted">Loading referrals…</p> : rows.length === 0 ? <p className="muted">No approval screens are waiting for a balance.</p> : rows.map((row) => {
      const recording = openId === row.id;
      return <article key={row.id} className="admin-review-row">
        <div>
          <strong>{row.supplier?.name ?? row.tenantName ?? 'Supplier workspace'}</strong>
          <p className="muted">
            {row.supplier ? <>Tax ID {row.supplier.taxId} · {row.supplier.city}, {row.supplier.governorate}</> : 'No supplier record on this workspace'}
          </p>
          <p className="muted">
            {row.statusLabel}
            {row.memberConfirmedAt ? <> · confirmed {new Date(row.memberConfirmedAt).toLocaleString()}</> : null}
            {row.verifiedOnboardingAt ? <> · verified onboarding</> : null}
          </p>
        </div>

        <div>
          <p className="eyebrow">Approval screen</p>
          {row.document
            ? <p><a href={row.document.fileUrl} target="_blank" rel="noreferrer">{row.document.fileName}</a> · {(row.document.fileSize / 1024).toFixed(0)} KB · {new Date(row.document.createdAt).toLocaleString()}</p>
            : <p className="muted">No screenshot attached.</p>}
        </div>

        {row.facility && <p className="muted">
          Recorded balance {row.facility.availableEgp ? `EGP ${Number(row.facility.availableEgp).toLocaleString('en-EG')}` : 'not set'}
          {row.facility.creditLimitEgp ? ` of a EGP ${Number(row.facility.creditLimitEgp).toLocaleString('en-EG')} limit` : ''}
          {' '}· updated {new Date(row.facility.updatedAt).toLocaleString()}
        </p>}

        {!recording ? <div className="admin-review-actions">
          <button className="btn btn-blue" disabled={busy === row.id || !row.document} onClick={() => start(row)}>Record the balance</button>
        </div> : <div className="admin-review-form">
          <label>Available balance on the approval screen, EGP
            <input inputMode="decimal" value={available} onChange={(event) => setAvailable(event.target.value)} placeholder="For example 750000" />
          </label>
          <label>Credit limit, EGP, if the screen shows one
            <input inputMode="decimal" value={limit} onChange={(event) => setLimit(event.target.value)} placeholder="Optional" />
          </label>
          <label>Facility reference from the screen
            <input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Optional" />
          </label>
          <label>Note, shown to the supplier
            <textarea minLength={10} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="What the screenshot shows and what was recorded." />
          </label>
          <div className="admin-review-actions">
            <button className="btn btn-blue" disabled={busy === row.id} onClick={() => void record(row)}>Record balance</button>
            <button className="btn btn-ghost" disabled={busy === row.id} onClick={() => setOpenId(null)}>Cancel</button>
          </div>
        </div>}
      </article>;
    })}
  </section>;
}

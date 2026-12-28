'use client';

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

type TaxRow = {
  id: string; email: string; name: string; platformRole: string; role: string;
  tenantName: string | null; taxId: string | null; verificationStatus: string;
  organisationName: string | null; commercialReg: string | null;
};
type TaxSelection = '' | 'VERIFY' | 'PENDING' | 'REJECT';

/**
 * Tax-ID verification queue: separate from account activation. Hybrid
 * activation lets verified hotel/supplier accounts in; this queue records the
 * tax verification decision for the organisation tenant.
 */
export function TaxVerificationQueue() {
  const [users, setUsers] = useState<TaxRow[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [decision, setDecision] = useState<TaxSelection>('');

  async function load() { const data = await requestJson<{ users: TaxRow[] }>('/api/v2/admin/tax-verification'); setUsers(data.users ?? []); }
  useEffect(() => { void load().catch(e => setMessage(e instanceof Error ? e.message : 'Unable to load tax verification queue.')); }, []);

  async function submit(userId: string) {
    if (decision === '') { setMessage('Choose a tax-verification outcome.'); return; }
    if (reviewNote.trim().length < 10) { setMessage('Record a review note of at least 10 characters.'); return; }
    setBusy(userId);
    try {
      await requestJson('/api/v2/admin/tax-verification', { method: 'PATCH', body: JSON.stringify({ userId, taxVerification: decision, reviewNote }) });
      setMessage('Tax verification recorded separately from account status.');
      await load();
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Unable to record the tax decision.'); }
    finally { setBusy(''); setReviewing(null); setReviewNote(''); setDecision(''); }
  }

  return <section className="card" style={{ padding: 24, marginTop: 24 }}>
    <div className="workspace-section-heading"><div><div className="eyebrow">Trust &amp; access</div><h2>Tax verification queue</h2><p>Organisations waiting for tax-ID verification. Account activation is separate; RFQ, purchase orders and funding stay blocked until tax verification and profile identifiers are complete.</p></div></div>
    {users.length ? users.map((user) => <article key={user.id} className="admin-review-row">
      <div>
        <strong>{user.organisationName || user.tenantName || user.name || user.email}</strong>
        <p className="muted">{user.email} · {user.platformRole} · tax ID {user.taxId ?? 'missing'} · status {user.verificationStatus.toLowerCase()} · CR {user.commercialReg ?? 'missing'}</p>
      </div>
      {reviewing !== user.id
        ? <div className="admin-review-actions"><button className="btn btn-ghost" disabled={busy === user.id} onClick={() => { setReviewing(user.id); }}>Review tax verification</button></div>
        : <div className="admin-review-form">
          <label>Review rationale<textarea autoFocus minLength={10} maxLength={1000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} /></label>
          <fieldset>
            <legend>Tax-ID verification decision (required)</legend>
            <label className="admin-review-check"><input type="radio" name={`taxq-${user.id}`} checked={decision === 'VERIFY'} onChange={() => setDecision('VERIFY')} /> Verify tax identity</label>
            <label className="admin-review-check"><input type="radio" name={`taxq-${user.id}`} checked={decision === 'PENDING'} onChange={() => setDecision('PENDING')} /> Keep pending</label>
            <label className="admin-review-check"><input type="radio" name={`taxq-${user.id}`} checked={decision === 'REJECT'} onChange={() => setDecision('REJECT')} /> Reject tax identity</label>
          </fieldset>
          <div className="admin-review-actions">
            <button className="btn btn-blue" disabled={busy === user.id || decision === '' || !user.taxId} onClick={() => void submit(user.id)}>Record decision</button>
            <button className="btn btn-ghost" disabled={busy === user.id} onClick={() => { setReviewing(null); setReviewNote(''); setDecision(''); }}>Cancel</button>
          </div>
        </div>}
    </article>) : <p className="muted">Every organisation tenant is verified or has no pending tax record.</p>}
    {message && <p className="workspace-status" role="status">{message}</p>}
  </section>;
}

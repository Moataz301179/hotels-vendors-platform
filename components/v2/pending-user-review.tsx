'use client';

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

type PendingUser = { id: string; email: string; name: string; platformRole: string; createdAt: string };
type TaxSelection = '' | 'VERIFY' | 'PENDING' | 'REJECT';

export function PendingUserReview() {
  const [users, setUsers] = useState<PendingUser[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  // No silent default: the reviewer must choose a tax-verification outcome.
  const [taxVerification, setTaxVerification] = useState<TaxSelection>('');
  async function load() { const data = await requestJson<{ users: PendingUser[] }>('/api/v2/admin/pending-users'); setUsers(data.users ?? []); }
  useEffect(() => { void load().catch(e => setMessage(e instanceof Error ? e.message : 'Unable to load pending registrations.')); }, []);
  async function decide(userId: string, decision: 'APPROVE' | 'REJECT') {
    if (taxVerification === '') { setMessage('Choose the tax-verification outcome before submitting a decision.'); return; }
    if (reviewNote.trim().length < 10) { setMessage('Record a review note of at least 10 characters before submitting a decision.'); return; }
    setBusy(userId);
    try {
      await requestJson('/api/v2/admin/pending-users', { method: 'PATCH', body: JSON.stringify({ userId, decision, taxVerification, reviewNote }) });
      setMessage(`Registration ${decision === 'APPROVE' ? 'approved' : 'rejected'}. Account status and tax-ID verification are recorded separately.`);
      await load();
    }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Unable to update registration.'); }
    finally { setBusy(''); setReviewing(null); setReviewNote(''); setTaxVerification(''); }
  }
  return <section className="card" style={{ padding: 24, marginTop: 24 }}>
    <div className="workspace-section-heading"><div><div className="eyebrow">Trust &amp; access</div><h2>Organization review queue</h2><p>Manual approval covers privileged and controlled operations; verified hotel and supplier accounts activate on onboarding. Account approval and tax-ID verification are separate states, and the tax outcome must be chosen explicitly.</p></div></div>
    {users.length ? users.map(user => <article key={user.id} className="admin-review-row">
      <div><strong>{user.name || user.email}</strong><p className="muted">{user.email} · {user.platformRole} · submitted {new Date(user.createdAt).toLocaleDateString()}</p></div>
      {reviewing !== user.id
        ? <div className="admin-review-actions"><button className="btn btn-blue" disabled={busy === user.id} onClick={() => { setReviewing(user.id); setReviewNote('Organization details reviewed.'); }}>Review registration</button></div>
        : <div className="admin-review-form">
          <label>Review rationale<textarea autoFocus minLength={10} maxLength={1000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} /></label>
          <fieldset>
            <legend>Tax-ID verification outcome (required)</legend>
            <label className="admin-review-check"><input type="radio" name={`tax-${user.id}`} checked={taxVerification === 'VERIFY'} onChange={() => setTaxVerification('VERIFY')} /> Verify tax identity for financial eligibility</label>
            <label className="admin-review-check"><input type="radio" name={`tax-${user.id}`} checked={taxVerification === 'PENDING'} onChange={() => setTaxVerification('PENDING')} /> Keep tax verification pending</label>
            <label className="admin-review-check"><input type="radio" name={`tax-${user.id}`} checked={taxVerification === 'REJECT'} onChange={() => setTaxVerification('REJECT')} /> Reject tax identity</label>
          </fieldset>
          <div className="admin-review-actions">
            <button className="btn btn-blue" disabled={busy === user.id || taxVerification === ''} onClick={() => void decide(user.id, 'APPROVE')}>Approve workspace</button>
            <button className="btn btn-ghost" disabled={busy === user.id || taxVerification === ''} onClick={() => void decide(user.id, 'REJECT')}>Reject</button>
            <button className="btn btn-ghost" disabled={busy === user.id} onClick={() => { setReviewing(null); setReviewNote(''); setTaxVerification(''); }}>Cancel</button>
          </div>
        </div>}
    </article>) : <p className="muted">No organization registrations are awaiting manual review.</p>}
    {message && <p className="workspace-status" role="status">{message}</p>}
  </section>;
}

'use client';

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

type Verification = {
  productId: string;
  checkedAt: string;
  ok: boolean;
  error: string | null;
  source: { url: string; status: number | null; finalUrl: string | null; contentType: string | null; bytes: number | null; referenceFound: boolean; matchedOn: 'sku' | 'name' | null };
  image: { url: string; status: number | null; finalUrl: string | null; contentType: string | null; bytes: number | null };
};

type Review = { id: string; name: string; sku: string; images: string | null; sourceKey: string | null; createdAt: string; supplier: { name: string; website: string | null; isVerified: boolean; status: string }; evidence: { id: string; sourceUrl: string | null } | null };

export function CatalogPublicationReview() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [note, setNote] = useState<Record<string, string>>({});
  const [checks, setChecks] = useState<Record<string, Verification>>({});
  const [checking, setChecking] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');

  async function load() { const result = await requestJson<{ reviews: Review[] }>('/api/v2/admin/catalog-reviews'); setReviews(result.reviews); }
  useEffect(() => { void load().catch(error => setMessage(error instanceof Error ? error.message : 'Unable to load publication reviews.')); }, []);

  async function check(productId: string) {
    setChecking(productId);
    setMessage('');
    try {
      const result = await requestJson<{ verification: Verification }>('/api/v2/admin/catalog-reviews/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId }) });
      setChecks(current => ({ ...current, [productId]: result.verification }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The check could not run.');
    } finally {
      setChecking('');
    }
  }

  async function decide(productId: string, decision: 'APPROVE' | 'REJECT') {
    const reviewNote = note[productId]?.trim() ?? '';
    const verification = checks[productId];
    if (reviewNote.length < 10) { setMessage('Add a review note of at least 10 characters before publishing or rejecting a listing.'); return; }
    if (!verification) { setMessage('Check the source page and image first, so the record shows what you decided against.'); return; }
    setBusy(productId);
    setMessage('');
    try {
      await requestJson('/api/v2/admin/catalog-reviews', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId, decision, reviewNote, verification }) });
      setMessage(decision === 'APPROVE' ? 'Listing published with its reviewed source evidence.' : 'Listing rejected; it remains unavailable to buyers.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to record the review.');
    } finally {
      setBusy('');
    }
  }

  return <section className="card" style={{ padding: 24, marginTop: 24 }}>
    <div className="eyebrow">Catalog governance</div>
    <h2>Publication review</h2>
    <p className="muted">A listing may only be published when its media and source page sit on the Vendor's verified website. Check the source before deciding: the check fetches the page and the image from that host and shows what came back. A failed check is recorded as what you decided against; it does not decide for you.</p>
    {reviews.length === 0 ? <p className="workspace-empty">No supplier listings are waiting for review.</p> : <div style={{ display: 'grid', gap: 18 }}>{reviews.map(review => {
      const verification = checks[review.id];
      return <article key={review.id} style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
        <strong>{review.name}</strong>
        <p className="muted" style={{ margin: '4px 0' }}>{review.sku} · {review.supplier.name} · supplier {review.supplier.isVerified && review.supplier.status === 'ACTIVE' ? 'verified' : 'not eligible'} · website {review.supplier.website ?? 'not recorded'}</p>
        <p className="muted" style={{ margin: '4px 0' }}><a className="hv-inline-link" href={review.sourceKey ?? '#'} target="_blank" rel="noreferrer">Product source page</a>{review.evidence?.sourceUrl ? <> · <a className="hv-inline-link" href={review.evidence.sourceUrl} target="_blank" rel="noreferrer">Evidence record</a></> : null}</p>

        <div style={{ marginBlock: 10 }}>
          <button className="btn btn-ghost" disabled={checking === review.id} onClick={() => void check(review.id)}>{checking === review.id ? 'Checking…' : verification ? 'Check again' : 'Check the source page and image'}</button>
        </div>

        {verification && <div style={{ border: '1px solid var(--line)', padding: 12, marginBlock: 10 }} role="status">
          <p style={{ margin: 0 }}><strong>{verification.ok ? 'Source verified' : 'Could not verify'}</strong>{verification.error ? ` · ${verification.error}` : ''}</p>
          <p className="muted" style={{ margin: '6px 0 0' }}>Page: {verification.source.status ?? 'no response'} · final {verification.source.finalUrl ?? '—'} · {verification.source.bytes ?? 0} bytes · product reference {verification.source.referenceFound ? `found (${verification.source.matchedOn})` : 'not found'}</p>
          <p className="muted" style={{ margin: '4px 0 0' }}>Image: {verification.image.status ?? 'no response'} · {verification.image.contentType ?? '—'} · {verification.image.bytes ?? 0} bytes</p>
          <p className="muted" style={{ margin: '4px 0 0' }}>Checked {new Date(verification.checkedAt).toLocaleString()}. This is what your decision records.</p>
        </div>}

        <label>Review note<textarea required minLength={10} maxLength={1000} value={note[review.id] ?? ''} onChange={event => setNote(current => ({ ...current, [review.id]: event.target.value }))} /></label>
        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          <button className="btn btn-blue" disabled={busy === review.id} onClick={() => void decide(review.id, 'APPROVE')}>Publish reviewed listing</button>
          <button className="btn btn-ghost" disabled={busy === review.id} onClick={() => void decide(review.id, 'REJECT')}>Reject listing</button>
        </div>
      </article>;
    })}</div>}
    {message && <p className="workspace-status" role="status">{message}</p>}
  </section>;
}

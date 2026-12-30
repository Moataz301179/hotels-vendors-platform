'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, FileText, Send, X } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './vendor-workbench.module.css';

type Rfq = { id: string; productId: string | null; requestedQty: number; status: string; responseDeadline?: string | null; product: { id: string; name: string; sku: string; unitOfMeasure: string } | null };
type Quote = { id: string; rfqId: string; status: string };
type Terms = { unitPrice: string; deliveryFee: string; taxAmount: string; leadTimeDays: string; validUntil: string; notes: string };
const blankTerms: Terms = { unitPrice: '', deliveryFee: '0', taxAmount: '0', leadTimeDays: '', validUntil: '', notes: '' };
const requestLabel = (rfq: Rfq) => `RFQ-${rfq.id.slice(-8).toUpperCase()}`;
const productLabel = (rfq: Rfq) => rfq.product ? `${rfq.product.name} · ${rfq.product.sku}` : 'Matched product unavailable';

export type RfqView = { label: string; tone: 'done' | 'warn' | 'plain'; canRespond: boolean; note?: string };
const OPEN_RFQ = ['PENDING', 'QUOTED'];
/**
 * What this supplier should see for one RFQ. RFQ status alone is shared by every
 * invited vendor (QUOTED can mean a different vendor answered), so the supplier's
 * own quote decides. `quotes` is null when the quote list could not be loaded:
 * then nothing is inferred about whether this supplier responded.
 */
export function rfqView(rfq: Rfq, quotes: Quote[] | null, now: number = Date.now(), submissionBlock: string | null = null): RfqView {
  const own = quotes ? quotes.find((quote) => quote.rfqId === rfq.id) : undefined;
  if (own?.status === 'ACCEPTED') return { label: 'Awarded to you. Order created.', tone: 'done', canRespond: false };
  if (own && ['REJECTED', 'EXPIRED', 'WITHDRAWN'].includes(own.status)) return { label: `Your response: ${own.status.toLowerCase()}`, tone: 'plain', canRespond: false };
  if (!OPEN_RFQ.includes(rfq.status)) return { label: 'Closed', tone: 'plain', canRespond: false, note: own ? 'Your response was submitted.' : undefined };
  if (own) return { label: 'Response submitted', tone: 'done', canRespond: false };
  if (!quotes) return { label: 'Response status unavailable', tone: 'warn', canRespond: false, note: 'Reload to check whether you have responded.' };
  if (rfq.responseDeadline && Date.parse(rfq.responseDeadline) <= now) return { label: 'Window closed', tone: 'plain', canRespond: false };
  if (submissionBlock) return { label: 'View only', tone: 'plain', canRespond: false,
    note: SUBMIT_ERRORS[submissionBlock] ?? 'Response submission is unavailable for this account.' };
  return { label: 'Awaiting your response', tone: 'warn', canRespond: !!rfq.product, note: rfq.product ? undefined : 'No active product reference' };
}

type Failure = { status?: number; message: string };
const failureOf = (cause: unknown): Failure => ({ status: (cause as { status?: number } | null)?.status, message: cause instanceof Error ? cause.message : '' });
/** Read failures stay distinct from an empty list. */
export function loadFailureText(what: 'RFQs' | 'responses', failure: Failure): string {
  if (failure.status === 401) return 'Your session has ended. Sign in again.';
  if (failure.status === 403) return what === 'RFQs'
    ? `This account cannot view assigned RFQs${failure.message ? ` (${failure.message})` : ''}.`
    : `Response history is not available for this account${failure.message ? ` (${failure.message})` : ''}. Your RFQs above are not affected.`;
  return `Could not load ${what}. This does not mean there are none. Try Reload.`;
}
const SUBMIT_ERRORS: Record<string, string> = {
  RFQ_RESPONSE_WINDOW_CLOSED: 'The response window for this RFQ has closed.',
  QUOTE_QUANTITY_MISMATCH: 'The quantity must match the quantity requested.',
  RESOLVED_PRODUCT_EVIDENCE_REQUIRED: 'This product needs reviewed product evidence before a response can be recorded.',
  QUOTE_SUBMIT_PERMISSION_REQUIRED: 'Your account is not permitted to submit responses.',
  PROFILE_IDENTIFIERS_REQUIRED: 'Complete your commercial registration before submitting a response.',
  VERIFIED_SUPPLIER_CONTEXT_REQUIRED: 'A verified supplier account is required to submit responses.',
  TAX_ID_VERIFICATION_REQUIRED: 'Tax verification is still pending, so this response cannot be recorded yet.',
  SUPPLIER_TAX_ID_VERIFICATION_REQUIRED: 'Your organisation\'s tax verification is still pending, so this response cannot be recorded yet.',
  HOTEL_TAX_ID_VERIFICATION_REQUIRED: 'The buyer organisation\'s tax verification is still pending, so this response cannot be recorded yet.',
  UNAUTHENTICATED: 'Your session has ended. Sign in again.',
};
export function submitFailureText(failure: Failure): string {
  if (failure.status === undefined) return 'The connection failed. We cannot tell whether the response was recorded. Reload to check before trying again.';
  return SUBMIT_ERRORS[failure.message] ?? `The response was not recorded: ${failure.message || failure.status}. Reload to check before trying again.`;
}

export function SupplierConsole({ rfqId }: { rfqId?: string } = {}) {
  const [rfqs, setRfqs] = useState<Rfq[]>([]); const [quotes, setQuotes] = useState<Quote[] | null>(null); const [rfqFail, setRfqFail] = useState<Failure | null>(null); const [quoteFail, setQuoteFail] = useState<Failure | null>(null); const [active, setActive] = useState<Rfq | null>(null);
  const [submissionBlock, setSubmissionBlock] = useState<string | null>('UNKNOWN');
  const [terms, setTerms] = useState<Terms>(blankTerms); const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false); const [loading, setLoading] = useState(true);
  const load = useCallback(async () => { setLoading(true); setRfqFail(null); setQuoteFail(null); const [rfqResult, quoteResult] = await Promise.allSettled([requestJson<{ rfqs: Rfq[] }>(rfqId ? '/api/v2/rfq?rfq=' + encodeURIComponent(rfqId) : '/api/v2/rfq'), requestJson<{ quotes: Quote[]; submissionBlock?: string | null }>('/api/v2/quotes')]); if (rfqResult.status === 'fulfilled') setRfqs(rfqResult.value.rfqs); else { setRfqs([]); setRfqFail(failureOf(rfqResult.reason)); } if (quoteResult.status === 'fulfilled') {
    setQuotes(quoteResult.value.quotes);
    setSubmissionBlock(quoteResult.value.submissionBlock === undefined ? 'UNKNOWN' : quoteResult.value.submissionBlock);
  } else { setQuotes(null); setQuoteFail(failureOf(quoteResult.reason)); } setLoading(false); }, [rfqId]);
  useEffect(() => { void load(); }, [load]);
  const open = useMemo(() => rfqs.filter((rfq) => OPEN_RFQ.includes(rfq.status)), [rfqs]); const views = useMemo(() => new Map(rfqs.map((rfq) => [rfq.id, rfqView(rfq, quotes, Date.now(), submissionBlock)])), [rfqs, quotes, submissionBlock]); const awaiting = quotes ? open.filter((rfq) => views.get(rfq.id)?.label === 'Awaiting your response').length : null;
  function prepareQuote(rfq: Rfq) { setActive(rfq); setTerms(blankTerms); setMessage(''); setError(''); }
  function updateTerm(field: keyof Terms, value: string) { setTerms((current) => ({ ...current, [field]: value })); }
  async function submitQuote() { if (!active || !views.get(active.id)?.canRespond) return; const unitPrice = Number(terms.unitPrice); const deliveryFee = Number(terms.deliveryFee); const taxAmount = Number(terms.taxAmount); const leadTimeDays = terms.leadTimeDays ? Number(terms.leadTimeDays) : undefined; if (!Number.isFinite(unitPrice) || unitPrice <= 0 || !Number.isFinite(deliveryFee) || deliveryFee < 0 || !Number.isFinite(taxAmount) || taxAmount < 0 || (leadTimeDays !== undefined && (!Number.isInteger(leadTimeDays) || leadTimeDays < 1))) { setError('Enter a positive unit price and explicit delivery and tax amounts. Lead time, when supplied, must be whole days.'); return; } setBusy(true); setError(''); setMessage(''); try { await requestJson('/api/v2/quotes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rfqId: active.id, unitPrice, quantity: active.requestedQty, deliveryFee, taxAmount, leadTimeDays, validUntil: terms.validUntil || undefined, notes: terms.notes || undefined }) }); setActive(null); setMessage('Commercial response recorded against the assigned RFQ.'); await load(); } catch (cause) { setError(submitFailureText(failureOf(cause))); await load(); } finally { setBusy(false); } }
  return <div className={styles.surface}>
    <section className={styles.hero}><div><span className="eyebrow">Vendor commercial desk</span><h2>Prepare terms. Protect the response.</h2><p>Only requirements assigned to your Vendor account appear here. Buyer identity and competing commercial responses remain protected throughout the sealed RFQ process.</p></div><div className={styles.metrics} aria-label="Vendor work summary"><div className={styles.metric}><span>Open RFQs</span><strong>{rfqFail || loading ? '—' : open.length}</strong></div><div className={styles.metric}><span>Awaiting your response</span><strong>{rfqFail || loading || awaiting === null ? '—' : awaiting}</strong></div><div className={styles.metric}><span>Responses recorded</span><strong>{quotes ? quotes.length : '—'}</strong></div></div></section>
    {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error} <button className="btn btn-ghost" disabled={loading || busy} onClick={() => { setError(''); void load(); }}>Reload</button></div>}{message && <div className={styles.notice} role="status">{message}</div>}
    <section className={styles.section} aria-labelledby="vendor-rfq-title"><div className={styles.sectionHead}><div><span className="eyebrow">Assigned requirements</span><h2 id="vendor-rfq-title">RFQ response queue</h2><p>Review the matched product reference and requested quantity before providing commercial terms.</p></div></div>{loading ? <p className={styles.empty} role="status">Loading assigned requirements…</p> : rfqFail ? <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{loadFailureText('RFQs', rfqFail)} <button className="btn btn-ghost" onClick={() => void load()}>Reload</button></div> : <>{quoteFail && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">Could not check your own responses ({quoteFail.status ?? 'connection'}), so RFQ response status is not shown and responding is paused. <button className="btn btn-ghost" onClick={() => void load()}>Reload</button></div>}{rfqs.length ? <div className={styles.queue}>{rfqs.map((rfq, index) => { const view = views.get(rfq.id)!; return <article className={styles.item} key={rfq.id}><span className={styles.sequence}>{String(index + 1).padStart(2, '0')}</span><div><h3>{requestLabel(rfq)}</h3><p>{productLabel(rfq)}</p><div className={styles.meta}><span className={styles.chip}>{rfq.requestedQty} {rfq.product?.unitOfMeasure ?? 'units'} requested</span><span className={`${styles.chip} ${view.tone === 'done' ? styles.chipDone : view.tone === 'warn' ? styles.chipWarning : ''}`}>{view.label}</span>{rfq.responseDeadline && view.label === 'Awaiting your response' && <span className={styles.chip}>Respond by {new Date(rfq.responseDeadline).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span>}</div>{view.note && <p className={styles.private}>{view.note}</p>}</div>{view.canRespond && <button className={`btn btn-blue ${styles.button}`} onClick={() => prepareQuote(rfq)}>Prepare response <ArrowRight size={16} /></button>}</article>; })}</div> : <p className={styles.empty}>No RFQs are assigned to this account.</p>}</>}</section>
    {active && !loading && views.get(active.id)?.canRespond && <section className={styles.workbench} aria-labelledby="quote-workbench-title"><div><span className="eyebrow">Commercial response</span><h3 id="quote-workbench-title">{requestLabel(active)}</h3><p>Submit terms only for this assigned requirement. Once submitted, the response is audited and cannot be edited from this screen.</p><div className={styles.facts}><div className={styles.fact}><span>Matched reference</span><strong>{productLabel(active)}</strong></div><div className={styles.fact}><span>Requested quantity</span><strong>{active.requestedQty} {active.product?.unitOfMeasure ?? 'units'}</strong></div><div className={styles.fact}><span>Disclosure boundary</span><strong>Sealed to buyer workflow</strong></div></div></div><div className={styles.form}><label>Unit price · EGP<input autoFocus inputMode="decimal" min="0.01" step="0.01" type="number" value={terms.unitPrice} onChange={(event) => updateTerm('unitPrice', event.target.value)} /></label><label>Delivery fee · EGP<input inputMode="decimal" min="0" step="0.01" type="number" value={terms.deliveryFee} onChange={(event) => updateTerm('deliveryFee', event.target.value)} /></label><label>Tax amount · EGP<input inputMode="decimal" min="0" step="0.01" type="number" value={terms.taxAmount} onChange={(event) => updateTerm('taxAmount', event.target.value)} /></label><label>Lead time · days (optional)<input inputMode="numeric" min="1" step="1" type="number" value={terms.leadTimeDays} onChange={(event) => updateTerm('leadTimeDays', event.target.value)} /></label><label>Terms valid until (optional)<input type="date" value={terms.validUntil} onChange={(event) => updateTerm('validUntil', event.target.value)} /></label><label>Commercial note (optional)<input maxLength={2000} value={terms.notes} onChange={(event) => updateTerm('notes', event.target.value)} /></label><div className={styles.formActions}><button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setActive(null)}><X size={16} /> Cancel</button><button type="button" className="btn btn-blue" disabled={busy} onClick={() => void submitQuote()}><Send size={16} />{busy ? 'Recording…' : 'Submit response'}</button></div></div></section>}
    <section className={styles.section} aria-labelledby="vendor-history-title"><div className={styles.sectionHead}><div><span className="eyebrow">Response record</span><h2 id="vendor-history-title">Commercial response history</h2><p>Responses are retained against the authorized buyer workflow. This view does not expose competitor terms or buyer commercial context.</p></div><FileText size={24} aria-hidden="true" /></div><div className={`${styles.notice} ${quoteFail ? styles.noticeError : ''}`} role={quoteFail ? 'alert' : undefined}>{quoteFail ? loadFailureText('responses', quoteFail) : loading || !quotes ? 'Loading responses…' : quotes.length ? `${quotes.length} response${quotes.length === 1 ? '' : 's'} recorded for this Vendor account.` : 'No commercial responses have been recorded yet.'}</div></section>
  </div>;
}

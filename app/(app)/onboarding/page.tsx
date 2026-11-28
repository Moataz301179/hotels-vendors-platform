'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { requestJson } from '@/lib/v2-http';
import { useLanguage } from '@/lib/i18n/language-context';
import { VirtualShadow } from '@/components/onboarding/virtual-shadow';

type State = { complete: boolean; resourceComplete?: boolean; platformRole: string; status: string; pendingVerification: boolean; resources: Record<string, number>; progress?: { overallStatus?: string; authorityReceiptId?: string | null } | null };
type Receipt = { id: string; signerName: string; signedAt: string; receiptHash: string; statement: string } | null;
const KNOWN_MESSAGES = new Set(['Organization details submitted for verification.', 'An organization with this tax ID or contact identity already exists.', 'Authority sign-off recorded.']);
const ROLE_LABEL: Record<string, string> = { HOTEL: 'Hotel workspace', SUPPLIER: 'Vendor workspace', SHIPPING: 'Carrier workspace', FACTORING: 'Funder workspace', ADMIN: 'Administrator workspace' };
const labels = { name: 'Organization name', taxId: 'Tax ID', city: 'City', governorate: 'Governorate', address: 'Operating address', phone: 'Contact phone' };
const governorates = ['Alexandria', 'Aswan', 'Asyut', 'Beheira', 'Beni Suef', 'Cairo', 'Dakahlia', 'Damietta', 'Faiyum', 'Gharbia', 'Giza', 'Ismailia', 'Kafr El Sheikh', 'Luxor', 'Matrouh', 'Minya', 'Monufia', 'New Valley', 'North Sinai', 'Port Said', 'Qalyubia', 'Qena', 'Red Sea', 'Sharqia', 'Sohag', 'South Sinai', 'Suez'];

export default function Onboarding() {
  const { tx } = useLanguage();
  const known = (m: string) => (KNOWN_MESSAGES.has(m) ? tx(m) : m);
  const [state, setState] = useState<State | null>(null);
  const [form, setForm] = useState({ name: '', taxId: '', city: '', governorate: '', address: '', phone: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [signerName, setSignerName] = useState('');
  const [signerTitle, setSignerTitle] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [receipt, setReceipt] = useState<Receipt>(null);

  async function load() { return requestJson<State>('/api/v2/onboarding'); }
  async function loadReceipt() { try { const r = await requestJson<{ receipt: Receipt }>('/api/v2/onboarding/receipt'); setReceipt(r.receipt ?? null); } catch { setReceipt(null); } }
  useEffect(() => {
    let active = true;
    load().then(value => { if (active) { setState(value); if (value?.resourceComplete) void loadReceipt(); } }).catch(e => { if (active) setError(e instanceof Error ? e.message : 'Unable to load onboarding.'); });
    return () => { active = false; };
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try { await requestJson('/api/v2/onboarding', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) }); setState(await load()); await loadReceipt(); setMessage('Organization details submitted for verification.'); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Unable to submit organization details.'); }
    finally { setBusy(false); }
  }

  async function signOff(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      await requestJson('/api/v2/onboarding/authority-signoff', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ signerName, signerTitle: signerTitle || undefined, accepted }) });
      setState(await load()); await loadReceipt(); setMessage('Authority sign-off recorded.');
    } catch (e) { setMessage(e instanceof Error ? e.message : 'Unable to record sign-off.'); }
    finally { setBusy(false); }
  }

  const needsTaxId = state?.platformRole !== 'SHIPPING';
  const canContinue = Boolean(form.name.trim() && (!needsTaxId || form.taxId.trim()));
  const canSubmit = Boolean(canContinue && form.city.trim() && form.governorate);

  return <>
    <header className="workspace-page-header"><div className="workspace-page-header-copy"><div className="eyebrow">{tx('Organization profile')}</div><h1>{tx('Set up your organisation.')}</h1><p className="workspace-page-lead muted">{tx('Use two short steps to connect the right workspace. Verification follows submission; no access or financial decision is implied before that review.')}</p></div></header>
    {error ? <div className="workspace-status" role="alert">{known(error)} <button className="btn btn-ghost" onClick={() => window.location.reload()}>{tx('Retry')}</button></div> : !state ? <p role="status">{tx('Loading organization profile…')}</p> : <><VirtualShadow role={state.platformRole} /><section className="card workspace-onboarding" aria-labelledby="onboarding-title">
      <div className="eyebrow">{tx('Requested workspace')}: {tx(ROLE_LABEL[state.platformRole] ?? state.platformRole)}</div>
      {state.complete ? <><h2 id="onboarding-title">{tx('Profile connected')}</h2><p className="muted">{tx('Your organization details and authority sign-off are recorded.')}</p>{receipt ? <div className="workspace-status" role="status"><strong>{tx('Authority receipt')}</strong><div>{tx('Signer')}: {receipt.signerName}</div><div>{tx('Signed')}: {new Date(receipt.signedAt).toLocaleString()}</div><div>{tx('Hash')}: <code>{receipt.receiptHash.slice(0, 16)}…</code></div></div> : null}<Link href="/dashboard" className="btn btn-blue">{tx('Continue to workspace')}</Link></> : state.resourceComplete ? <><h2 id="onboarding-title">{tx('Review & Sign')}</h2><p className="muted">{tx('Organization details are recorded. Authority sign-off is required before active eligibility is granted.')}</p><form onSubmit={signOff} className="workspace-form workspace-form-single"><label>{tx('Authorized signer name')}<input required maxLength={120} value={signerName} onChange={e => setSignerName(e.target.value)} placeholder={tx('Full legal name')} /></label><label>{tx('Title / role')} <span className="muted">{tx('(optional)')}</span><input maxLength={120} value={signerTitle} onChange={e => setSignerTitle(e.target.value)} placeholder={tx('Owner, GM, Procurement Lead')} /></label><label className="flex gap-2 items-start"><input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} /><span className="text-sm muted">{tx('I confirm I am authorized to act for this organization and accept the onboarding authority terms.')}</span></label><div className="workspace-form-actions"><button className="btn btn-blue" disabled={busy || !accepted || signerName.trim().length < 2}>{busy ? tx('Recording…') : tx('Sign & activate eligibility')}</button></div></form>{receipt ? <div className="workspace-status" role="status"><strong>{tx('Latest authority receipt')}</strong><div>{receipt.signerName} — {new Date(receipt.signedAt).toLocaleString()}</div><div><code>{receipt.receiptHash}</code></div></div> : null}</> : <><h2 id="onboarding-title">{tx('Tell us only what the operating record needs.')}</h2><div className="workspace-stepper" aria-label={tx('Organization setup progress')}><span className={step === 1 ? 'active' : ''}>{tx('1. Organisation')}</span><span className={step === 2 ? 'active' : ''}>{tx('2. Location')}</span></div><form onSubmit={save}>{step === 1 ? <div className="workspace-form workspace-form-single"><label>{tx(labels.name)}<input required autoComplete="organization" maxLength={160} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={tx('Your legal or operating name')} /></label>{needsTaxId && <label>{tx(labels.taxId)}<input required inputMode="numeric" autoComplete="off" maxLength={80} value={form.taxId} onChange={e => setForm({ ...form, taxId: e.target.value })} placeholder={tx('Tax registration number')} /></label>}<div className="workspace-form-actions"><button type="button" className="btn btn-blue" disabled={!canContinue} onClick={() => setStep(2)}>{tx('Continue to location')}</button></div></div> : <div className="workspace-form workspace-form-single"><label>{tx(labels.governorate)}<select required value={form.governorate} onChange={e => setForm({ ...form, governorate: e.target.value })}><option value="">{tx('Choose governorate')}</option>{governorates.map(governorate => <option key={governorate} value={governorate}>{tx(governorate)}</option>)}</select></label><label>{tx(labels.city)}<input required autoComplete="address-level2" maxLength={100} value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder={tx('City or operating area')} /></label><label>{tx(labels.address)} <span className="muted">{tx('(optional)')}</span><input autoComplete="street-address" maxLength={300} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder={tx('Street address')} /></label><label>{tx(labels.phone)} <span className="muted">{tx('(optional)')}</span><input autoComplete="tel" inputMode="tel" maxLength={50} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder={tx('Main operating contact')} /></label><div className="workspace-form-actions"><button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>{tx('Back')}</button><button className="btn btn-blue" disabled={busy || !canSubmit}>{busy ? tx('Submitting…') : tx('Submit for verification')}</button></div></div>}</form></>}
      {message && <p className="workspace-status" role="status">{known(message)}</p>}
    </section></>}
  </>;
}

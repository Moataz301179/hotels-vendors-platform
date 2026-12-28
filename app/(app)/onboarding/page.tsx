'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { requestJson } from '@/lib/v2-http';
import { useLanguage } from '@/lib/i18n/language-context';
import { VirtualShadow } from '@/components/onboarding/virtual-shadow';
import { HotelReadinessStep } from '@/components/v2/hotel-readiness-step';
import { OlivCreditLineStep } from '@/components/v2/oliv-credit-line-step';

type State = { complete: boolean; platformRole: string; status: string; pendingVerification: boolean; resources: Record<string, number> };
const KNOWN_MESSAGES = new Set(['Organization details submitted for verification.', 'An organization with this tax ID or contact identity already exists.']);
const ROLE_LABEL: Record<string, string> = { HOTEL: 'Hotel workspace', SUPPLIER: 'Vendor workspace', SHIPPING: 'Carrier workspace', FACTORING: 'Funder workspace', ADMIN: 'Administrator workspace' };
const labels = { name: 'Organization name', taxId: 'Tax ID', city: 'City', governorate: 'Governorate', address: 'Operating address', phone: 'Contact phone', cr: 'Commercial Registration (CR)', uuid: 'Tax UUID (ETA)' };
const governorates = ['Alexandria', 'Aswan', 'Asyut', 'Beheira', 'Beni Suef', 'Cairo', 'Dakahlia', 'Damietta', 'Faiyum', 'Gharbia', 'Giza', 'Ismailia', 'Kafr El Sheikh', 'Luxor', 'Matrouh', 'Minya', 'Monufia', 'New Valley', 'North Sinai', 'Port Said', 'Qalyubia', 'Qena', 'Red Sea', 'Sharqia', 'Sohag', 'South Sinai', 'Suez'];

type FormStep = 'org' | 'cr' | 'oliv';

export default function Onboarding() {
  const { tx } = useLanguage();
  const known = (m: string) => (KNOWN_MESSAGES.has(m) ? tx(m) : m);
  const [state, setState] = useState<State | null>(null);
  const [form, setForm] = useState({ name: '', taxId: '', city: '', governorate: '', address: '', phone: '', cr: '', uuid: '', propertyName: '', roomCount: '' });
  const [step, setStep] = useState<FormStep>('org');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const step1Active = step === 'org';
  const step2Active = step === 'cr';
  const step3Active = step === 'oliv';

  async function load() { return requestJson<State>('/api/v2/onboarding'); }
  useEffect(() => {
    let active = true;
    load().then(value => { if (active) setState(value); }).catch(e => { if (active) setError(e instanceof Error ? e.message : 'Unable to load onboarding.'); });
    return () => { active = false; };
  }, []);

  async function saveOrg() {
    setBusy(true); setMessage(''); setError('');
    try {
      const rooms = form.roomCount.trim() === '' ? undefined : Number(form.roomCount);
      if (rooms !== undefined && (!Number.isInteger(rooms) || rooms < 1 || rooms > 20_000)) {
        setError('Rooms must be a whole number between 1 and 20,000.');
        return;
      }
      await requestJson('/api/v2/onboarding', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.name, taxId: form.taxId, city: form.city, governorate: form.governorate, address: form.address, phone: form.phone,
          ...(state?.platformRole === 'HOTEL' ? { propertyName: form.propertyName || undefined, roomCount: rooms } : {}),
        }),
      });
      setState(await load());
      setMessage('Organization details submitted for verification.');
      setStep('cr');
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to submit organization details.'); }
    finally { setBusy(false); }
  }

  async function saveCrUuid() {
    setBusy(true); setMessage(''); setError('');
    try {
      await requestJson('/api/v2/onboarding/cr-uuid', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cr: form.cr, uuid: form.uuid }) });
      setMessage('CR and UUID recorded.');
      setStep('oliv');
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to record CR and UUID.'); }
    finally { setBusy(false); }
  }

  const needsTaxId = state?.platformRole !== 'SHIPPING';
  const canContinue = Boolean(form.name.trim() && (!needsTaxId || form.taxId.trim()) && form.city.trim() && form.governorate);

  return (
    <>
      <header className="workspace-page-header">
        <div className="workspace-page-header-copy">
          <div className="eyebrow">{tx('Organization profile')}</div>
          <h1>{tx('Set up your organisation.')}</h1>
          <p className="workspace-page-lead muted">{tx('Use short steps to connect the right workspace. Verification follows submission; no access or financial decision is implied before that review.')}</p>
        </div>
      </header>
      {error
        ? (<div className="workspace-status" role="alert">
          {known(error)} <button className="btn btn-ghost" onClick={() => window.location.reload()}>{tx('Retry')}</button>
        </div>)
        : !state
          ? (<p role="status">{tx('Loading organization profile…')}</p>)
          : (
            <>
              <VirtualShadow role={state.platformRole} />
              <section className="card workspace-onboarding" aria-labelledby="onboarding-title">
                <div className="eyebrow">{tx('Requested workspace')}: {tx(ROLE_LABEL[state.platformRole] ?? state.platformRole)}</div>
                {state.complete && state.pendingVerification
                  ? (
                    <>
                      <h2 id="onboarding-title">{tx('Application submitted')}</h2>
                      <p className="muted">{tx('Your organisation profile is recorded, but a HOTELSVENDORS administrator must verify it before workspace actions are enabled.')}</p>
                      <p className="workspace-status" role="status">{tx('Status: pending verification')}</p>
                    </>
                  )
                  : state.complete
                    ? (
                      <>
                        <h2 id="onboarding-title">{tx('Profile connected')}</h2>
                        <p className="muted">{tx('Your organisation profile is connected to this workspace.')}</p>
                        <Link href="/dashboard" className="btn btn-blue">{tx('Continue to workspace')}</Link>
                      </>
                    )
                    : (
                      <>
                        {step === 'org'
                          ? (
                            <>
                              <h2 id="onboarding-title">{tx('Tell us only what the operating record needs.')}</h2>
                              <div className="workspace-stepper" aria-label={tx('Organization setup progress')}>
                                <span className={step1Active ? 'active' : ''}>{tx('1. Organisation')}</span>
                                <span className={step2Active ? 'active' : ''}>{tx('2. CR & UUID')}</span>
                                <span className={step3Active ? 'active' : ''}>{tx('3. Credit line')}</span>
                              </div>
                              <form onSubmit={(e) => { e.preventDefault(); void saveOrg(); }}>
                                <div className="workspace-form workspace-form-single">
                                  <label>{tx(labels.name)}<input required autoComplete="organization" maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={tx('Your legal or operating name')} /></label>
                                  {needsTaxId
                                    ? (
                                      <label>{tx(labels.taxId)}<input required inputMode="numeric" autoComplete="off" maxLength={80} value={form.taxId} onChange={(e) => setForm({ ...form, taxId: e.target.value })} placeholder={tx('Tax registration number')} /></label>
                                    )
                                    : null}
                                  <label>{tx(labels.city)}<input required autoComplete="address-level2" maxLength={100} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder={tx('City')} /></label>
                                  <label>{tx(labels.governorate)}<select required value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })}><option value="">{tx('Select governorate')}</option>{governorates.map((governorate) => (<option key={governorate} value={governorate}>{governorate}</option>))}</select></label>
                                  <label>{tx(labels.address)}<input maxLength={300} autoComplete="street-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder={tx('Street and building')} /></label>
                                  <label>{tx(labels.phone)}<input maxLength={50} inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={tx('Contact phone')} /></label>
                                  {state.platformRole === 'HOTEL'
                                    ? (
                                      <>
                                        <label>{tx('Property name (optional)')}<input maxLength={160} value={form.propertyName} onChange={(e) => setForm({ ...form, propertyName: e.target.value })} placeholder={tx('Defaults to the organisation name')} /></label>
                                        <label>{tx('Rooms (optional)')}<input type="number" inputMode="numeric" min={1} max={20000} value={form.roomCount} onChange={(e) => setForm({ ...form, roomCount: e.target.value })} placeholder={tx('Number of rooms')} /></label>
                                      </>
                                    )
                                    : null}
                                  <div className="workspace-form-actions"><button type="button" className="btn btn-blue" disabled={!canContinue || busy} onClick={saveOrg}>{busy ? tx('Saving…') : tx('Continue')}</button></div>
                                </div>
                              </form>
                              {state.platformRole === 'HOTEL' && state.complete
                                ? <HotelReadinessStep />
                                : null}
                            </>
                          )
                          : step === 'cr'
                            ? (
                              <>
                                <h2 id="onboarding-title">{tx('Tax registration identifiers')}</h2>
                                <p className="muted">{tx('Provide your Commercial Registration number and ETA tax UUID so invoices can be issued and verified.')}</p>
                                <div className="workspace-stepper" aria-label={tx('Organization setup progress')}>
                                  <span className={step1Active ? 'active' : ''}>{tx('1. Organisation')}</span>
                                  <span className={step2Active ? 'active' : ''}>{tx('2. CR & UUID')}</span>
                                  <span className={step3Active ? 'active' : ''}>{tx('3. Credit line')}</span>
                                </div>
                                <form onSubmit={(e) => { e.preventDefault(); void saveCrUuid(); }}>
                                  <div className="workspace-form workspace-form-single">
                                    <label>{tx(labels.cr)}<input required autoComplete="off" maxLength={100} value={form.cr} onChange={(e) => setForm({ ...form, cr: e.target.value })} placeholder={tx('Commercial registration number')} /></label>
                                    <label>{tx(labels.uuid)}<input required autoComplete="off" maxLength={100} value={form.uuid} onChange={(e) => setForm({ ...form, uuid: e.target.value })} placeholder={tx('ETA tax UUID')} /></label>
                                    <div className="workspace-form-actions"><button type="button" className="btn btn-ghost" onClick={() => setStep('org')}>{tx('Back')}</button><button className="btn btn-blue" disabled={busy || !form.cr.trim() || !form.uuid.trim()} onClick={saveCrUuid}>{busy ? tx('Recording…') : tx('Continue to credit line')}</button></div>
                                  </div>
                                </form>
                                {message
                                  ? (<p className="workspace-status" role="status">{known(message)}</p>)
                                  : null}
                              </>
                            )
                            : step === 'oliv'
                              ? (<OlivCreditLineStep role={state.platformRole as 'HOTEL' | 'SUPPLIER'} onComplete={() => setMessage(tx('Credit line step recorded. Your workspace is ready.'))} />)
                              : null}
                        {message && step !== 'cr'
                          ? (<p className="workspace-status" role="status">{known(message)}</p>)
                          : null}
                      </>
                    )}
              </section>
              {state.platformRole === 'HOTEL' && state.complete
                ? <HotelReadinessStep />
                : null}
            </>
          )}
    </>
  );
}

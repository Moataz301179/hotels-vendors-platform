'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Lock,
  MinusCircle,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import {
  GATES,
  STATUS_COPY,
  assertMemberFacingCopy,
  type Verdict,
} from '@/lib/funding/readiness-wizard';
import styles from './readiness-wizard.module.css';

/* ── Wire types ─────────────────────────────────────────────────── */

type Route = 'PURCHASE_FINANCING' | 'SALES_FINANCING';

type GateView = { id: string; met: boolean; indeterminate: boolean; reason: string };

type Check = {
  id: string;
  route: string;
  verdict: string;
  verdictCopy: { label: string; body: string };
  status: string;
  statusLabel: string;
  handedOffAt: string | null;
  memberConfirmedAt: string | null;
  resultStatus: string | null;
  resultNote: string | null;
  verifiedOnboardingAt: string | null;
  evidenceClass: string;
  createdAt: string;
  updatedAt: string;
};

type Credential = {
  apiKeyAvailable: boolean;
  verifiedOnboardings: number;
  required: number;
  nextAction: string;
};

type Handoff = {
  name: string;
  destination: string;
  appStoreUrl: string | null;
  playStoreUrl: string | null;
  route: Route;
  handoffToken: string;
  credentialGateSatisfied: boolean;
  verifiedOnboardings: number;
};

type Index = {
  checks: Check[];
  credential: Credential;
  funderNamed: boolean;
  checklistVersion: string;
  decisionBoundary: string;
  contact: { email: string; name: string; organisation: string | null };
};

type VerdictResponse = {
  check: Check;
  gates: GateView[];
  verdictCopy: { label: string; body: string };
};

type Step = 'intro' | 'consent' | 'gates' | 'verdict' | 'handoff';

const STEPS: Array<{ id: Step; label: string }> = [
  { id: 'intro', label: 'What this is' },
  { id: 'consent', label: 'Consent' },
  { id: 'gates', label: 'Published criteria' },
  { id: 'verdict', label: 'Readiness' },
  { id: 'handoff', label: 'Continue' },
];

/** Route framing. Generic: the funder is never named before handoff. */
const ROUTE_COPY: Record<Route, { eyebrow: string; title: string; body: string; terms: string[] }> = {
  PURCHASE_FINANCING: {
    eyebrow: 'Purchase financing',
    title: 'Finance what your hotel buys',
    body: 'Purchase financing lets a hotel settle supplier invoices on agreed terms while a licensed funder advances against them. You apply; the funder assesses the application and each invoice.',
    terms: [
      'The hotel is the applicant.',
      'Terms run up to 6 months on the published programme.',
      'The funder decides the limit, the pricing and which invoices qualify.',
    ],
  },
  SALES_FINANCING: {
    eyebrow: 'Sales financing',
    title: 'Get paid sooner on invoices you have issued',
    body: 'Sales financing advances against invoices your customer has already ordered from you, so cash arrives before your customer settles. You apply; the funder assesses the application and each invoice.',
    terms: [
      'The supplier is the applicant.',
      'The licensed funder sets the payout target after assessment; repayment runs up to 90 days.',
      'The funder decides the limit, the pricing and which invoices qualify.',
    ],
  },
};

/** Never collected by HotelsVendors, at any stage. */
const NEVER_COLLECTED = [
  'Cheque images',
  'Bank account details',
  'ETA tokens, OTPs or portal passwords',
  'Any funder account credentials',
];

const ACTIVATION_DOCS = [
  'Tax identification number',
  'Tax registration certificate',
  'Commercial gazette entry and any amendments',
  'Establishment contract, where the funder requires it',
  'Proof of signing authority',
];

/* ── Component ──────────────────────────────────────────────────── */

export function ReadinessWizard({ role }: { role: 'HOTEL' | 'SUPPLIER' | 'ADMIN' }) {
  const route: Route = role === 'SUPPLIER' ? 'SALES_FINANCING' : 'PURCHASE_FINANCING';
  const copy = ROUTE_COPY[route];

  const [index, setIndex] = useState<Index | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [step, setStep] = useState<Step>('intro');
  const [busy, setBusy] = useState(false);

  // Consent
  const [consented, setConsented] = useState(false);

  // Four published gates
  const [egyptianBusiness, setEgyptianBusiness] = useState<boolean | null>(null);
  const [etaEnrolled, setEtaEnrolled] = useState<boolean | null>(null);
  const [firstInvoiceAt, setFirstInvoiceAt] = useState('');
  const [firstInvoiceUnknown, setFirstInvoiceUnknown] = useState(false);
  const [salesT12M, setSalesT12M] = useState('');
  const [salesUnknown, setSalesUnknown] = useState(false);

  // Result of the last evaluation
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [verdictCopy, setVerdictCopy] = useState<{ label: string; body: string } | null>(null);
  const [gates, setGates] = useState<GateView[]>([]);
  const [activeCheckId, setActiveCheckId] = useState<string | null>(null);

  // Handoff
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [confirmedApp, setConfirmedApp] = useState(false);
  const [memberReference, setMemberReference] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await requestJson<Index>('/api/v2/funding/readiness');
      setIndex(data);
      // Resume where a previous run left off.
      const open = data.checks.find((check) => check.status !== 'CLOSED');
      if (open) {
        setActiveCheckId(open.id);
        if (open.status === 'HANDED_OFF' || open.status === 'MEMBER_CONFIRMED_APP' || open.status === 'RESULT_RECORDED') {
          setVerdict(open.verdict as Verdict);
          setVerdictCopy(open.verdictCopy);
          setStep('handoff');
        } else if (open.status === 'CONSENTED') {
          setConsented(true);
          setStep('gates');
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load the checklist.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const gatesComplete =
    egyptianBusiness !== null &&
    etaEnrolled !== null &&
    (firstInvoiceUnknown || firstInvoiceAt.length > 0) &&
    (salesUnknown || salesT12M.length > 0);

  const stepPosition = STEPS.findIndex((entry) => entry.id === step);

  function fail(cause: unknown, fallback: string) {
    setError(cause instanceof Error ? cause.message : fallback);
    setBusy(false);
  }

  async function submitConsent(event: FormEvent) {
    event.preventDefault();
    if (!consented) return;
    // A first run has no checklist record yet: the record is created when the
    // four published answers are submitted. Advance, then record the consent
    // against the new record before any verdict is shown.
    if (!activeCheckId) {
      setStep('gates');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await requestJson<{ status: string }>('/api/v2/funding/readiness', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: activeCheckId, action: 'CONSENT' }),
      });
      setStep('gates');
    } catch (cause) {
      fail(cause, 'Unable to record your consent.');
    } finally {
      setBusy(false);
    }
  }

  async function submitGates(event: FormEvent) {
    event.preventDefault();
    if (!gatesComplete) return;
    setBusy(true);
    setError('');
    try {
      const payload = {
        route,
        answers: {
          egyptianBusiness: egyptianBusiness === true,
          etaEnrolled: etaEnrolled === true,
          etaFirstInvoiceAt: firstInvoiceUnknown ? null : firstInvoiceAt || null,
          etaSalesT12M: salesUnknown ? null : Number(salesT12M),
        },
      };
      const result = await requestJson<VerdictResponse>('/api/v2/funding/readiness', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setActiveCheckId(result.check.id);
      // The record did not exist when consent was given on a first run, so it
      // is recorded here, before the verdict is shown or a handoff is asked.
      if (consented) {
        await requestJson<{ status: string }>('/api/v2/funding/readiness', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: result.check.id, action: 'CONSENT' }),
        });
      }
      setVerdict(result.check.verdict as Verdict);
      setVerdictCopy(result.verdictCopy);
      setGates(result.gates);
      setStep('verdict');
    } catch (cause) {
      fail(cause, 'Unable to record your answers.');
    } finally {
      setBusy(false);
    }
  }

  async function requestHandoff() {
    if (!activeCheckId) return;
    setBusy(true);
    setError('');
    try {
      const result = await requestJson<{ handoff: Handoff; notice: string }>('/api/v2/funding/readiness', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: activeCheckId, action: 'HANDOFF' }),
      });
      setHandoff(result.handoff);
      setStep('handoff');
      void load();
    } catch (cause) {
      fail(cause, 'Unable to prepare the handoff.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmApp(event: FormEvent) {
    event.preventDefault();
    if (!activeCheckId) return;
    setBusy(true);
    setError('');
    try {
      await requestJson('/api/v2/funding/readiness', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          id: activeCheckId,
          action: 'MEMBER_CONFIRMED_APP',
          memberReference: memberReference || undefined,
        }),
      });
      setConfirmedApp(true);
      void load();
    } catch (cause) {
      fail(cause, 'Unable to record your confirmation.');
    } finally {
      setBusy(false);
    }
  }

  const openCheck = useMemo(
    () => index?.checks.find((check) => check.id === activeCheckId) ?? null,
    [index, activeCheckId],
  );

  if (loading) {
    return <p className="workspace-empty" role="status">Loading the readiness checklist…</p>;
  }

  return (
    <div className={styles.wizard}>
      <ol className={styles.rail} aria-label="Checklist progress">
        {STEPS.map((entry, position) => (
          <li
            key={entry.id}
            data-state={position < stepPosition ? 'done' : position === stepPosition ? 'current' : 'ahead'}
            aria-current={position === stepPosition ? 'step' : undefined}
          >
            {entry.label}
          </li>
        ))}
      </ol>

      {error ? (
        <div className={styles.error} role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {step === 'intro' ? (
        <section className={styles.panel} aria-labelledby="readiness-intro">
          <span className="eyebrow">{copy.eyebrow}</span>
          <h2 id="readiness-intro">{copy.title}</h2>
          <p className={styles.lede}>{copy.body}</p>

          <ul className={styles.docs}>
            {copy.terms.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>

          <div className={styles.notice}>
            <Info size={16} aria-hidden="true" />
            <span>
              HotelsVendors does not lend, fund, underwrite, guarantee or settle. We run this checklist and
              route you to a licensed funder, which makes every decision on your application.
            </span>
          </div>

          <div className={styles.actions}>
            <button
              className="btn btn-blue"
              onClick={() => setStep(index?.checks.some((c) => c.status === 'CONSENTED') ? 'gates' : 'consent')}
            >
              Start the checklist <ArrowRight aria-hidden="true" />
            </button>
            <span className={styles.spacer} />
            <Link href="/funding" className="btn btn-ghost">
              Funding records
            </Link>
          </div>
        </section>
      ) : null}

      {step === 'consent' ? (
        <section className={styles.panel} aria-labelledby="readiness-consent">
          <span className="eyebrow">Step two</span>
          <h2 id="readiness-consent">What we share, and what we never ask for</h2>
          <p className={styles.lede}>
            Before you answer anything, here is exactly how your answers are used. Nothing is sent to anyone
            until you ask us to make the introduction.
          </p>

          <ul className={styles.shares}>
            <li>
              <strong>
                <ShieldCheck size={14} aria-hidden="true" /> Shared if you continue
              </strong>
              <p>
                Your registration country, your enrolment on the e-invoicing platform, your first invoice date
                on that platform, and your platform-recorded sales for the last 12 months.
              </p>
            </li>
            <li data-kind="never">
              <strong>
                <Lock size={14} aria-hidden="true" /> Never collected here
              </strong>
              <p>{NEVER_COLLECTED.join(' · ')}.</p>
            </li>
          </ul>

          <form onSubmit={submitConsent}>
            <div className={styles.consentRow}>
              <input
                id="readiness-consent-check"
                type="checkbox"
                checked={consented}
                onChange={(event) => setConsented(event.target.checked)}
              />
              <label htmlFor="readiness-consent-check">
                I agree that HotelsVendors may record these four answers and, if I ask, share them with a
                licensed funder for the purpose of an introduction. I understand HotelsVendors is not the
                funder and makes no credit decision.{' '}
                <Link href="/privacy">Privacy notice</Link>
              </label>
            </div>

            <div className={styles.actions} style={{ marginTop: 18 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setStep('intro')}>
                <ArrowLeft aria-hidden="true" /> Back
              </button>
              <button className="btn btn-blue" disabled={!consented || busy}>
                {busy ? 'Recording…' : 'Agree and continue'} <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {step === 'gates' ? (
        <section className={styles.panel} aria-labelledby="readiness-gates">
          <span className="eyebrow">Step three</span>
          <h2 id="readiness-gates">The funder&apos;s published application criteria</h2>
          <p className={styles.lede}>
            These four criteria are published by the licensed funder. Answer them for your own organisation.
            Your answers stay here until you ask for the introduction.
          </p>

          <form onSubmit={submitGates}>
            <div className={styles.gates}>
              <fieldset className={styles.gate} style={{ border: 0, padding: '18px 0', margin: 0 }}>
                <legend className={styles.gateIndex} style={{ padding: 0 }}>
                  <span>Criterion 1</span>
                </legend>
                <p className={styles.gateQuestion}>{GATES[0].question}</p>
                <p className={styles.gateHelp}>{GATES[0].help}</p>
                <div className={styles.choice}>
                  <button type="button" aria-pressed={egyptianBusiness === true} onClick={() => setEgyptianBusiness(true)}>
                    Yes
                  </button>
                  <button type="button" aria-pressed={egyptianBusiness === false} onClick={() => setEgyptianBusiness(false)}>
                    No
                  </button>
                </div>
              </fieldset>

              <fieldset className={styles.gate} style={{ border: 0, padding: '18px 0', margin: 0 }}>
                <legend className={styles.gateIndex} style={{ padding: 0 }}>
                  <span>Criterion 2</span>
                </legend>
                <p className={styles.gateQuestion}>{GATES[1].question}</p>
                <p className={styles.gateHelp}>{GATES[1].help}</p>
                <div className={styles.choice}>
                  <button type="button" aria-pressed={etaEnrolled === true} onClick={() => setEtaEnrolled(true)}>
                    Yes
                  </button>
                  <button type="button" aria-pressed={etaEnrolled === false} onClick={() => setEtaEnrolled(false)}>
                    No
                  </button>
                </div>
              </fieldset>

              <fieldset className={styles.gate} style={{ border: 0, padding: '18px 0', margin: 0 }}>
                <legend className={styles.gateIndex} style={{ padding: 0 }}>
                  <span>Criterion 3</span>
                </legend>
                <p className={styles.gateQuestion}>{GATES[2].question}</p>
                <p className={styles.gateHelp}>{GATES[2].help}</p>
                <div className={styles.choice} style={{ marginBottom: firstInvoiceUnknown ? 0 : 10 }}>
                  <button
                    type="button"
                    aria-pressed={firstInvoiceUnknown}
                    onClick={() => {
                      setFirstInvoiceUnknown(true);
                      setFirstInvoiceAt('');
                    }}
                  >
                    I&apos;m not sure
                  </button>
                </div>
                {!firstInvoiceUnknown ? (
                  <div className={styles.field}>
                    <label htmlFor="readiness-first-invoice">First invoice date on the platform</label>
                    <input
                      id="readiness-first-invoice"
                      type="date"
                      value={firstInvoiceAt}
                      onChange={(event) => setFirstInvoiceAt(event.target.value)}
                    />
                    <small>If you are unsure, choose &ldquo;I&apos;m not sure&rdquo; — that routes to review rather than a pass.</small>
                  </div>
                ) : null}
              </fieldset>

              <fieldset className={styles.gate} style={{ border: 0, padding: '18px 0', margin: 0 }}>
                <legend className={styles.gateIndex} style={{ padding: 0 }}>
                  <span>Criterion 4</span>
                </legend>
                <p className={styles.gateQuestion}>{GATES[3].question}</p>
                <p className={styles.gateHelp}>{GATES[3].help}</p>
                <div className={styles.choice} style={{ marginBottom: salesUnknown ? 0 : 10 }}>
                  <button
                    type="button"
                    aria-pressed={salesUnknown}
                    onClick={() => {
                      setSalesUnknown(true);
                      setSalesT12M('');
                    }}
                  >
                    I&apos;m not sure
                  </button>
                </div>
                {!salesUnknown ? (
                  <div className={styles.field}>
                    <label htmlFor="readiness-sales">Platform-recorded sales, last 12 months (EGP)</label>
                    <input
                      id="readiness-sales"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1000}
                      placeholder="5000000"
                      value={salesT12M}
                      onChange={(event) => setSalesT12M(event.target.value)}
                    />
                    <small>Only sales recorded on the e-invoicing platform count. HotelsVendors activity does not.</small>
                  </div>
                ) : null}
              </fieldset>
            </div>

            <div className={styles.actions} style={{ marginTop: 18 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setStep('consent')}>
                <ArrowLeft aria-hidden="true" /> Back
              </button>
              <button className="btn btn-blue" disabled={!gatesComplete || busy}>
                {busy ? 'Recording…' : 'See my readiness'} <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {step === 'verdict' && verdict && verdictCopy ? (
        <section className={styles.panel} aria-labelledby="readiness-verdict">
          <span className="eyebrow">Step four</span>
          <h2 id="readiness-verdict">Your readiness</h2>

          <div className={styles.verdict} data-verdict={verdict}>
            <span className={styles.verdictLabel}>
              {verdict === 'READY_TO_APPLY' ? (
                <CheckCircle2 size={19} aria-hidden="true" />
              ) : verdict === 'NOT_YET' ? (
                <XCircle size={19} aria-hidden="true" />
              ) : (
                <AlertTriangle size={19} aria-hidden="true" />
              )}
              {assertMemberFacingCopy(verdictCopy.label)}
            </span>
            <p className={styles.verdictBody}>{assertMemberFacingCopy(verdictCopy.body)}</p>
          </div>

          <ul className={styles.gateResults}>
            {gates.map((gate) => (
              <li key={gate.id} data-met={gate.met ? 'true' : gate.indeterminate ? 'false' : 'fail'}>
                {gate.met ? (
                  <CheckCircle2 size={16} aria-hidden="true" />
                ) : gate.indeterminate ? (
                  <MinusCircle size={16} aria-hidden="true" />
                ) : (
                  <XCircle size={16} aria-hidden="true" />
                )}
                <span>
                  <b>{GATES.find((entry) => entry.id === gate.id)?.question ?? gate.id}</b>
                  <span>{gate.reason}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className={styles.notice}>
            <Info size={16} aria-hidden="true" />
            <span>
              This is a readiness check against published criteria. It is not an approval, an offer, a limit or
              a guarantee. No application has been sent anywhere yet.
            </span>
          </div>

          <div className={styles.actions}>
            <button type="button" className="btn btn-ghost" onClick={() => setStep('gates')}>
              <ArrowLeft aria-hidden="true" /> Change an answer
            </button>
            <span className={styles.spacer} />
            {verdict === 'READY_TO_APPLY' ? (
              <button className="btn btn-blue" onClick={() => void requestHandoff()} disabled={busy}>
                {busy ? 'Preparing…' : 'Continue to the introduction'} <ArrowRight aria-hidden="true" />
              </button>
            ) : (
              <button className="btn btn-ghost" onClick={() => setStep('intro')}>
                Close this checklist
              </button>
            )}
          </div>
        </section>
      ) : null}

      {step === 'handoff' ? (
        <section className={styles.panel} aria-labelledby="readiness-handoff">
          <span className="eyebrow">Step five</span>
          <h2 id="readiness-handoff">Continue with the licensed funder</h2>

          {handoff ? (
            <div className={styles.handoff}>
              <p className={styles.handoffName}>{assertMemberFacingCopy(handoff.name)}</p>
              <p>
                You are leaving HotelsVendors to continue in {handoff.name}&apos;s own application. Your
                application, documents, contract and any funding decision are handled by {handoff.name} alone.
              </p>
              <div className={styles.storeLinks}>
                <a href={handoff.destination} target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={15} aria-hidden="true" /> Open the application
                </a>
                {handoff.appStoreUrl ? (
                  <a href={handoff.appStoreUrl} target="_blank" rel="noopener noreferrer">
                    <Smartphone size={15} aria-hidden="true" /> App Store
                  </a>
                ) : (
                  <span>
                    <Smartphone size={15} aria-hidden="true" /> App Store link pending verification
                  </span>
                )}
                {handoff.playStoreUrl ? (
                  <a href={handoff.playStoreUrl} target="_blank" rel="noopener noreferrer">
                    <Smartphone size={15} aria-hidden="true" /> Google Play
                  </a>
                ) : (
                  <span>
                    <Smartphone size={15} aria-hidden="true" /> Google Play link pending verification
                  </span>
                )}
              </div>
            </div>
          ) : openCheck && openCheck.status !== 'CHECKLIST_STARTED' ? (
            <div className={styles.handoff}>
              <p>
                An introduction has already been made. Continue in the funder&apos;s own application, then come
                back and confirm below so we can track it.
              </p>
            </div>
          ) : (
            <div className={styles.notice}>
              <Info size={16} aria-hidden="true" />
              <span>The introduction is prepared on the previous step. No application has been sent.</span>
            </div>
          )}

          <div>
            <span className="eyebrow">What the funder will ask for at activation</span>
            <p className={styles.lede} style={{ marginTop: 8 }}>
              HotelsVendors never collects these. The funder requests them directly in its own application
              when your file reaches activation.
            </p>
            <ul className={styles.docs} style={{ marginTop: 12 }}>
              {ACTIVATION_DOCS.map((doc) => (
                <li key={doc}>{doc}</li>
              ))}
            </ul>
          </div>

          {index ? (
            <div>
              <span className="eyebrow">On file at HotelsVendors</span>
              <ul className={styles.ledger} style={{ marginTop: 8 }}>
                <li>
                  <span>
                    <b>Contact</b>
                    <span>
                      {index.contact.name}
                      {index.contact.organisation ? ` · ${index.contact.organisation}` : ''} ·{' '}
                      {index.contact.email}
                    </span>
                  </span>
                </li>
                <li>
                  <span>
                    <b>Checklist status</b>
                    <span>{openCheck ? STATUS_COPY[openCheck.status] ?? openCheck.status : 'Not started'}</span>
                  </span>
                  <time>{openCheck ? new Date(openCheck.updatedAt).toLocaleDateString('en-GB') : '—'}</time>
                </li>
              </ul>
            </div>
          ) : null}

          {openCheck && openCheck.status === 'HANDED_OFF' && !confirmedApp ? (
            <form onSubmit={confirmApp} className={styles.panel} style={{ padding: 20, gap: 14 }}>
              <div>
                <span className="eyebrow">Your step</span>
                <h3 style={{ margin: '6px 0 0', fontSize: 16 }}>Confirm you continued in the funder&apos;s app</h3>
                <p className={styles.lede} style={{ marginTop: 6 }}>
                  We record this as your own confirmation. We cannot see the funder&apos;s decision, and a
                  blank field is never a decision.
                </p>
              </div>
              <div className={styles.field}>
                <label htmlFor="readiness-reference">
                  Reference shown in the funder&apos;s app <span className="muted">(optional)</span>
                </label>
                <input
                  id="readiness-reference"
                  maxLength={160}
                  value={memberReference}
                  onChange={(event) => setMemberReference(event.target.value)}
                  placeholder="Paste the reference you were shown"
                />
              </div>
              <div className={styles.actions}>
                <button className="btn btn-blue" disabled={busy}>
                  {busy ? 'Recording…' : 'Confirm I continued'}
                </button>
              </div>
            </form>
          ) : null}

          {confirmedApp ? (
            <div className={styles.notice}>
              <Clock size={16} aria-hidden="true" />
              <span>
                Recorded as awaiting the licensed funder&apos;s assessment. The funder reports back to you
                directly; we show nothing until you or our team record it.
              </span>
            </div>
          ) : null}

          <div className={styles.credential}>
            <Lock size={15} aria-hidden="true" />
            <span>
              {index
                ? index.credential.nextAction
                : 'Referral runs manually until a live partner connection exists.'}
            </span>
          </div>

          <div className={styles.actions}>
            <button type="button" className="btn btn-ghost" onClick={() => setStep('verdict')}>
              <ArrowLeft aria-hidden="true" /> Back to readiness
            </button>
            <span className={styles.spacer} />
            <Link href="/funding" className="btn btn-ghost">
              Funding records
            </Link>
          </div>
        </section>
      ) : null}

      {index && index.checks.length > 1 ? (
        <section className={styles.panel} aria-labelledby="readiness-history" style={{ marginTop: 20 }}>
          <span className="eyebrow">Earlier checklists</span>
          <h2 id="readiness-history" style={{ fontSize: 17 }}>
            Recorded for this workspace
          </h2>
          <ul className={styles.ledger}>
            {index.checks.map((check) => (
              <li key={check.id}>
                <span>
                  <b>{check.verdictCopy.label}</b>
                  <span>
                    {check.statusLabel}
                    {check.resultStatus ? ` · ${check.resultStatus}` : ''}
                  </span>
                </span>
                <time>{new Date(check.createdAt).toLocaleDateString('en-GB')}</time>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

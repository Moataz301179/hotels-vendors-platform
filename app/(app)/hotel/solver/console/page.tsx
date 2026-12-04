'use client';

import { useMemo, useState } from 'react';
import { formatConsoleAmount } from '@/hv-ccp/contracts/console_money';

type ProjectionRecord = {
  kind: 'CCP_SUMMARY_SHOWN';
  solverRunId: string;
  summarySha256: string;
  profile?: string;
  payload: {
    objective_egp: string;
    objective_p: number | string;
    status: string | null;
    certificate: { verdict: string | null; gap: string | number | null; bound_p: number | string | null; violation_count: number | null; objective_match: boolean | null };
    artifactHash: string;
    artifactHashShort: string;
    candidateGap: { candidates: Array<{ candidate: string; objective_p: number | string }>; chosenObjectiveP: number | string | null; bestAlternative: { candidate: string; objective_p: number | string } | null; deltaP: number | string | null; label: string };
    families: Array<{ name: string; min_slack: number | string; checked: number; violations: number }>;
    tightFamilies: Array<{ name: string; min_slack: number | string; checked: number; violations: number }>;
    headroomFamilies: Array<{ name: string; min_slack: number | string; checked: number; violations: number }>;
    refusals: { notes: Array<Record<string, unknown>>; explanation: string | null; label: string };
    runtimePin: { python: string | null; highspy: string | null; threads: number | null; random_seed: number | null; exact_subproblem_gap: string | number | null };
    fixture: { hotels: number | null; skus: number | null; periods: number | null; seed: number | null };
  };
};

type UiState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'recorded'; record: ProjectionRecord; solverRunId: string }
  | { kind: 'blocked'; message: string; detail?: string }
  | { kind: 'error'; message: string; detail?: string };

const copy = {
  en: {
    eyebrow: 'Solver console',
    title: 'The certified plan, before any action is taken.',
    lede: 'This screen records a buyer-safe projection of the solver result. It shows the certified number and the evidence behind it. It does not show supplier identities or private commercial data.',
    inputLabel: 'Approved input snapshot ID',
    run: 'Run and record',
    loading: 'Recording the projection…',
    recorded: 'Recorded, requires review',
    blocked: 'Blocked',
    error: 'Error',
    missing: 'Missing result. Nothing is shown until a recorded projection exists.',
    objective: 'Certified objective',
    verdict: 'Certificate verdict',
    gap: 'Gap',
    bound: 'Bound',
    hash: 'Artifact hash',
    candidateTitle: 'Best alternative strategy the engine ran',
    candidateEmpty: 'No alternative strategy was recorded in this run.',
    delta: 'Delta from chosen plan',
    familiesTitle: 'What squeezed the plan',
    familiesEmpty: 'No binding-family data was recorded.',
    tight: 'Tight families',
    headroom: 'Headroom',
    refusalsTitle: "Engine's own report",
    refusalsEmpty: 'No refusal notes were reported by the engine.',
    runtimeTitle: 'Runtime pin',
    fixtureTitle: 'Fixture',
    violations: 'violations',
    checked: 'checked',
    minSlack: 'min slack',
    engineCodeLabel: 'Engine code',
  },
  ar: {
    eyebrow: 'وحدة حل المشتريات',
    title: 'الخطة المعتمدة قبل أي إجراء.',
    lede: 'تعرض هذه الشاشة إسقاطاً آمناً للمشتري لنتيجة المحرك. لا تعرض هوية الموردين أو البيانات التجارية الخاصة.',
    inputLabel: 'معرّف لقطة الإدخال المعتمدة',
    run: 'تشغيل وتسجيل',
    loading: 'جارٍ تسجيل الإسقاط…',
    recorded: 'مسجل، يحتاج مراجعة',
    blocked: 'محظور',
    error: 'خطأ',
    missing: 'النتيجة مفقودة. لا يُعرض شيء حتى يوجد إسقاط مسجل.',
    objective: 'الهدف المعتمد',
    verdict: 'حكم الشهادة',
    gap: 'الفجوة',
    bound: 'الحد',
    hash: 'بصمة الأثر',
    candidateTitle: 'أفضل استراتيجية بديلة شغّلها المحرك',
    candidateEmpty: 'لم تُسجل استراتيجية بديلة في هذا التشغيل.',
    delta: 'الفرق عن الخطة المختارة',
    familiesTitle: 'ما الذي ضغط الخطة',
    familiesEmpty: 'لا توجد بيانات عائلات قيود مسجلة.',
    tight: 'عائلات ضيقة',
    headroom: 'هامش',
    refusalsTitle: 'تقرير المحرك',
    refusalsEmpty: 'لم يبلغ المحرك عن ملاحظات رفض.',
    runtimeTitle: 'تثبيت وقت التشغيل',
    fixtureTitle: 'البيئة التجريبية',
    violations: 'مخالفات',
    checked: 'تم فحصه',
    minSlack: 'أقل هامش',
    engineCodeLabel: 'رمز المحرك',
  },
};

const GAP = new Intl.NumberFormat('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const SLACK = new Intl.NumberFormat('en-US');

const STATUS_MAP: Record<string, string> = {
  FEASIBLE_CERTIFIED: 'Certified, feasible',
  GAP_EXCEEDS_TOLERANCE: 'Gap exceeds tolerance',
  EXPLORATORY_NON_CERTIFIED: 'Exploratory, not certified',
};

function fmtStatus(v: string | null | undefined) {
  if (!v) return '—';
  return STATUS_MAP[v] ?? v;
}

function fmtGap(v: string | number | null | undefined) {
  if (v === null || v === undefined) return '—';
  const n = typeof v === 'number' ? v : Number(v);
  if (Number.isFinite(n)) return GAP.format(n * 100) + '%';
  return String(v);
}

function fmtFamilyName(name: string) {
  return name.replace(/_/g, ' ');
}

function fmtEngineUnits(v: number | string | null | undefined) {
  if (v === null || v === undefined) return '—';
  const n = typeof v === 'number' ? v : Number(v);
  if (Number.isFinite(n)) return `${SLACK.format(n)} engine units`;
  return `${String(v)} engine units`;
}

export default function SolverConsolePage() {
  const [snapshotId, setSnapshotId] = useState('');
  const [state, setState] = useState<UiState>({ kind: 'idle' });
  const t = copy.en;

  const statusLabel = useMemo(() => {
    if (state.kind === 'recorded') return t.recorded;
    if (state.kind === 'blocked') return t.blocked;
    if (state.kind === 'error') return t.error;
    if (state.kind === 'loading') return t.loading;
    return '';
  }, [state.kind, t]);

  async function run() {
    setState({ kind: 'loading' });
    try {
      const res = await fetch('/api/v2/hotel/solver/console', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ inputSnapshotId: snapshotId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.error || `HTTP ${res.status}`;
        if (res.status === 409 || res.status === 503) setState({ kind: 'blocked', message: msg, detail: data?.reason });
        else if (res.status === 404) setState({ kind: 'error', message: t.missing, detail: msg });
        else setState({ kind: 'error', message: msg, detail: data?.reason });
        return;
      }
      if (!data?.record) { setState({ kind: 'error', message: t.missing }); return; }
      setState({ kind: 'recorded', record: data.record as ProjectionRecord, solverRunId: data.solverRunId });
    } catch (e: any) {
      setState({ kind: 'error', message: e?.message || 'Request failed' });
    }
  }

  const p = state.kind === 'recorded' ? state.record.payload : null;
  const tone = state.kind === 'recorded' ? 'recorded' : state.kind;

  return (
    <main className="solver-console" data-state={tone}>
      <style>{css}</style>
      <section className="sc-shell">
        <header className="sc-head">
          <p className="sc-eyebrow">{t.eyebrow}</p>
          <h1 className="sc-title">{t.title}</h1>
          <p className="sc-lede">{t.lede}</p>
          <div className="sc-form">
            <label className="sc-label">
              <span>{t.inputLabel}</span>
              <input className="sc-input" value={snapshotId} onChange={(e) => setSnapshotId(e.target.value)} placeholder="audit-log-snapshot-id" />
            </label>
            <button className="sc-run" onClick={run} disabled={state.kind === 'loading' || !snapshotId.trim()}>
              {state.kind === 'loading' ? t.loading : t.run}
            </button>
          </div>
          {statusLabel ? <p className={`sc-status sc-status-${state.kind}`}>{statusLabel}</p> : null}
        </header>

        {state.kind === 'error' ? (
          <section className="sc-state sc-state-error" role="alert">
            <p className="sc-state-title">{state.message}</p>
            {state.detail ? <p className="sc-state-detail">{state.detail}</p> : null}
          </section>
        ) : null}

        {state.kind === 'blocked' ? (
          <section className="sc-state sc-state-blocked" role="status">
            <p className="sc-state-title">{state.message}</p>
            {state.detail ? <p className="sc-state-detail">{state.detail}</p> : null}
          </section>
        ) : null}

        {state.kind === 'loading' ? (
          <section className="sc-state sc-state-loading" role="status">
            <p className="sc-state-title">{t.loading}</p>
          </section>
        ) : null}

        {p ? (
          <article className="sc-hero">
            <div className="sc-hero-main">
              <p className="sc-kicker">{t.objective}</p>
              <p className="sc-number">{formatConsoleAmount(p.objective_p, 'piastres')}</p>
              <div className="sc-hero-meta">
                <div><span className="sc-meta-k">{t.verdict}</span><span className="sc-meta-v">{p.certificate.verdict ?? '—'}</span></div>
                <div><span className="sc-meta-k">{t.gap}</span><span className="sc-meta-v">{fmtGap(p.certificate.gap)}</span></div>
                <div><span className="sc-meta-k">{t.bound}</span><span className="sc-meta-v">{formatConsoleAmount(p.certificate.bound_p, 'piastres')}</span></div>
              </div>
              <p className="sc-hash"><span>{t.hash}</span> <code title={p.artifactHash}>{p.artifactHashShort}</code></p>
            </div>
            <aside className="sc-hero-side">
              <p className="sc-side-line"><span>Status</span><strong>{fmtStatus(p.status)}</strong></p>
              <p className="sc-side-line"><span>Violations</span><strong>{p.certificate.violation_count ?? '—'}</strong></p>
              <p className="sc-side-line"><span>Objective match</span><strong>{p.certificate.objective_match === null ? '—' : p.certificate.objective_match ? 'true' : 'false'}</strong></p>
            </aside>
          </article>
        ) : null}

        {p ? (
          <section className="sc-support">
            <div className="sc-support-col">
              <p className="sc-section-k">{t.candidateTitle}</p>
              {p.candidateGap.bestAlternative ? (
                <div className="sc-lines">
                  <p className="sc-line"><span>{p.candidateGap.bestAlternative.candidate}</span><span>{formatConsoleAmount(p.candidateGap.bestAlternative.objective_p, 'piastres')}</span></p>
                  <p className="sc-line sc-line-accent"><span>{t.delta}</span><span>{formatConsoleAmount(p.candidateGap.deltaP, 'piastres')}</span></p>
                </div>
              ) : <p className="sc-quiet">{t.candidateEmpty}</p>}

              <p className="sc-section-k sc-gap-top">{t.familiesTitle}</p>
              <div className="sc-lines">
                {p.tightFamilies.slice(0, 4).map((f) => (
                  <p className="sc-line" key={f.name}><span>{fmtFamilyName(f.name)}</span><span>{t.minSlack} {fmtEngineUnits(f.min_slack)}</span></p>
                ))}
                {p.headroomFamilies.slice(0, 2).map((f) => (
                  <p className="sc-line sc-line-muted" key={f.name}><span>{fmtFamilyName(f.name)}</span><span>{t.minSlack} {fmtEngineUnits(f.min_slack)}</span></p>
                ))}
                {p.families.length === 0 ? <p className="sc-quiet">{t.familiesEmpty}</p> : null}
              </div>
            </div>

            <div className="sc-support-col">
              <p className="sc-section-k">{t.refusalsTitle}</p>
              <p className="sc-quiet sc-label-small">{t.engineCodeLabel}</p>
              {p.refusals.notes.length > 0 ? (
                <div className="sc-lines">
                  {p.refusals.notes.map((n, i) => <p className="sc-line" key={i}><span>{String(n.code ?? 'note')}</span><span>{Object.entries(n).filter(([k]) => k !== 'code').map(([k, v]) => `${k}: ${String(v)}`).join(' · ') || '—'}</span></p>)}
                </div>
              ) : <p className="sc-quiet">{t.refusalsEmpty}</p>}
              {p.refusals.explanation ? <p className="sc-prose">{p.refusals.explanation}</p> : null}

              <p className="sc-section-k sc-gap-top">{t.runtimeTitle}</p>
              <div className="sc-lines sc-lines-small">
                <p className="sc-line"><span>python</span><span>{p.runtimePin.python ?? '—'}</span></p>
                <p className="sc-line"><span>highspy</span><span>{p.runtimePin.highspy ?? '—'}</span></p>
                <p className="sc-line"><span>threads / seed</span><span>{p.runtimePin.threads ?? '—'} / {p.runtimePin.random_seed ?? '—'}</span></p>
                <p className="sc-line"><span>exact gap</span><span>{String(p.runtimePin.exact_subproblem_gap ?? '—' )}</span></p>
                <p className="sc-line"><span>fixture</span><span>{p.fixture.hotels ?? '—'}h · {p.fixture.skus ?? '—'}s · {p.fixture.periods ?? '—'}p · seed {p.fixture.seed ?? '—'}</span></p>
              </div>
            </div>
          </section>
        ) : null}
      </section>
    </main>
  );
}

// Keep in sync with CONSOLE_CSS in hv-ccp/contracts/console_export.ts (verified by console-export.test.mjs).
const css = `
:root{--hv-ground:#EFEAE1;--hv-surface:#F6F2EA;--hv-surface-2:#EFEAE1;--hv-dark:#151215;--hv-ink:#262027;--hv-muted:#6B5D6B;--hv-line:#C4C4C4;--hv-accent:#A67C1E;--hv-mauve:#C8BECA;--hv-mauve-2:#D9CFDB;}
.solver-console{min-height:100vh;background:var(--hv-ground);color:var(--hv-ink);padding:48px 20px 72px;font-family:"Iowan Old Style","Palatino Linotype","Book Antiqua",Georgia,serif;overflow-x:hidden;}
.sc-shell{max-width:1180px;margin:0 auto;min-width:0;}
.sc-head{max-width:760px;padding:8px 0 40px;border-bottom:1px solid var(--hv-line);}
.sc-eyebrow,.sc-kicker,.sc-section-k,.sc-meta-k,.sc-label span,.sc-status,.sc-label-small,.sc-capture-k{font-family:"Helvetica Neue",Arial,sans-serif;font-size:13px;line-height:1.2;letter-spacing:.02em;text-transform:none;color:var(--hv-muted);}
.sc-title{margin:18px 0 0;font-size:clamp(36px,5.2vw,56px);line-height:.98;letter-spacing:-.03em;font-weight:500;max-width:13ch;}
.sc-lede{margin:24px 0 0;max-width:42rem;font-size:18px;line-height:1.7;color:var(--hv-ink);}
.sc-form{display:flex;gap:16px;align-items:end;margin-top:32px;flex-wrap:wrap;}
.sc-label{display:flex;flex-direction:column;gap:10px;flex:1;min-width:260px;}
.sc-input,.sc-readonly{background:var(--hv-surface);border:1px solid var(--hv-line);color:var(--hv-ink);padding:14px 16px;font:15px/1.4 "Helvetica Neue",Arial,sans-serif;outline:none;min-width:0;max-width:100%;}
.sc-input:focus{border-color:var(--hv-accent);}
.sc-readonly{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.sc-run{background:var(--hv-dark);color:var(--hv-surface);border:1px solid var(--hv-dark);padding:14px 20px;font:13px/1.2 "Helvetica Neue",Arial,sans-serif;letter-spacing:.01em;text-transform:none;cursor:pointer;}
.sc-run:disabled{opacity:.45;cursor:default;}
.sc-capture-note{margin:0;max-width:28rem;font:13px/1.6 "Helvetica Neue",Arial,sans-serif;color:var(--hv-muted);}
.sc-capture{margin-top:24px;padding:16px 0;border-bottom:1px solid var(--hv-line);max-width:760px;}
.sc-capture-text{margin:8px 0 0;font:14px/1.7 "Helvetica Neue",Arial,sans-serif;color:var(--hv-ink);}
.sc-status{margin-top:18px;color:var(--hv-accent);}
.sc-status-error{color:var(--hv-ink);}.sc-status-blocked{color:var(--hv-muted);}.sc-status-loading{color:var(--hv-muted);}
.sc-state{margin-top:28px;padding:28px 0;border-bottom:1px solid var(--hv-line);}
.sc-state-title{margin:0;font-size:28px;line-height:1.2;}.sc-state-detail{margin:10px 0 0;color:var(--hv-muted);font:14px/1.6 "Helvetica Neue",Arial,sans-serif;}
.sc-state-error .sc-state-title{color:var(--hv-ink);}
.sc-hero{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:40px;padding:52px 0 44px;border-bottom:1px solid var(--hv-line);}
.sc-hero-main,.sc-hero-side,.sc-support-col{min-width:0;}
.sc-number{margin:14px 0 0;font-size:clamp(56px,10vw,132px);line-height:.88;letter-spacing:-.055em;font-weight:500;overflow-wrap:anywhere;}
.sc-egp{font-size:.28em;letter-spacing:.04em;vertical-align:.45em;margin-right:.18em;color:var(--hv-muted);}
.sc-hero-meta{display:flex;gap:28px 40px;flex-wrap:wrap;margin-top:30px;}
.sc-hero-meta>div{display:flex;flex-direction:column;gap:8px;min-width:120px;}
.sc-meta-v{font:18px/1.3 "Helvetica Neue",Arial,sans-serif;color:var(--hv-ink);overflow-wrap:anywhere;}
.sc-hash{margin:30px 0 0;font:13px/1.6 "Helvetica Neue",Arial,sans-serif;color:var(--hv-muted);overflow-wrap:anywhere;}
.sc-hash code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--hv-ink);background:transparent;overflow-wrap:anywhere;word-break:break-word;}
.sc-hash-code{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom;}
.sc-hero-side{padding-top:18px;border-top:1px solid var(--hv-mauve);}
.sc-side-line{display:flex;justify-content:space-between;gap:20px;padding:14px 0;border-bottom:1px solid var(--hv-line);margin:0;font:13px/1.4 "Helvetica Neue",Arial,sans-serif;color:var(--hv-muted);}
.sc-side-line strong{color:var(--hv-ink);font-weight:500;text-align:right;overflow-wrap:anywhere;}
.sc-support{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:56px;padding-top:40px;}
.sc-section-k{margin:0 0 16px;}.sc-gap-top{margin-top:36px;}
.sc-lines{display:flex;flex-direction:column;}
.sc-line{display:flex;justify-content:space-between;gap:24px;padding:12px 0;border-bottom:1px solid rgba(196,196,196,.55);margin:0;font:14px/1.5 "Helvetica Neue",Arial,sans-serif;}
.sc-line span{min-width:0;overflow-wrap:anywhere;}
.sc-line span:last-child{text-align:right;color:var(--hv-muted);}
.sc-line-accent span:last-child{color:var(--hv-accent);}
.sc-line-muted span:last-child{color:var(--hv-muted);}
.sc-lines-small .sc-line{font-size:13px;padding:10px 0;}
.sc-quiet{margin:0;color:var(--hv-muted);font:14px/1.7 "Helvetica Neue",Arial,sans-serif;}
.sc-prose{margin:16px 0 0;font:14px/1.7 Georgia,serif;color:var(--hv-ink);max-width:38rem;overflow-wrap:anywhere;}
@media (max-width:900px){.sc-hero,.sc-support{grid-template-columns:1fr;gap:28px;}.sc-hero-side{padding-top:0;}}
@media (max-width:640px){.solver-console{padding:32px 16px 56px;}.sc-title{max-width:12ch;}.sc-number{font-size:clamp(52px,16vw,84px);}.sc-form{flex-direction:column;align-items:stretch;}.sc-run{width:100%;}.sc-hero-meta{gap:20px;}.sc-hero-meta>div{min-width:0;flex:1 1 100%;}.sc-side-line,.sc-line{flex-direction:column;align-items:flex-start;gap:6px;}.sc-side-line strong,.sc-line span:last-child{text-align:left;}}
`;

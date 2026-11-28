'use client';

import { getMobileFlowSteps, type MobileFlowRole } from './mobile-flow-model';

const palette = {
  bg: '#F5F1EB', panel: 'rgba(255,255,255,0.74)', border: 'rgba(76,29,60,0.12)',
  mauve: '#4C1D3C', purple: '#7C5C8E', muted: '#6B5A68', text: '#2B1E2B',
  ok: 'rgba(124,92,142,0.14)', warn: 'rgba(139,58,98,0.12)',
};

const statusLabel: Record<string, string> = { done: 'Done', active: 'Active', ready: 'Next', blocked: 'Blocked' };

export function MobileFlowPanel({ role, title }: { role: MobileFlowRole; title?: string }) {
  const steps = getMobileFlowSteps(role);
  return (
    <section style={{ background: palette.panel, border: `1px solid ${palette.border}`, borderRadius: 18, padding: 16, color: palette.text, fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline', flexWrap: 'wrap', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: palette.purple }}>Mobile flow</div>
          <h2 style={{ margin: '4px 0 0', fontSize: 18, color: palette.mauve }}>{title ?? `${role} mobile flow`}</h2>
        </div>
        <div style={{ fontSize: 12, color: palette.muted }}>Read-only workflow guidance</div>
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        {steps.map((step, i) => (
          <div key={step.id} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 10, alignItems: 'start', padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.55)', border: `1px solid ${palette.border}` }}>
            <div style={{ width: 24, height: 24, borderRadius: 999, background: step.status === 'done' ? palette.ok : palette.warn, color: palette.mauve, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700 }}>{i + 1}</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, color: palette.mauve }}>{step.title}</div>
              <div style={{ fontSize: 12, color: palette.muted, marginTop: 2, lineHeight: 1.4 }}>{step.detail}</div>
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, color: palette.purple, background: palette.ok, padding: '4px 8px', borderRadius: 999 }}>{statusLabel[step.status]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

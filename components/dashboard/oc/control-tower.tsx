'use client';

import type { ReactNode } from 'react';

export type ControlTowerOrder = { id: string; orderNumber: string; status: string; hotel: string; supplier: string; carrier: string | null; updatedAt: string; total: string | null };
export type ControlTowerCarrier = { id: string; name: string; status: string; activeAssignments: number; city: string | null };
export type ControlTowerAlert = { id: string; severity: 'info' | 'warning' | 'critical' | 'action'; title: string; detail: string; href: string };

export type ControlTowerData = {
  generatedAt: string;
  ordersInProgress: ControlTowerOrder[];
  ordersDelivered: ControlTowerOrder[];
  carriers: ControlTowerCarrier[];
  tracking: ControlTowerOrder[];
  alerts: ControlTowerAlert[];
};

const palette = {
  bg: '#F5F1EB',
  panel: 'rgba(255,255,255,0.72)',
  panelBorder: 'rgba(76, 29, 60, 0.12)',
  text: '#2B1E2B',
  muted: '#6B5A68',
  mauve: '#4C1D3C',
  purple: '#7C5C8E',
  purpleSoft: 'rgba(124,92,142,0.12)',
  danger: '#8B3A62',
};

function Card({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section style={{ background: palette.panel, border: `1px solid ${palette.panelBorder}`, borderRadius: 20, padding: 20, backdropFilter: 'blur(10px)', boxShadow: '0 8px 30px rgba(76,29,60,0.04)' }}>
      <div style={{ marginBottom: 14 }}>
        <h2 style={{ margin: 0, fontSize: 18, color: palette.mauve, fontWeight: 650 }}>{title}</h2>
        <p style={{ margin: '4px 0 0', color: palette.muted, fontSize: 13 }}>{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'warn' | 'critical' }) {
  const tones = {
    neutral: { bg: palette.purpleSoft, color: palette.mauve },
    warn: { bg: 'rgba(124,92,142,0.16)', color: palette.mauve },
    critical: { bg: 'rgba(139,58,98,0.12)', color: palette.danger },
  }[tone];
  return <span style={{ display: 'inline-flex', padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, ...tones }}>{children}</span>;
}

function Table({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, color: palette.text }}>
        <thead>
          <tr>{columns.map(c => <th key={c} style={{ textAlign: 'left', padding: '10px 8px', color: palette.muted, fontWeight: 600, borderBottom: `1px solid ${palette.panelBorder}` }}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? <tr><td colSpan={columns.length} style={{ padding: '14px 8px', color: palette.muted }}>No records in this view.</td></tr> : rows.map((r, i) => <tr key={i}>{r.map((cell, j) => <td key={j} style={{ padding: '10px 8px', borderBottom: `1px solid rgba(76,29,60,0.06)`, verticalAlign: 'top' }}>{cell}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export function ControlTowerView({ data }: { data: ControlTowerData }) {
  return (
    <div style={{ background: palette.bg, minHeight: '100vh', padding: 24, color: palette.text, fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif' }}>
      <div style={{ maxWidth: 1360, margin: '0 auto', display: 'grid', gap: 20 }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'end', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: palette.purple }}>HV Admin Control Tower</div>
            <h1 style={{ margin: '6px 0 0', fontSize: 34, lineHeight: 1.1, color: palette.mauve }}>Operations, carriers, tracking, alerts</h1>
            <p style={{ margin: '10px 0 0', maxWidth: 760, color: palette.muted, fontSize: 15 }}>Read-only operational view. No commercial action, no fund movement, no external funder decision.</p>
          </div>
          <div style={{ background: palette.panel, border: `1px solid ${palette.panelBorder}`, borderRadius: 14, padding: '12px 14px', fontSize: 13, color: palette.muted }}>
            Generated <span style={{ color: palette.mauve, fontWeight: 600 }}>{new Date(data.generatedAt).toLocaleString()}</span>
          </div>
        </header>

        <div style={{ display: 'grid', gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
          <Card title="Orders in progress" subtitle="Active orders requiring operational attention.">
            <Table columns={['Order', 'Status', 'Hotel', 'Supplier', 'Carrier']} rows={data.ordersInProgress.map(o => [<span key="n" style={{ fontWeight: 600, color: palette.mauve }}>{o.orderNumber}</span>, <Pill key="s">{o.status}</Pill>, o.hotel, o.supplier, o.carrier ?? 'Unassigned'])} />
          </Card>
          <Card title="Delivered orders" subtitle="Recently delivered orders, read-only confirmation.">
            <Table columns={['Order', 'Status', 'Hotel', 'Carrier', 'Updated']} rows={data.ordersDelivered.map(o => [<span key="n" style={{ fontWeight: 600, color: palette.mauve }}>{o.orderNumber}</span>, <Pill key="s">{o.status}</Pill>, o.hotel, o.carrier ?? '—', new Date(o.updatedAt).toLocaleDateString()])} />
          </Card>
        </div>

        <div style={{ display: 'grid', gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
          <Card title="Carriers" subtitle="Carrier profiles and active assignment load.">
            <Table columns={['Carrier', 'Status', 'City', 'Active assignments']} rows={data.carriers.map(c => [<span key="n" style={{ fontWeight: 600 }}>{c.name}</span>, <Pill key="s">{c.status}</Pill>, c.city ?? '—', String(c.activeAssignments)])} />
          </Card>
          <Card title="Tracking" subtitle="Latest tracked in-progress/delivered orders.">
            <Table columns={['Order', 'Status', 'Carrier', 'Updated']} rows={data.tracking.map(o => [<span key="n" style={{ fontWeight: 600, color: palette.mauve }}>{o.orderNumber}</span>, <Pill key="s" tone={o.status === 'DELIVERED' ? 'neutral' : 'warn'}>{o.status}</Pill>, o.carrier ?? 'Unassigned', new Date(o.updatedAt).toLocaleString()])} />
          </Card>
        </div>

        <Card title="Alerts" subtitle="Operational and deadline signals. Read-only.">
          <div style={{ display: 'grid', gap: 10 }}>
            {data.alerts.length === 0 ? <div style={{ color: palette.muted, fontSize: 13 }}>No active alerts.</div> : data.alerts.map(a => (
              <div key={a.id} style={{ display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'start', padding: '12px 14px', borderRadius: 14, background: 'rgba(255,255,255,0.55)', border: `1px solid ${palette.panelBorder}` }}>
                <div>
                  <div style={{ fontWeight: 600, color: palette.mauve }}>{a.title}</div>
                  <div style={{ fontSize: 13, color: palette.muted, marginTop: 3 }}>{a.detail}</div>
                </div>
                <Pill tone={a.severity === 'critical' ? 'critical' : a.severity === 'warning' || a.severity === 'action' ? 'warn' : 'neutral'}>{a.severity}</Pill>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

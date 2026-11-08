'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Building2, ClipboardCheck, FileText, PackageCheck, ShieldCheck, Truck, WalletCards } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SignOutButton, useAuth } from '@clerk/nextjs';
import { requestJson } from '@/lib/v2-http';
import { RoleAuditWidget } from '@/components/v2/role-audit-widget';
import { Sparkline } from '@/components/v2/sparkline';
import { roleDisplayName, type WorkspaceRole, workspaceRole } from '@/lib/dashboard/role-navigation';
import { roleWorkspace } from '@/lib/dashboard/role-workspace';

type Metrics = {
  potentialSavings: number | string;
  verifiedSavings: number | string;
  realizedSavings: number | string;
  rfqs: number;
  opportunities: number;
  orders: number;
  activeProducts: number;
  activeSuppliers: number;
  shipments: number;
  fundingRequests: number;
};
type Data = { role: string; organizationRole: string; metrics: Metrics };
type IconName = 'catalogue' | 'orders' | 'receipt' | 'funding' | 'carrier' | 'controls';
type RoleAction = { title: string; detail: string; href: string; icon: IconName };
type Trend = { orders: { month: string; count: number }[]; rfqs: { month: string; count: number }[] };
type QueueItem = { id: string; kind: 'rfq' | 'order'; title: string; reason: string; href: string; urgent: boolean };
type RecordCell = { value: string; tone?: 'default' | 'muted' | 'urgent' };
type RecordRow = { id: string; href: string; cells: RecordCell[] };
type RecordSection = { key: string; title: string; columns: string[]; rows: RecordRow[]; empty: string };

/**
 * Role-Metric-Density-Action: one dominant number that answers the role's first
 * question, a context line, then one dense work-list that leads to the record.
 * No marketing hero, no decorative card grid, no oversized page heading.
 */
const roleConfig: Record<WorkspaceRole, {
  workspace: string;
  summary: string;
  dominant: (m: Metrics) => { label: string; value: number | string; context: string; trend: 'orders' | 'rfqs' };
  primary: RoleAction;
  actions: RoleAction[];
}> = {
  HOTEL: {
    workspace: 'Purchasing workspace',
    summary: 'Open sourcing requests, approval state and receiving evidence across your properties.',
    dominant: (m) => ({ label: 'Open sourcing requests', value: m.rfqs, context: `${m.orders} ${m.orders === 1 ? 'order' : 'orders'} in progress`, trend: 'rfqs' }),
    primary: { title: 'Source supplies', detail: 'Move from a reviewed reference into a controlled sourcing request.', href: '/workspace/marketplace', icon: 'catalogue' },
    actions: [
      { title: 'Approvals', detail: 'Purchase records waiting on an accountable decision.', href: '/orders?view=approval', icon: 'orders' },
      { title: 'Receiving', detail: 'Delivery and goods-receipt status by order line.', href: '/orders?view=receiving', icon: 'receipt' },
      { title: 'Market Compass', detail: 'Procurement signals before a commercial action.', href: '/intelligence', icon: 'controls' },
      { title: 'Volume planning', detail: 'Recorded portfolio demand for the next cycle.', href: '/demand-aggregation', icon: 'controls' },
    ],
  },
  SUPPLIER: {
    workspace: 'Vendor workspace',
    summary: 'Owned catalogue evidence, assigned sourcing requests and confirmed fulfilment work.',
    dominant: (m) => ({ label: 'Orders to fulfil', value: m.orders, context: `${m.rfqs} assigned sourcing requests`, trend: 'orders' }),
    primary: { title: 'Catalogue & stock', detail: 'Maintain product evidence and publication status.', href: '/suppliers', icon: 'catalogue' },
    actions: [
      { title: 'Order fulfilment', detail: 'Confirmed work requiring a controlled handoff.', href: '/orders', icon: 'orders' },
      { title: 'ETA records', detail: 'Regulated invoice records where the workflow requires them.', href: '/eta-compliance', icon: 'receipt' },
      { title: 'Funding records', detail: 'Facility and settlement status on verified work.', href: '/funding', icon: 'funding' },
    ],
  },
  SHIPPING: {
    workspace: 'Carrier workspace',
    summary: 'Assigned movements, handoff evidence and delivery exceptions.',
    dominant: (m) => ({ label: 'Delivery tasks', value: m.shipments, context: `${m.orders} order handoffs`, trend: 'orders' }),
    primary: { title: 'Delivery tasks', detail: 'Movements assigned to your organization.', href: '/carrier', icon: 'carrier' },
    actions: [
      { title: 'Handoff records', detail: 'Stored shipment plans and recorded milestones.', href: '/carrier/handoff', icon: 'receipt' },
      { title: 'Security & access', detail: 'People authorized to record carrier activity.', href: '/security', icon: 'controls' },
    ],
  },
  FACTORING: {
    workspace: 'Funder workspace',
    summary: 'Released receivable evidence and independent funding decisions.',
    dominant: (m) => ({ label: 'Funding records', value: m.fundingRequests, context: `${m.orders} authorized orders`, trend: 'orders' }),
    primary: { title: 'Funding records', detail: 'Receivables released for your independent review.', href: '/funding', icon: 'funding' },
    actions: [
      { title: 'Evidence', detail: 'Authorized purchase, receipt and invoice context.', href: '/funding/evidence', icon: 'receipt' },
      { title: 'Security & access', detail: 'Your organization’s controlled access.', href: '/security', icon: 'controls' },
    ],
  },
  ADMIN: {
    workspace: 'Network controls',
    summary: 'Access, provenance, policy and audit evidence across the operating network.',
    dominant: (m) => ({ label: 'Open review queue', value: m.rfqs, context: `${m.orders} audit-ready orders`, trend: 'rfqs' }),
    primary: { title: 'Access & governance', detail: 'Organization onboarding, verification and scoped access.', href: '/admin?mode=trust', icon: 'controls' },
    actions: [
      { title: 'Audit trail', detail: 'Recorded transaction lifecycle activity.', href: '/audit', icon: 'receipt' },
      { title: 'Network health', detail: 'Operational queues and release identity.', href: '/admin?mode=health', icon: 'controls' },
      { title: 'Catalogue evidence', detail: 'Source permissions, candidates and unmatched requirements.', href: '/admin?mode=catalogue', icon: 'catalogue' },
    ],
  },
};

const iconFor = (icon: IconName) =>
  ({ catalogue: PackageCheck, orders: ClipboardCheck, receipt: FileText, funding: WalletCards, carrier: Truck, controls: ShieldCheck })[icon];

function actionHrefIcon(href: string): IconName {
  if (href.includes('marketplace') || href.includes('suppliers')) return 'catalogue';
  if (href.includes('carrier')) return 'carrier';
  if (href.includes('funding')) return 'funding';
  if (href.includes('orders') || href.includes('audit')) return 'receipt';
  return 'controls';
}

export default function Dashboard() {
  const { isSignedIn } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState<{ complete: boolean } | null>(null);
  const [trends, setTrends] = useState<Trend | null>(null);
  const [queue, setQueue] = useState<QueueItem[] | null>(null);
  const [records, setRecords] = useState<RecordSection[] | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      requestJson<Data>('/api/v2/dashboard'),
      requestJson<{ complete: boolean }>('/api/v2/onboarding'),
    ])
      .then(([dashboard, onboarding]) => {
        if (active) {
          setData(dashboard);
          setProfile(onboarding);
        }
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load your workspace.');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    requestJson<Trend>('/api/v2/dashboard/trends')
      .then((series) => { if (active) setTrends(series); })
      .catch(() => { if (active) setTrends(null); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    requestJson<{ items: QueueItem[] }>('/api/v2/action-queue')
      .then((result) => { if (active) setQueue(result.items); })
      .catch(() => { if (active) setQueue([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    requestJson<{ sections: RecordSection[] }>('/api/v2/dashboard/records')
      .then((result) => { if (active) setRecords(result.sections ?? []); })
      .catch(() => { if (active) setRecords([]); });
    return () => { active = false; };
  }, []);

  if (error === 'UNAUTHENTICATED') {
    return (
      <div className="workspace-status" role="alert">
        <strong>{isSignedIn ? 'This account is not linked to an active workspace.' : 'Sign in to open your workspace.'}</strong>
        <p>{isSignedIn ? 'Your Clerk session does not match an authorized organization role. Use the account assigned to your organization.' : 'Your organization records are available after sign in.'}</p>
        {isSignedIn
          ? <SignOutButton redirectUrl="/login"><button className="btn btn-ghost" type="button">Switch account</button></SignOutButton>
          : <Link className="btn btn-blue" href="/login">Sign in</Link>}
      </div>
    );
  }
  if (error) {
    return <div className="workspace-status" role="alert">{error} <button className="btn btn-ghost" onClick={() => window.location.reload()}>Retry</button></div>;
  }
  if (!data) return <p role="status" className="workspace-empty">Loading your workspace…</p>;

  const role = workspaceRole(data.role) ?? 'HOTEL';
  const config = roleConfig[role];
  const scoped = roleWorkspace(data.role, data.organizationRole);
  const actions = scoped?.actions.map((action) => ({
    title: action.title,
    detail: action.description,
    href: action.href,
    icon: actionHrefIcon(action.href),
  })) ?? config.actions;
  const primary = actions[0] ?? config.primary;
  const secondary = actions.slice(1);
  const PrimaryIcon = iconFor(primary.icon);
  const dominant = config.dominant(data.metrics);
  const dominantTrend = dominant.trend && trends ? (trends[dominant.trend] ?? []).map((point) => point.count) : null;

  return (
    <div className="wd" data-role={role.toLowerCase()}>
      {!profile?.complete ? (
        <section className="workspace-status wd-profile">
          <div>
            <strong>Complete your organization profile.</strong>
            <p>Your role workspace activates after the required organization details are recorded.</p>
          </div>
          <Link href="/onboarding" className="btn btn-blue">Complete profile</Link>
        </section>
      ) : null}

      <header className="wd-header">
        <div className="wd-header-copy">
          <div className="wd-context">
            <span>Today</span>
            <span aria-hidden="true">·</span>
            <span>{roleDisplayName(data.role)} workspace</span>
            <span aria-hidden="true">·</span>
            <span className="wd-context-org">{data.organizationRole.replaceAll('_', ' ')}</span>
          </div>
          <h1>{scoped?.title ?? config.workspace}</h1>
          <p className="muted">{scoped?.description ?? config.summary}</p>
        </div>
        <div className="wd-actions">
          <Link href={primary.href} className="btn btn-blue"><PrimaryIcon aria-hidden="true" />{primary.title}</Link>
        </div>
      </header>

      <section className="wd-dominant" aria-label="Primary workspace metric">
        <div className="wd-dominant-main">
          <span className="eyebrow">{dominant.label}</span>
          <strong className="wd-dominant-value">{dominant.value}</strong>
          <span className="wd-dominant-context">{dominant.context}</span>
        </div>
        <div className="wd-dominant-aside">
          {dominantTrend && dominantTrend.length > 1 ? (
            <>
              <span className="wd-aside-label">Last {dominantTrend.length} periods</span>
              <Sparkline values={dominantTrend} label={dominant.label} />
            </>
          ) : (
            <span className="wd-aside-label muted">No trend recorded yet</span>
          )}
          <Link href={primary.href} className="wd-dominant-action">
            Open {primary.title} <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="wd-worklist" aria-labelledby="wd-worklist-title">
        <div className="wd-section-head">
          <h2 id="wd-worklist-title">Needs your action</h2>
          <span className="wd-section-note">Every row opens the record it refers to.</span>
        </div>
        {queue === null ? (
          <p className="muted" role="status">Loading your action queue…</p>
        ) : queue.length === 0 ? (
          <p className="wd-empty">Nothing is waiting on you. New requirements, responses and delivery milestones appear here.</p>
        ) : (
          <table className="table wd-table">
            <thead>
              <tr>
                <th scope="col">Record</th>
                <th scope="col">Type</th>
                <th scope="col">Reason</th>
                <th scope="col"><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {queue.map((item) => (
                <tr key={item.id} className={item.urgent ? 'is-urgent' : undefined}>
                  <td>{item.title}</td>
                  <td><span className="pill">{item.kind === 'rfq' ? 'Sourcing request' : 'Order'}</span></td>
                  <td className="muted">{item.reason}</td>
                  <td className="wd-cell-action"><Link href={item.href} className="wd-row-action">Open <ArrowUpRight aria-hidden="true" /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="wd-records" aria-label="Operational records">
        {records === null ? (
          <p className="muted" role="status">Loading your operational records…</p>
        ) : records.length === 0 ? null : (
          records.map((section) => (
            <div className="wd-record-block" key={section.key}>
              <div className="wd-section-head">
                <h2>{section.title}</h2>
                <span className="wd-section-note">{section.rows.length} {section.rows.length === 1 ? 'record' : 'records'}</span>
              </div>
              {section.rows.length === 0 ? (
                <p className="wd-empty">{section.empty}</p>
              ) : (
                <table className="table wd-table">
                  <thead>
                    <tr>
                      {section.columns.map((column) => <th key={column} scope="col">{column}</th>)}
                      <th scope="col"><span className="sr-only">Open</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {section.rows.map((row) => (
                      <tr key={row.id}>
                        {row.cells.map((cell, index) => (
                          <td
                            key={index}
                            className={cell.tone === 'urgent' ? 'is-urgent' : cell.tone === 'muted' ? 'muted' : undefined}
                          >
                            {cell.value}
                          </td>
                        ))}
                        <td className="wd-cell-action">
                          <Link href={row.href} className="wd-row-action">Open <ArrowUpRight aria-hidden="true" /></Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ))
        )}
      </section>

      <section className="wd-sections" aria-label="Workspace areas">
        {secondary.map((action) => {
          const Icon = iconFor(action.icon);
          return (
            <Link href={action.href} className="wd-section-row" key={action.title}>
              <Icon aria-hidden="true" />
              <span className="wd-section-row-copy">
                <strong>{action.title}</strong>
                <small>{action.detail}</small>
              </span>
              <ArrowRight aria-hidden="true" />
            </Link>
          );
        })}
      </section>

      <RoleAuditWidget />

      <p className="wd-footnote">
        <Building2 aria-hidden="true" /> Each stage preserves its own organization-scoped evidence. Access is decided by your stored role, not by this page.
      </p>
    </div>
  );
}

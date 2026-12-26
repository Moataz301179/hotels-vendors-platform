import type { ReactNode } from 'react';

/**
 * Operational surfaces, as components rather than one-off markup.
 *
 * The hotel, supplier, funder and administrator portals were each written
 * ad hoc, which is why they share no sequence, no density and no empty states.
 * These primitives are the shared vocabulary: a page header, a toolbar, a
 * record table with a real ordering, a status chip that never relies on colour
 * alone, a metric, and an empty state that says what will appear.
 *
 * Styling comes from tokens in app/globals.css. No new colour is introduced.
 */

export type ChipTone = 'neutral' | 'positive' | 'warning' | 'alert';

/**
 * Status words are grouped once, so the same state reads the same on every
 * screen. Anything unlisted is neutral rather than guessed.
 */
const TONES: Record<string, ChipTone> = {
  ACTIVE: 'positive',
  VERIFIED: 'positive',
  DELIVERED: 'positive',
  PAID: 'positive',
  ACCEPTED: 'positive',
  APPROVED: 'positive',
  CONFIRMED: 'positive',
  PASS: 'positive',
  PENDING: 'warning',
  PENDING_APPROVAL: 'warning',
  PENDING_VERIFICATION: 'warning',
  REQUESTED: 'warning',
  QUOTED: 'warning',
  AWAITING_REVIEW: 'warning',
  DUE_SOON: 'warning',
  IN_TRANSIT: 'warning',
  PARTIALLY_DELIVERED: 'warning',
  UNKNOWN: 'warning',
  FAILED: 'alert',
  FAIL: 'alert',
  REJECTED: 'alert',
  OVERDUE: 'alert',
  DISPUTED: 'alert',
  SUSPENDED: 'alert',
  CANCELLED: 'alert',
};

export function chipTone(status: string): ChipTone {
  return TONES[status.toUpperCase()] ?? 'neutral';
}

export function Chip({ label, tone }: { label: string; tone?: ChipTone }) {
  const resolved = tone ?? chipTone(label);
  return (
    <span className="ops-chip" data-tone={resolved}>
      <span className="ops-chip-mark" aria-hidden="true" />
      {label.replaceAll('_', ' ').toLowerCase()}
    </span>
  );
}

export function OpsHeader({
  eyebrow,
  title,
  lead,
  actions,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="ops-header">
      <div className="ops-header-copy">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {lead ? <p className="ops-lead">{lead}</p> : null}
      </div>
      {actions ? <div className="ops-header-actions">{actions}</div> : null}
    </header>
  );
}

export function OpsToolbar({ children, summary }: { children: ReactNode; summary?: string }) {
  return (
    <div className="ops-toolbar">
      <div className="ops-toolbar-controls">{children}</div>
      {summary ? <span className="ops-toolbar-summary">{summary}</span> : null}
    </div>
  );
}

export type OpsColumn = { key: string; label: string; align?: 'right' };

/**
 * The record table. `rows` is ordered by the caller; the index is printed so a
 * reader can follow position in a queue, which no surface did before.
 */
export function OpsTable({
  columns,
  rows,
  empty,
}: {
  columns: OpsColumn[];
  rows: Array<{ key: string; cells: Record<string, ReactNode>; emphasis?: boolean }>;
  empty?: ReactNode;
}) {
  if (rows.length === 0) return <>{empty ?? null}</>;
  return (
    <div className="ops-table-wrap">
      <table className="ops-table">
        <thead>
          <tr>
            <th className="ops-index-col" scope="col">#</th>
            {columns.map((column) => (
              <th key={column.key} scope="col" data-align={column.align ?? 'left'}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.key} data-emphasis={row.emphasis ? 'true' : undefined}>
              <td className="ops-index-col">{index + 1}</td>
              {columns.map((column) => (
                <td key={column.key} data-align={column.align ?? 'left'}>{row.cells[column.key] ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function OpsEmpty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="ops-empty" role="status">
      <span className="ops-empty-mark" aria-hidden="true" />
      <strong>{title}</strong>
      {hint ? <p>{hint}</p> : null}
      {action}
    </div>
  );
}

export function OpsMetric({ label, value, detail }: { label: string; value: ReactNode; detail?: string }) {
  return (
    <div className="ops-metric">
      <span className="ops-metric-label">{label}</span>
      <strong className="ops-metric-value">{value}</strong>
      {detail ? <span className="ops-metric-detail">{detail}</span> : null}
    </div>
  );
}

export function OpsSection({ title, hint, children, count }: { title: string; hint?: string; children: ReactNode; count?: number }) {
  return (
    <section className="ops-section">
      <header className="ops-section-head">
        <h2>{title}{typeof count === 'number' ? <span className="ops-count">{count}</span> : null}</h2>
        {hint ? <p>{hint}</p> : null}
      </header>
      {children}
    </section>
  );
}

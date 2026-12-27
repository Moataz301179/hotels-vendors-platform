'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { Chip, OpsEmpty, OpsHeader, OpsTable, OpsToolbar, type OpsColumn } from '@/components/ops/primitives';

/**
 * An account's own audit history.
 *
 * A hotel or a supplier has to be able to answer "what happened on our account,
 * and can we prove it" without asking the platform. This surface is read-only,
 * scoped to the signed-in account, and exportable so it can be handed to an
 * auditor.
 */

type Entry = {
  id: string;
  createdAt: string;
  entityName: string | null;
  entityId: string;
  actionType: string | null;
  actorId: string | null;
  actorRole: string | null;
  hash: string | null;
};

type Response = {
  tenantId: string;
  entries: Entry[];
  nextCursor: string | null;
  verification: { valid: boolean; totalEntries: number } | null;
  verificationScope: string;
};

const columns: OpsColumn[] = [
  { key: 'time', label: 'Recorded' },
  { key: 'entity', label: 'Record' },
  { key: 'action', label: 'Action' },
  { key: 'actor', label: 'Actor' },
  { key: 'integrity', label: 'Integrity' },
];

export function TenantActivity() {
  const [data, setData] = useState<Response | null>(null);
  const [query, setQuery] = useState('');
  const [applied, setApplied] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (search = '', cursor: string | null = null, verify = false) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (cursor) params.set('cursor', cursor);
      if (verify) params.set('verify', 'true');
      const result = await requestJson<Response>(`/api/v2/activity?${params}`);
      setData((old) => ({
        ...result,
        entries: cursor ? [...(old?.entries ?? []), ...result.entries] : result.entries,
      }));
      setApplied(search);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load your account history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <OpsHeader
        eyebrow="Assurance"
        title="Activity & audit"
        lead="Every recorded action on this account: who did it, to which record, and when. Each entry carries a hash, so an auditor can check that nothing was altered after the fact."
      />

      <OpsToolbar summary={data ? `${data.entries.length} recorded action${data.entries.length === 1 ? '' : 's'}` : undefined}>
        <input
          className="queue-filter-search"
          value={query}
          placeholder="Search a record or actor reference…"
          aria-label="Search your account history"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void load(query, null);
          }}
        />
        <button className="btn btn-ghost" type="button" disabled={loading} onClick={() => void load(query, null)}>
          {loading ? 'Searching…' : 'Search'}
        </button>
        <button className="btn btn-ghost" type="button" disabled={loading} onClick={() => void load(applied, null, true)}>
          Verify hashes
        </button>
        <a className="btn btn-ghost" href="/api/v2/audit/export" download>Export CSV</a>
      </OpsToolbar>

      {error ? (
        <div className="workspace-status" role="alert">
          {error}{' '}
          <button className="btn btn-ghost" type="button" onClick={() => void load(applied)}>Retry</button>
        </div>
      ) : null}

      {data?.verification ? (
        <div className="workspace-status" role="status">
          {data.verification.valid ? 'Stored record hashes match.' : 'A stored record hash does not match.'}{' '}
          {data.verification.totalEntries} records checked. {data.verificationScope}
        </div>
      ) : null}

      {!data ? (
        <p className="ops-toolbar-summary" role="status">Loading your account history…</p>
      ) : (
        <OpsTable
          columns={columns}
          rows={data.entries.map((entry) => ({
            key: entry.id,
            cells: {
              time: <span className="muted">{new Date(entry.createdAt).toLocaleString('en-GB')}</span>,
              entity: (
                <>
                  {entry.entityName ?? 'Record'}
                  <br />
                  <small className="muted">{entry.entityId.slice(0, 14)}…</small>
                </>
              ),
              action: <Chip label={entry.actionType ?? 'Not recorded'} />,
              actor: <span className="muted">{entry.actorRole ?? 'System'}</span>,
              integrity: entry.hash ? <span className="muted">hash recorded</span> : <span className="muted">no hash</span>,
            },
          }))}
          empty={
            <OpsEmpty
              title="Nothing recorded on this account yet"
              hint="Actions appear here as they happen — approvals, orders, invoices and account changes."
            />
          }
        />
      )}

      {data?.nextCursor ? (
        <button className="btn btn-ghost" style={{ marginTop: 16 }} disabled={loading} onClick={() => void load(applied, data.nextCursor)}>
          {loading ? 'Loading…' : 'Load older actions'}
        </button>
      ) : null}
    </>
  );
}

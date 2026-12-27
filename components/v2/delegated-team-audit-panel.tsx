'use client';

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { AuditTrailTable } from '@/components/v2/audit-trail-table';
import { Chip, OpsEmpty, OpsSection, OpsTable, type OpsColumn } from '@/components/ops/primitives';

/** Delegated-team audit, on the shared operational primitives. */

interface DelegatedMember {
  id: string;
  email: string;
  name: string | null;
  role: string | null;
  status: string;
}

interface AuditEntry {
  id: string;
  createdAt: string;
  entityName: string | null;
  entityId: string;
  actionType: string | null;
  actorId: string | null;
  actorRole: string | null;
  changes: unknown;
  hash: string | null;
}

interface DelegatedAuditData {
  tenantId: string;
  members: DelegatedMember[];
  entries: AuditEntry[];
  nextCursor: string | null;
  verification: { valid: boolean; totalEntries: number } | null;
}

const memberColumns: OpsColumn[] = [
  { key: 'member', label: 'Member' },
  { key: 'role', label: 'Role' },
  { key: 'status', label: 'Status' },
];

export function DelegatedTeamAuditPanel() {
  const [data, setData] = useState<DelegatedAuditData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [cursor, setCursor] = useState<string | null>(null);

  async function load(q = '', c: string | null = null, verify = false) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (c) params.set('cursor', c);
      if (verify) params.set('verify', 'true');
      const result = await requestJson<DelegatedAuditData>('/api/v2/audit/delegated?' + params);
      setData((old) => ({
        ...result,
        entries: c ? [...(old?.entries ?? []), ...result.entries] : result.entries,
      }));
      setAppliedQuery(q);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load delegated-team audit records.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    load().catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Unable to load.');
    });
    return () => {
      active = false;
    };
  }, []);

  function search(event: React.FormEvent) {
    event.preventDefault();
    setQuery(appliedQuery);
    setCursor(null);
    void load(appliedQuery, null);
  }

  return (
    <div className="delegated-audit-panel">
      {error ? (
        <div className="workspace-status" role="alert">
          {error}{' '}
          <button className="btn btn-ghost" type="button" onClick={() => void load(appliedQuery)}>Retry</button>
        </div>
      ) : null}

      <OpsSection
        title="Authorized members"
        count={data?.members.length}
        hint="People in your organization whose actions are recorded against your account."
      >
        {!data ? (
          <p className="ops-toolbar-summary" role="status">Loading members…</p>
        ) : (
          <OpsTable
            columns={memberColumns}
            rows={data.members.map((member) => ({
              key: member.id,
              cells: {
                member: (
                  <>
                    {member.name ?? member.email}
                    <br />
                    <small className="muted">{member.email}</small>
                  </>
                ),
                role: <Chip label={(member.role ?? 'Not set').replaceAll('_', ' ')} />,
                status: <Chip label={member.status} />,
              },
            }))}
            empty={<OpsEmpty title="No delegated members are recorded for your organization yet" hint="Members appear here once an administrator grants them a role." />}
          />
        )}
      </OpsSection>

      <OpsSection
        title="Recorded actions"
        count={data?.entries.length}
        hint="Every recorded action by your authorized members. Hashes let you check that a record has not been altered."
      >
        <form onSubmit={search} className="ops-form" style={{ marginBottom: 16 }}>
          <label className="ops-field">
            Search entity or actor reference
            <input maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Order, invoice, supplier or member reference" />
          </label>
          <div style={{ display: 'flex', gap: 8, alignItems: 'end', flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-blue" disabled={loading}>Search</button>
            <button type="button" className="btn btn-ghost" disabled={loading} onClick={() => void load(appliedQuery, null, true)}>
              Verify record hashes
            </button>
          </div>
        </form>

        {data?.verification ? (
          <div className="workspace-status" role="status">
            {data.verification.valid ? 'Stored record hashes match.' : 'A stored record hash does not match.'}{' '}
            {data.verification.totalEntries} organization records checked. This does not prove global-chain completeness.
          </div>
        ) : null}

        <AuditTrailTable
          entries={data?.entries ?? []}
          loading={loading && !data}
          emptyLabel="No recorded actions for your delegated team yet."
        />

        {data?.nextCursor ? (
          <button className="btn btn-ghost" style={{ marginTop: 16 }} disabled={loading} onClick={() => void load(appliedQuery, data.nextCursor)}>
            {loading ? 'Loading…' : 'Load older events'}
          </button>
        ) : null}
      </OpsSection>
    </div>
  );
}

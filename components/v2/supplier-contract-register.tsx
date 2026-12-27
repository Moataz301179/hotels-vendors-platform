'use client';

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { Chip, OpsEmpty, OpsSection, OpsTable, type OpsColumn } from '@/components/ops/primitives';

/** Contracting targets, on the shared operational primitives. */

type OperatingArea = { code: string; group: string; subcategory: string };
type Candidate = {
  id: string;
  name: string;
  candidateType: string;
  website: string | null;
  sourceUrl: string;
  sourceObservedAt: string;
  status: string;
  operatingAreas: OperatingArea[];
};
type Register = {
  candidates: Candidate[];
  coverage: Array<{ group: string; listings: number }>;
  boundary: string;
};

const columns: OpsColumn[] = [
  { key: 'organization', label: 'Organization' },
  { key: 'areas', label: 'Operating areas' },
  { key: 'status', label: 'Status' },
  { key: 'source', label: 'Source' },
];

export function SupplierContractRegister() {
  const [data, setData] = useState<Register | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const register = await requestJson<Register>('/api/v2/admin/supplier-register');
    setData(register);
    return register;
  }

  useEffect(() => {
    let active = true;
    requestJson<Register>('/api/v2/admin/supplier-register')
      .then((register) => {
        if (active) setData(register);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load the contracting register.');
      });
    return () => {
      active = false;
    };
  }, []);

  async function importRegister() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await requestJson<{ imported: number }>('/api/v2/admin/supplier-register', { method: 'POST' });
      setMessage(`${result.imported} contracting targets are ready for review.`);
      setData(await load());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load the staging register.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="supplier-register">
      <OpsSection
        title="Organizations to approach"
        count={data?.candidates.length}
        hint={data?.boundary ?? 'These records stay inside administration. Hotels do not see them.'}
      >
        <div className="ops-toolbar">
          <div className="ops-toolbar-controls">
            {(data?.coverage ?? []).map((area) => (
              <Chip key={area.group} label={`${area.listings} · ${area.group}`} />
            ))}
          </div>
          <button className="btn btn-blue" type="button" disabled={busy} onClick={() => void importRegister()}>
            {busy ? 'Loading register…' : 'Load staging register'}
          </button>
        </div>

        {error ? <div className="workspace-status" role="alert">{error}</div> : null}
        {message ? <div className="workspace-status" role="status">{message}</div> : null}

        {!data ? (
          <p className="ops-toolbar-summary" role="status">Loading contracting targets…</p>
        ) : (
          <OpsTable
            columns={columns}
            rows={data.candidates.map((candidate) => ({
              key: candidate.id,
              cells: {
                organization: (
                  <>
                    <strong>{candidate.name}</strong>
                    <br />
                    <small className="muted">{candidate.candidateType.replaceAll('_', ' ').toLowerCase()}</small>
                  </>
                ),
                areas: candidate.operatingAreas.map((area) => area.group).join(', ') || <span className="muted">Unmatched</span>,
                status: <Chip label={candidate.status} />,
                source: (
                  <a href={candidate.website ?? candidate.sourceUrl}>
                    {candidate.website ?? candidate.sourceUrl}
                  </a>
                ),
              },
            }))}
            empty={
              <OpsEmpty
                title="No contracting targets are loaded"
                hint="Use the staging register to bring the reviewed public-source list into this panel."
              />
            }
          />
        )}
      </OpsSection>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { Chip, OpsEmpty, OpsSection, OpsTable, type OpsColumn } from '@/components/ops/primitives';

/** Stored funding evidence, on the shared operational primitives. */

type FundingData = {
  requests: Array<{ id: string; status: string; requestedAmount: string | null; requestedAt: string; factoringCompanyId: string }>;
  companies: Array<{ id: string; name: string }>;
};

const columns: OpsColumn[] = [
  { key: 'reference', label: 'Reference' },
  { key: 'partner', label: 'Partner' },
  { key: 'amount', label: 'Requested amount', align: 'right' },
  { key: 'status', label: 'Recorded status' },
];

const money = (value: string | null) =>
  value === null
    ? 'Not recorded'
    : `${Number(value).toLocaleString('en-EG', { maximumFractionDigits: 2 })} EGP`;

export function FundingEvidence() {
  const [data, setData] = useState<FundingData | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    setData(await requestJson<FundingData>('/api/v2/funding'));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void load().catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : 'Unable to load evidence.');
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  return (
    <OpsSection title="Funding evidence" count={data?.requests.length} hint="What a funder has been asked for, and what the platform recorded against each request.">
      {error ? (
        <div className="workspace-status" role="alert">
          {error}{' '}
          <button className="btn btn-ghost" type="button" onClick={() => void load()}>Retry</button>
        </div>
      ) : !data ? (
        <p className="ops-toolbar-summary" role="status">Loading evidence…</p>
      ) : (
        <OpsTable
          columns={columns}
          rows={data.requests.map((request) => ({
            key: request.id,
            cells: {
              reference: <small>{request.id}</small>,
              partner: data.companies.find((company) => company.id === request.factoringCompanyId)?.name ?? <span className="muted">Not recorded</span>,
              amount: money(request.requestedAmount),
              status: <Chip label={request.status} />,
            },
          }))}
          empty={<OpsEmpty title="No funding evidence is stored for this organization" hint="Evidence appears once a funder has been asked to finance an invoice." />}
        />
      )}
    </OpsSection>
  );
}

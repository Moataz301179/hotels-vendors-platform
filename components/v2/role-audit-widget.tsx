'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { requestJson } from '@/lib/v2-http';
import { useLanguage } from '@/lib/i18n/language-context';
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Chip, OpsEmpty, OpsSection, OpsTable, type OpsColumn } from '@/components/ops/primitives';

/** Delegated-team audit widget, on the shared operational primitives. */

interface AuditSummary {
  entries: {
    id: string;
    createdAt: string;
    entityName: string | null;
    entityId: string;
    actionType: string | null;
    actorRole: string | null;
  }[];
  total: number;
  verification: { valid: boolean; totalEntries: number } | null;
}

export function RoleAuditWidget() {
  const { t, tx } = useLanguage();
  const [data, setData] = useState<AuditSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const result = await requestJson<AuditSummary>('/api/v2/audit/delegated?limit=5');
      setData(result);
      setDenied(false);
    } catch (cause) {
      // A 403 means the caller lacks audit:read. The widget is rendered on
      // dashboards for roles that may not hold that permission; fail silently
      // rather than surfacing an authorization error to an operator who was
      // never expecting an audit widget.
      const status = (cause as { status?: number })?.status;
      if (status === 403) {
        setData(null);
        setDenied(true);
        return;
      }
      setError(cause instanceof Error ? cause.message : 'Unable to load audit records.');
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

  if (denied) return null;

  const columns: OpsColumn[] = [
    { key: 'time', label: tx('Time') },
    { key: 'entity', label: tx('Entity') },
    { key: 'action', label: tx('Action') },
    { key: 'actor', label: tx('Actor role') },
  ];

  return (
    <div className="role-audit-widget">
      <OpsSection
        title={tx('Actions taken by your authorized members')}
        count={data?.total}
        hint={tx('Delegated team audit')}
      >
        {loading ? (
          <p className="ops-toolbar-summary" role="status">
            <RefreshCw size={14} className="animate-spin inline mr-1" /> {tx('Loading…')}
          </p>
        ) : error ? (
          <div className="workspace-status" role="alert">
            <AlertTriangle size={16} /> {tx(error)}
          </div>
        ) : (
          <>
            {data?.verification ? (
              <div className="workspace-status" role="status" style={{ marginBottom: 12 }}>
                {data.verification.valid ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                {data.verification.valid ? tx('Stored record hashes match.') : tx('A stored record hash does not match.')}{' '}
                {t('dash.recordsChecked', { n: data.verification.totalEntries })}
              </div>
            ) : null}

            <OpsTable
              columns={columns}
              rows={(data?.entries ?? []).map((entry) => ({
                key: entry.id,
                cells: {
                  time: <span className="muted">{new Date(entry.createdAt).toLocaleString('en-GB')}</span>,
                  entity: (
                    <>
                      {entry.entityName ?? tx('Record')}
                      <br />
                      <small className="muted">{entry.entityId.slice(0, 12)}…</small>
                    </>
                  ),
                  action: <Chip label={tx((entry.actionType ?? 'Not recorded').replaceAll('_', ' '))} />,
                  actor: <span className="muted">{tx((entry.actorRole ?? 'System').replaceAll('_', ' '))}</span>,
                },
              }))}
              empty={<OpsEmpty title={tx('No recorded actions for your delegated team yet.')} />}
            />

            <div style={{ marginTop: 12 }}>
              <Link href="/audit" className="btn btn-ghost">{tx('Open full audit →')}</Link>
            </div>
          </>
        )}
      </OpsSection>
    </div>
  );
}

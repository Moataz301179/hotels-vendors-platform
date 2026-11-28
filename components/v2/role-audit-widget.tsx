'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { requestJson } from '@/lib/v2-http';
import { useLanguage } from '@/lib/i18n/language-context';
import { ShieldCheck, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface AuditSummary {
  entries: { id: string; createdAt: string; entityName: string | null; entityId: string; actionType: string | null; actorRole: string | null }[];
  total: number;
  verification: { valid: boolean; totalEntries: number } | null;
}

export function RoleAuditWidget({ canReadAudit = true }: { canReadAudit?: boolean } = {}) {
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
    } catch (e) {
      // A 403 means the caller lacks audit:read. The widget is rendered on
      // dashboards for roles that may not hold that permission; fail silently
      // rather than surfacing an authorization error to an operator who was
      // never expecting an audit widget.
      const status = (e as { status?: number })?.status;
      if (status === 403) { setData(null); setDenied(true); return; }
      setError(e instanceof Error ? e.message : 'Unable to load audit records.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!canReadAudit) { setDenied(true); setLoading(false); return; }
    let active = true;
    load().catch(e => { if (active) setError(e instanceof Error ? e.message : 'Unable to load.'); });
    return () => { active = false; };
  }, [canReadAudit]);

  if (!canReadAudit || denied) return null;

  if (loading) return (
    <div className="card role-audit-widget" style={{ padding: 20 }}>
      <div className="workspace-section-heading"><div><span className="eyebrow">{tx('Delegated team audit')}</span><h2>{tx('Actions taken by your authorized members')}</h2></div></div>
      <p className="workspace-empty" role="status"><RefreshCw size={16} className="animate-spin inline mr-1" /> {tx('Loading…')}</p>
    </div>
  );

  if (error) return (
    <div className="card role-audit-widget" style={{ padding: 20 }}>
      <div className="workspace-section-heading"><div><span className="eyebrow">{tx('Delegated team audit')}</span><h2>{tx('Actions taken by your authorized members')}</h2></div></div>
      <div className="workspace-status" role="alert"><AlertTriangle size={16} /> {tx(error)}</div>
    </div>
  );

  return (
    <div className="card role-audit-widget" style={{ padding: 20 }}>
      <div className="workspace-section-heading" style={{ marginBottom: 12 }}>
        <div>
          <span className="eyebrow">{tx('Delegated team audit')}</span>
          <h2>{tx('Actions taken by your authorized members')}</h2>
        </div>
        <Link href="/audit" className="btn btn-ghost" style={{ minWidth: 'auto' }}>{tx('Open full audit →')}</Link>
      </div>

      {data?.verification && (
        <div className="workspace-status" role="status" style={{ marginBottom: 12 }}>
          {data.verification.valid ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          {data.verification.valid ? tx('Stored record hashes match.') : tx('A stored record hash does not match.')}{' '}
          {t('dash.recordsChecked', { n: data.verification.totalEntries })}
        </div>
      )}

      {(data?.entries.length ?? 0) === 0 ? (
        <p className="workspace-empty">{tx('No recorded actions for your delegated team yet.')}</p>
      ) : (
        <table className="table">
          <thead><tr><th>{tx('Time')}</th><th>{tx('Entity')}</th><th>{tx('Action')}</th><th>{tx('Actor role')}</th></tr></thead>
          <tbody>
            {data?.entries.map(a => (
              <tr key={a.id}>
                <td className="text-xs text-foreground-muted">{new Date(a.createdAt).toLocaleString('en-GB')}</td>
                <td>{a.entityName ?? tx('Record')}<br /><span className="text-xs text-foreground-muted">{a.entityId.slice(0, 12)}…</span></td>
                <td><span className="pill">{tx((a.actionType ?? 'Not recorded').replaceAll('_', ' '))}</span></td>
                <td className="text-xs text-foreground-muted">{tx((a.actorRole ?? 'System').replaceAll('_', ' '))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
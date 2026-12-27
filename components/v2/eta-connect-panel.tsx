'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, RefreshCw, FileText } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import { Chip, OpsEmpty, OpsSection, OpsTable, type OpsColumn } from '@/components/ops/primitives';

interface ImportRecord {
  id: string;
  sourceType: string;
  sourceReference: string;
  recordCount: number;
  status: string;
  createdAt: string;
}

export function EtaConnectPanel() {
  const [imports, setImports] = useState<ImportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ sourceType: 'ETA_EINVOICE_FEED', sourceReference: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await requestJson<{ imports: ImportRecord[] }>('/api/v2/hotel/e-invoices/ingest');
      setImports(data.imports || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load e-invoice imports.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await requestJson('/api/v2/hotel/e-invoices/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sourceType: form.sourceType,
          sourceReference: form.sourceReference,
          payloadSummary: {
            contentDigest: '0'.repeat(64),
            documentCount: 0,
          },
          recordCount: 0,
        }),
      });
      setMessage('E-invoice intake request recorded. This is not confirmation that an ETA connection is active.');
      setForm({ sourceType: 'ETA_EINVOICE_FEED', sourceReference: '' });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to connect e-invoice feed.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="workspace-empty" role="status"><RefreshCw size={20} className="animate-spin mx-auto mb-2" /> Loading e-invoice imports…</div>;

  const columns: OpsColumn[] = [
    { key: 'source', label: 'Source' },
    { key: 'reference', label: 'Reference' },
    { key: 'records', label: 'Records', align: 'right' },
    { key: 'status', label: 'Status' },
    { key: 'recorded', label: 'Recorded' },
  ];

  return (
    <div className="eta-connect-panel">
      {error && <div className="workspace-status" role="alert"><AlertTriangle size={16} /> {error}</div>}
      {message && <div className="workspace-status" role="status"><CheckCircle2 size={16} /> {message}</div>}

      <OpsSection
        title="Submit a new import request"
        hint="Use this only for an organization-authorized source. Recording a request does not verify ETA registration, credentials, e-seal, or an active connection."
      >
        <form onSubmit={submit} className="ops-form">
          <label className="ops-field">
            Source type
            <select value={form.sourceType} onChange={e => setForm({ ...form, sourceType: e.target.value })}>
              <option value="ETA_EINVOICE_FEED">ETA E-Invoice Feed</option>
              <option value="ERP_EXPORT">ERP Export</option>
              <option value="CSV_PORTAL">CSV Portal</option>
            </select>
          </label>
          <label className="ops-field">
            Source reference
            <input required maxLength={160} value={form.sourceReference} placeholder="e.g. ETA-tenant-abc123" onChange={e => setForm({ ...form, sourceReference: e.target.value })} />
          </label>
          <div>
            <button type="submit" className="btn btn-blue" disabled={busy}>{busy ? 'Recording…' : 'Record import request'}</button>
          </div>
        </form>
      </OpsSection>

      <OpsSection
        title="Recorded import requests"
        count={imports.length}
        hint="Recording a request does not activate a connection."
      >
        <OpsTable
          columns={columns}
          rows={imports.map((imp) => ({
            key: imp.id,
            cells: {
              source: (<><FileText size={14} className="inline mr-1" />{imp.sourceType.replaceAll('_', ' ').toLowerCase()}</>),
              reference: <small>{imp.sourceReference}</small>,
              records: imp.recordCount,
              status: <Chip label={imp.status} />,
              recorded: <span className="muted">{new Date(imp.createdAt).toLocaleDateString('en-GB')}</span>,
            },
          }))}
          empty={
            <OpsEmpty
              title="No import request is recorded yet"
              hint="Recording one does not activate a connection; it records an authorized request for review."
            />
          }
        />
      </OpsSection>

      <OpsSection title="What happens after intake">
        <ol className="ops-list" style={{ paddingLeft: 18, listStyle: 'decimal', display: 'grid', gap: 8 }}>
          <li>An authorized organization submits a source reference and records the purpose for import.</li>
          <li>HotelsVendors records the intake request as pending; this does not validate ETA credentials or establish a live government connection.</li>
          <li>Only a separately verified and authorized source may be ingested for organization-scoped analysis.</li>
          <li>Any future procurement insight remains reviewable; it does not create an automatic award or commercial commitment.</li>
        </ol>
      </OpsSection>
    </div>
  );
}

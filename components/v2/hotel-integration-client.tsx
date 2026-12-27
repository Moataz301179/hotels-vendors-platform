'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, FileSpreadsheet, RotateCcw, Server, ShieldCheck, XCircle } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';
import styles from './hotel-integration.module.css';
import { Chip, OpsEmpty, OpsTable, type OpsColumn } from '@/components/ops/primitives';

const connectorColumns: OpsColumn[] = [
  { key: 'adapter', label: 'Adapter' },
  { key: 'status', label: 'Status' },
  { key: 'config', label: 'Configuration' },
  { key: 'lastSync', label: 'Last sync' },
  { key: 'error', label: 'Error' },
  { key: 'action', label: 'Action' },
];

type Connector = {
  id: string;
  hotelId: string;
  adapterType: string;
  status: string;
  config: Record<string, unknown>;
  credentialsRef: string | null;
  lastSyncAt: string | null;
  lastError: string | null;
};

export function HotelIntegrationClient() {
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [manual, setManual] = useState({ occupancy: '', stockDays: '', consumption: '' });

  useEffect(() => {
    let active = true;
    requestJson<{ connectors: Connector[] }>('/api/v2/hotel/connectors')
      .then(r => { if (active) { setConnectors(r.connectors ?? []); setLoading(false); } })
      .catch(e => { if (active) { setError(e instanceof Error ? e.message : 'Failed to load connectors'); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const handleSync = async (connectorId: string) => {
    setError('');
    try {
      await requestJson(`/api/v2/hotel/connectors/${connectorId}/sync`, { method: 'POST' });
      alert('Sync triggered (stub)');
    } catch (e) { setError(e instanceof Error ? e.message : 'Sync failed'); }
  };

  const handleExcel = async () => {
    if (!file) { setError('Choose Excel file'); return; }
    setError('');
    try {
      await requestJson('/api/v2/hotel/excel-import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ filename: file.name, size: file.size })
      });
      alert('Excel import queued (stub)');
      setFile(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Excel import failed'); }
  };

  const handleManual = async () => {
    setError('');
    try {
      await requestJson('/api/v2/hotel/manual-entry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(manual)
      });
      alert('Manual entry recorded (stub)');
      setManual({ occupancy: '', stockDays: '', consumption: '' });
    } catch (e) { setError(e instanceof Error ? e.message : 'Manual entry failed'); }
  };

  return <div className={styles.surface}>
    <header className={styles.hero}>
      <div>
        <span className="eyebrow">Hotel Integration</span>
        <h2>Opera / PMS / ERP — Stub ready. No real API yet.</h2>
        <p>Three paths: Connected (live sync stub), Excel upload, Manual wizard. All tenant-scoped, role Hotel only.</p>
      </div>
      <div className={styles.metrics} aria-label="Integration status">
        <div className={styles.metric}><span>Connectors</span><strong>{connectors.length}</strong></div>
        <div className={styles.metric}><span>Active</span><strong>{connectors.filter(c => c.status === 'ACTIVE').length}</strong></div>
        <div className={styles.metric}><span>Errors</span><strong>{connectors.filter(c => c.lastError).length}</strong></div>
      </div>
    </header>

    {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div>}

    <section className={styles.section} aria-labelledby="connectors-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Connectors</span>
          <h2 id="connectors-title">PMS / ERP connections</h2>
          <p>Adapter: OPERA, Cloudbeds, Mews, StayNTouch, Generic REST, File Drop. Status: Connected / Excel / Manual.</p>
        </div>
        <Server size={24} aria-hidden="true" />
      </div>
      {loading ? (
        <p className="ops-toolbar-summary" role="status">Loading connectors…</p>
      ) : (
        <OpsTable
          columns={connectorColumns}
          rows={connectors.map((c) => ({
            key: c.id,
            cells: {
              adapter: <Chip label={c.adapterType} tone={c.status === 'ACTIVE' ? 'positive' : 'warning'} />,
              status: <span className="muted">{c.status.toLowerCase()}</span>,
              config: <small className="muted">{JSON.stringify(c.config)}</small>,
              lastSync: c.lastSyncAt ? new Date(c.lastSyncAt).toLocaleString('en-GB') : <span className="muted">Never</span>,
              error: c.lastError ?? <span className="muted">—</span>,
              action: (
                <button className="btn btn-ghost" type="button" onClick={() => void handleSync(c.id)}>
                  <RotateCcw size={16} /> Sync (stub)
                </button>
              ),
            },
          }))}
          empty={
            <OpsEmpty
              title="No connectors configured"
              hint="A connector is added from the administrator desk once a property provides PMS or ERP credentials."
            />
          }
        />
      )}
    </section>

    <section className={styles.section} aria-labelledby="excel-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Excel upload</span>
          <h2 id="excel-title">Stock / Occupancy via Excel</h2>
          <p>Upload Excel with columns: sku, barcode, qty, occupancy, stockDays, consumption. Stub import — human confirms.</p>
        </div>
        <FileSpreadsheet size={24} aria-hidden="true" />
      </div>
      <div className={styles.uploadArea}>
        <input type="file" accept=".xlsx,.xls" onChange={e => setFile(e.target.files?.[0] ?? null)} hidden id="hotel-file" />
        <label htmlFor="hotel-file" className={styles.btnUpload}>
          <FileSpreadsheet size={20} aria-hidden="true" /> Choose Excel
        </label>
        <button className="btn btn-blue" onClick={handleExcel} disabled={!file || loading}>
          {loading ? 'Importing…' : 'Import (stub)'}
        </button>
      </div>
    </section>

    <section className={styles.section} aria-labelledby="manual-title">
      <div className={styles.sectionHead}>
        <div>
          <span className="eyebrow">Manual wizard</span>
          <h2 id="manual-title">Quick manual entry</h2>
          <p>Occupancy %, stock days left, consumption rate. No file, no integration needed.</p>
        </div>
        <CheckCircle2 size={24} aria-hidden="true" />
      </div>
      <div className={styles.form}>
        <label>Occupancy % <input type="number" min="0" max="100" value={manual.occupancy} onChange={e => setManual({ ...manual, occupancy: e.target.value })} placeholder="78" /></label>
        <label>Stock days left <input type="number" min="0" value={manual.stockDays} onChange={e => setManual({ ...manual, stockDays: e.target.value })} placeholder="4" /></label>
        <label>Consumption rate / day <input type="number" step="0.1" value={manual.consumption} onChange={e => setManual({ ...manual, consumption: e.target.value })} placeholder="12.5" /></label>
        <button className="btn btn-blue" onClick={handleManual} disabled={loading}>Record (stub)</button>
      </div>
    </section>

    <p className={styles.disclaimer}>
      Hotels Vendors operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.
    </p>
  </div>;
}
'use client';

import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

type DocumentRow = {
  id: string;
  auditorName: string;
  auditDate: string;
  status: string;
  reportUrl: string | null;
  notes: string | null;
};

type SupplierRow = {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string;
  commercialReg: string | null;
  city: string;
  governorate: string;
  address: string | null;
  phone: string | null;
  email: string;
  certifications: string | null;
  website: string | null;
  isVerified: boolean;
  status: string;
  tenantVerificationStatus: string | null;
  verificationNote: string | null;
  verificationDecidedAt: string | null;
  createdAt: string;
  documents: DocumentRow[];
};

const EVIDENCE = [
  { id: 'tax_id', label: 'Tax ID checked against the supplier record' },
  { id: 'commercial_reg', label: 'Commercial registration checked' },
  { id: 'legal_name', label: 'Legal name matches the operating identity' },
  { id: 'address', label: 'Operating address checked' },
  { id: 'contact', label: 'Contact details reach the supplier' },
  { id: 'documents', label: 'Supporting documents reviewed' },
];

function stateLabel(row: SupplierRow) {
  if (row.isVerified && row.tenantVerificationStatus === 'VERIFIED') return 'Verified for financial activity';
  if (row.tenantVerificationStatus === 'REJECTED') return 'Declined at review';
  return 'Awaiting review';
}

export function SupplierVerificationReview() {
  const [rows, setRows] = useState<SupplierRow[] | null>(null);
  const [message, setMessage] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [evidence, setEvidence] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    const data = await requestJson<{ suppliers: SupplierRow[] }>('/api/v2/suppliers/verification');
    setRows(data.suppliers ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    requestJson<{ suppliers: SupplierRow[] }>('/api/v2/suppliers/verification')
      .then((data) => { if (active) setRows(data.suppliers ?? []); })
      .catch((e) => { if (active) setMessage(e instanceof Error ? e.message : 'Unable to load suppliers awaiting review.'); });
    return () => { active = false; };
  }, []);

  function toggleEvidence(supplierId: string, item: string) {
    setEvidence((current) => {
      const selected = current[supplierId] ?? [];
      return { ...current, [supplierId]: selected.includes(item) ? selected.filter((value) => value !== item) : [...selected, item] };
    });
  }

  function startReview(row: SupplierRow) {
    setOpenId(row.id);
    setNote(row.verificationNote ?? '');
    setEvidence({ ...evidence, [row.id]: [] });
  }

  async function decide(row: SupplierRow, decision: 'APPROVE' | 'REJECT') {
    const selected = evidence[row.id] ?? [];
    if (note.trim().length < 10) { setMessage('Record a review note of at least 10 characters before submitting a decision.'); return; }
    if (decision === 'APPROVE' && !selected.includes('tax_id')) { setMessage('Confirm the tax identity before verifying a supplier.'); return; }
    setBusy(row.id);
    try {
      await requestJson('/api/v2/suppliers/verification', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: row.id, decision, reviewNote: note, evidenceReviewed: selected }),
      });
      setMessage(decision === 'APPROVE'
        ? `${row.name} is verified. Catalogue and stock are now eligible for financial activity.`
        : `${row.name} was declined. The reason is recorded and shown to the supplier.`);
      await load();
      setOpenId(null);
      setNote('');
      setEvidence({});
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to record the decision.');
    } finally {
      setBusy('');
    }
  }

  return <section className="card" style={{ padding: 24, marginTop: 24 }}>
    <div className="workspace-section-heading">
      <div>
        <div className="eyebrow">Trust &amp; access</div>
        <h2>Vendor verification review</h2>
        <p>A Vendor becomes eligible to trade only when an operator records a decision here. The reviewer, the time, the evidence examined and the reason are written to the audit log, and the reason is shown to the supplier.</p>
      </div>
    </div>

    {message && <p className="workspace-status" role="status">{message}</p>}

    {rows === null ? <p className="muted">Loading supplier records…</p> : rows.length === 0 ? <p className="muted">No supplier records are available for review.</p> : rows.map((row) => {
      const selected = evidence[row.id] ?? [];
      const decided = Boolean(row.verificationDecidedAt);
      return <article key={row.id} className="admin-review-row">
        <div>
          <strong>{row.name}</strong>
          <p className="muted">{row.legalName || 'No legal name recorded'} · Tax ID {row.taxId} · {row.city}, {row.governorate}</p>
          <p className="muted">{stateLabel(row)} · registered {new Date(row.createdAt).toLocaleDateString()}</p>
        </div>

        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBlock: 16 }}>
          <div><dt className="eyebrow">Commercial registration</dt><dd>{row.commercialReg || 'Not recorded'}</dd></div>
          <div><dt className="eyebrow">Operating address</dt><dd>{row.address || 'Not recorded'}</dd></div>
          <div><dt className="eyebrow">Contact</dt><dd>{row.phone || 'No phone'} · {row.email}</dd></div>
          <div><dt className="eyebrow">Certifications</dt><dd>{row.certifications || 'None recorded'}</dd></div>
          <div><dt className="eyebrow">Verified website</dt><dd>{row.website || 'Not recorded'}</dd></div>
          <div><dt className="eyebrow">Workspace tax status</dt><dd>{row.tenantVerificationStatus || 'Not set'}</dd></div>
        </dl>

        <div>
          <p className="eyebrow">Supporting documents</p>
          {row.documents.length === 0
            ? <p className="muted">No audit documents are attached to this supplier. The reviewer decides on the identity fields above and says so in the note.</p>
            : <ul>{row.documents.map((doc) => <li key={doc.id}>
                {doc.auditorName} · {new Date(doc.auditDate).toLocaleDateString()} · {doc.status}
                {doc.reportUrl ? <> · <a href={doc.reportUrl} target="_blank" rel="noreferrer">report</a></> : null}
                {doc.notes ? <> · {doc.notes}</> : null}
              </li>)}</ul>}
        </div>

        {decided && <p className="muted">Last decision {new Date(row.verificationDecidedAt as string).toLocaleString()}: {row.verificationNote}</p>}

        {openId !== row.id ? <div className="admin-review-actions">
          <button className="btn btn-blue" disabled={busy === row.id} onClick={() => startReview(row)}>{decided ? 'Review again' : 'Review supplier'}</button>
        </div> : <div className="admin-review-form">
          <fieldset style={{ border: '1px solid var(--line)', padding: 12, marginBlock: 12 }}>
            <legend className="eyebrow">Evidence examined</legend>
            {EVIDENCE.map((item) => <label key={item.id} className="admin-review-check">
              <input type="checkbox" checked={selected.includes(item.id)} onChange={() => toggleEvidence(row.id, item.id)} /> {item.label}
            </label>)}
          </fieldset>
          <label>Review note, shown to the supplier
            <textarea autoFocus minLength={10} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="What was checked, and the reason for the decision." />
          </label>
          <div className="admin-review-actions">
            <button className="btn btn-blue" disabled={busy === row.id} onClick={() => void decide(row, 'APPROVE')}>Verify supplier</button>
            <button className="btn btn-ghost" disabled={busy === row.id} onClick={() => void decide(row, 'REJECT')}>Decline with reason</button>
            <button className="btn btn-ghost" disabled={busy === row.id} onClick={() => { setOpenId(null); setNote(''); }}>Cancel</button>
          </div>
        </div>}
      </article>;
    })}
  </section>;
}

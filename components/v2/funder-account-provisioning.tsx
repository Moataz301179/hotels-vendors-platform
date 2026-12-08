'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { requestJson } from '@/lib/v2-http';

type Account = {
  id: string; email: string; name: string; status: string; clerkUserId: boolean;
  factoringCompany: { name: string; status: string } | null;
};
type Funder = { id: string; name: string; eligibility: { selectable: boolean } };

/**
 * Administrator-only provisioning of funder console accounts.
 *
 * Creating the account does not make the funder selectable on any order: that
 * needs recorded FRA evidence on the funder network register, and the person
 * must still sign in and be approved in the organization review queue.
 */
export function FunderAccountProvisioning() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [funders, setFunders] = useState<Funder[]>([]);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [accountData, funderData] = await Promise.all([
        requestJson<{ accounts: Account[] }>('/api/v2/admin/funder-accounts'),
        requestJson<{ funders: Funder[] }>('/api/v2/funding/network-register'),
      ]);
      setAccounts(accountData.accounts ?? []);
      setFunders(funderData.funders ?? []);
      setStatus('');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to load funder accounts.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus('Creating the funder account…');
    try {
      const payload = companyId
        ? { email: email.trim(), name: name.trim(), factoringCompanyId: companyId }
        : { email: email.trim(), name: name.trim(), companyName: companyName.trim(), taxId: taxId.trim() };
      const result = await requestJson<{ account: { email: string }; nextStep?: string }>('/api/v2/admin/funder-accounts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setStatus(`Account created for ${result.account.email}. ${result.nextStep ?? 'The person signs in with that email; approve the pending registration before it can act.'}`);
      setEmail(''); setName(''); setCompanyName(''); setTaxId(''); setCompanyId('');
      await load();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The funder account was not created.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="card" style={{ padding: 24, marginTop: 24 }}>
    <div className="workspace-section-heading">
      <div>
        <div className="eyebrow">Trust &amp; access</div>
        <h2>Funder console accounts</h2>
        <p>A funder is never a public signup. Create the company and its first account here; the person signs in with that email and is approved in the queue above. Creating an account does not make the funder selectable on an order.</p>
      </div>
    </div>
    <form className="workspace-form" onSubmit={submit}>
      <label>Funder company
        <select value={companyId} onChange={event => setCompanyId(event.target.value)}>
          <option value="">Create a new funder company</option>
          {funders.map(funder => <option key={funder.id} value={funder.id}>{funder.name}</option>)}
        </select>
      </label>
      {companyId ? null : <>
        <label>Company name<input required value={companyName} onChange={event => setCompanyName(event.target.value)} /></label>
        <label>Tax ID<input required value={taxId} onChange={event => setTaxId(event.target.value)} /></label>
      </>}
      <label>Person&apos;s name<input required value={name} onChange={event => setName(event.target.value)} /></label>
      <label>Person&apos;s email<input required type="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
      <div className="workspace-form-actions">
        <button className="btn btn-blue" disabled={busy}>{busy ? 'Creating…' : 'Create funder account'}</button>
      </div>
    </form>
    {status ? <p className="workspace-status" role="status">{status}</p> : null}
    {accounts.length ? <div className="workspace-table" role="table" aria-label="Funder console accounts">
      {accounts.map(account => <div className="workspace-table-row" role="row" key={account.id}>
        <span role="cell"><strong>{account.name}</strong><br /><small className="muted">{account.email}</small></span>
        <span role="cell">{account.factoringCompany?.name ?? 'No company'}</span>
        <span role="cell">{account.status.replaceAll('_', ' ').toLowerCase()}</span>
        <span role="cell">{account.clerkUserId ? 'Signed in once' : 'Has not signed in'}</span>
      </div>)}
    </div> : <p className="muted">No funder console account exists yet.</p>}
  </section>;
}

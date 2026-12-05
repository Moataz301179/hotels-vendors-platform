'use client';

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';

type Profile = { website: string | null; isVerified: boolean; name: string };

export function SupplierWebsiteCard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [value, setValue] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    requestJson<{ supplier: Profile }>('/api/v2/supplier/profile')
      .then((data) => { if (!active) return; setProfile(data.supplier); setValue(data.supplier.website ?? ''); })
      .catch(() => { if (active) setProfile(null); });
    return () => { active = false; };
  }, []);

  async function save() {
    setBusy(true);
    setMessage('');
    try {
      const data = await requestJson<{ supplier: Profile; unchanged: boolean }>('/api/v2/supplier/profile', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ website: value }),
      });
      setProfile(data.supplier);
      setValue(data.supplier.website ?? '');
      setMessage(data.unchanged ? 'This website is already recorded.' : 'Website recorded.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to record the website.');
    } finally {
      setBusy(false);
    }
  }

  if (!profile) return null;

  return <section className="card" style={{ padding: 20, marginTop: 16 }}>
    <div className="eyebrow">Operating identity</div>
    <h2>Your verified website</h2>
    <p className="muted">Product references are accepted only when the product image and its source page are hosted on this site. Record the site your catalogue is published on; a change is written to the audit trail.</p>
    <label style={{ display: 'block', marginBlock: 12 }}>Website address
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="https://your-supplier-site.example"
        maxLength={300}
        style={{ display: 'block', width: '100%', maxWidth: 480, padding: 10, marginTop: 6 }}
      />
    </label>
    <button className="btn btn-blue" onClick={save} disabled={busy || value.trim().length === 0}>{busy ? 'Saving…' : 'Record website'}</button>
    {message && <p role="status">{message}</p>}
    <p className="muted">{profile.website ? `Recorded: ${profile.website}` : 'No website recorded yet.'}</p>
  </section>;
}

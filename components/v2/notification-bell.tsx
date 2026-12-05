'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { requestJson } from '@/lib/v2-http';

type Item = { id: string; subject: string | null; body: string | null; createdAt: string; readAt: string | null; type: string };

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await requestJson<{ notifications: Item[]; unread: number }>('/api/v2/notifications');
      setItems(data.notifications ?? []);
      setUnread(data.unread ?? 0);
      setError('');
    } catch {
      setError('Notifications could not be loaded.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    function outside(event: MouseEvent) {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, [open]);

  async function markRead(id: string) {
    setBusy(true);
    try {
      await requestJson('/api/v2/notifications', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notificationId: id }) });
      await load();
    } catch { setError('That notification could not be marked as read.'); } finally { setBusy(false); }
  }

  async function markAll() {
    setBusy(true);
    try {
      for (const item of items.filter((candidate) => !candidate.readAt)) {
        await requestJson('/api/v2/notifications', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notificationId: item.id }) });
      }
      await load();
    } catch { setError('Some notifications could not be marked as read.'); } finally { setBusy(false); }
  }

  return <div ref={box} style={{ position: 'relative' }}>
    <button
      type="button"
      className="app-top-icon"
      aria-label={unread > 0 ? 'Notifications, ' + unread + ' unread' : 'Notifications'}
      aria-expanded={open}
      onClick={() => { setOpen((current) => !current); void load(); }}
      style={{ position: 'relative' }}
    >
      <Bell aria-hidden="true" />
      {unread > 0 ? <span aria-hidden="true" style={{ position: 'absolute', top: 4, right: 2, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8, background: '#0A7517', color: '#fff', fontSize: 10, lineHeight: '16px', textAlign: 'center', fontWeight: 600 }}>{unread > 9 ? '9+' : unread}</span> : null}
    </button>
    {open ? <div role="dialog" aria-label="Notifications" style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: 360, maxHeight: 400, overflowY: 'auto', background: '#fff', border: '1px solid #DAD8D8', borderRadius: 10, boxShadow: '0 12px 32px rgba(0,0,0,0.16)', zIndex: 60 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '12px 14px', borderBottom: '1px solid #EDEBE9' }}>
        <strong style={{ fontSize: 13, letterSpacing: '.04em', textTransform: 'uppercase', color: '#6b6770' }}>Notifications</strong>
        {unread > 0 ? <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void markAll()} style={{ fontSize: 12 }}>Mark all read</button> : null}
      </div>
      {error ? <p role="alert" style={{ margin: 0, padding: '12px 14px', fontSize: 13, color: '#8a1c1c' }}>{error}</p> : null}
      {items.length === 0 && !error ? <p style={{ margin: 0, padding: '16px 14px', fontSize: 13, color: '#6b6770' }}>No notifications yet.</p> : null}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {items.map((item) => <li key={item.id} style={{ padding: '12px 14px', borderBottom: '1px solid #F3F1EF', background: item.readAt ? '#fff' : '#F7FAF7' }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#1a1a1a' }}>{item.subject ?? item.type.replaceAll('_', ' ')}</p>
          {item.body ? <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#4a4750', lineHeight: 1.45 }}>{item.body}</p> : null}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
            <small style={{ color: '#6b6770', fontSize: 11.5 }}>{new Date(item.createdAt).toLocaleString()}</small>
            {item.readAt ? <small style={{ color: '#0A7517', fontSize: 11.5 }}>Read</small> : <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void markRead(item.id)} style={{ fontSize: 12 }}>Mark read</button>}
          </div>
        </li>)}
      </ul>
    </div> : null}
  </div>;
}

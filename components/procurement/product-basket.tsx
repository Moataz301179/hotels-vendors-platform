'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import {
  persistRequestList,
  readRequestList,
  removeRecordedRequestListItems,
  setRequestListQuantity,
  type RequestListItem,
} from '@/lib/procurement/request-list';

type Status = 'loading' | 'ready' | 'submitting' | 'complete' | 'error';

/**
 * The hotel's product basket. It is the same sourcing list the console shows,
 * so a product added there appears here. Each product becomes its own sealed
 * request, posted with the product id and the chosen response window.
 */
export function ProductBasket() {
  const [items, setItems] = useState<RequestListItem[]>([]);
  const [responseWindowHours, setResponseWindowHours] = useState(24);
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<Status>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setItems(readRequestList());
    setStatus('ready');
  }, []);

  function update(next: RequestListItem[]) {
    setItems(next);
    persistRequestList(next);
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!items.length) return;
    setStatus('submitting');
    setMessage('');
    const submission = items.map((item) => (item.idempotencyKey ? item : { ...item, idempotencyKey: crypto.randomUUID() }));
    update(submission);
    const recorded: string[] = [];
    try {
      for (const item of submission) {
        await requestJson('/api/v2/rfq', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-idempotency-key': item.idempotencyKey! },
          body: JSON.stringify({
            productId: item.id,
            quantity: item.quantity,
            responseWindowHours,
            deliveryLocation: deliveryLocation.trim() || undefined,
            notes: notes.trim() || undefined,
          }),
        });
        recorded.push(item.id);
      }
      update(removeRecordedRequestListItems(submission, recorded));
      setStatus('complete');
      setMessage(`${recorded.length} sealed sourcing request${recorded.length === 1 ? '' : 's'} recorded.`);
    } catch (error) {
      update(removeRecordedRequestListItems(submission, recorded));
      setStatus('error');
      const reason = error instanceof Error ? error.message : 'The request was not accepted.';
      setMessage(recorded.length
        ? `${recorded.length} request${recorded.length === 1 ? ' was' : 's were'} recorded. The rest stayed in the basket and will not be sent twice. ${reason}`
        : reason);
    }
  }

  return (
    <section className="requirement-basket" aria-labelledby="product-basket-title">
      <header className="workspace-page-header">
        <div className="workspace-page-header-copy">
          <div className="eyebrow">Hotel basket</div>
          <h1 id="product-basket-title">Confirm the products you want quotes for.</h1>
          <p className="workspace-page-lead muted">Each product becomes its own sealed request. Nothing becomes an order until you approve it.</p>
        </div>
      </header>
      {status === 'loading' ? <p role="status">Loading your basket…</p> : null}
      {status !== 'loading' && items.length ? (
        <form className="card workspace-form" onSubmit={(event) => void send(event)} style={{ padding: 24 }}>
          <div className="workspace-request-list-items" style={{ gridColumn: '1 / -1' }}>
            {items.map((item) => (
              <div className="workspace-request-list-item" key={item.id}>
                <div><strong>{item.name}</strong><small>{item.sku} · {item.unitOfMeasure}</small></div>
                <label>Quantity
                  <input type="number" min={1} step={1} value={item.quantity} onChange={(event) => update(setRequestListQuantity(items, item.id, Number(event.target.value)))} />
                </label>
                <button type="button" className="btn btn-ghost" onClick={() => update(setRequestListQuantity(items, item.id, 0))}>Remove</button>
              </div>
            ))}
          </div>
          <label>Response window
            <select value={responseWindowHours} onChange={(event) => setResponseWindowHours(Number(event.target.value))}>
              <option value={4}>Same day, 4 hours</option>
              <option value={24}>Planned, 1 business day</option>
              <option value={72}>Technical or complex, 3 days</option>
            </select>
          </label>
          <label>Delivery location <span className="muted">(optional)</span>
            <input maxLength={240} value={deliveryLocation} onChange={(event) => setDeliveryLocation(event.target.value)} />
          </label>
          <label style={{ gridColumn: '1 / -1' }}>Notes <span className="muted">(optional)</span>
            <input maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
          <div style={{ gridColumn: '1 / -1' }}>
            <button className="btn btn-dark" disabled={status === 'submitting'}>
              {status === 'submitting' ? 'Recording requests…' : `Send ${items.length} sourcing request${items.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </form>
      ) : null}
      {message ? <p className="workspace-status" role={status === 'error' ? 'alert' : 'status'}>{message} {status === 'complete' ? <Link href="/workspace/marketplace">Open the sourcing workspace</Link> : null}</p> : null}
      {status !== 'loading' && !items.length && status !== 'complete' ? (
        <section className="workspace-status">
          <h2>Your basket is empty.</h2>
          <p>Add products from the sourcing workspace. They appear here and in its sourcing list.</p>
          <Link className="btn btn-dark" href="/workspace/marketplace">Open the sourcing workspace</Link>
        </section>
      ) : null}
    </section>
  );
}

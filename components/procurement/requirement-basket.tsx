'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { useLanguage } from '@/lib/i18n/language-context';
import { operatingCategory } from '@/lib/directory/operating-category';
import { BuyingPath } from '@/components/procurement/buying-path';
import {
  addCatalogReferenceToBasket,
  persistCatalogReferenceBasket,
  readCatalogReferenceBasket,
  removeCatalogReferenceBasketItems,
  setCatalogReferenceBasketQuantity,
  type CatalogReferenceBasketItem,
} from '@/lib/procurement/catalog-reference-basket';

type CatalogueReference = {
  id: string;
  name: string;
  category: string;
  subcategory: string | null;
  unitOfMeasure: string | null;
  purchaseUnit: string | null;
};

type DirectoryResponse = { profiles: CatalogueReference[] };
type Status = 'loading' | 'ready' | 'submitting' | 'complete' | 'error';
// Notes are stored as descriptors and localized at render, so the effect keeps its empty dependency list.
type Note = { kind: 'chooseFirst' | 'unavailable' | 'loadFail' | 'created' | 'partial' | 'createFail' | 'raw'; n?: number; raw?: string } | null;

/**
 * A private B2B requirement basket. It keeps only reviewed reference IDs and
 * quantities in the browser, rehydrates public specifications after sign-in,
 * and creates sealed RFQs rather than consumer payment orders.
 */
export function RequirementBasket() {
  const { t, tx } = useLanguage();
  const [items, setItems] = useState<CatalogReferenceBasketItem[]>([]);
  const [references, setReferences] = useState<Record<string, CatalogueReference>>({});
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [responseWindowHours, setResponseWindowHours] = useState(24);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<Status>('loading');
  const [note, setNote] = useState<Note>(null);
  const message = !note ? '' : note.kind === 'raw' ? (note.raw ?? '')
    : note.kind === 'chooseFirst' ? tx('Choose reviewed catalogue references before starting a sourcing request.')
    : note.kind === 'loadFail' ? tx('Unable to load the selected catalogue references.')
    : note.kind === 'createFail' ? tx('Unable to create the sourcing requests.')
    : note.kind === 'unavailable' ? t(note.n === 1 ? 'basket.unavailableOne' : 'basket.unavailableMany', { n: note.n ?? 0 })
    : note.kind === 'created' ? t(note.n === 1 ? 'basket.createdOne' : 'basket.createdMany', { n: note.n ?? 0 })
    : t(note.n === 1 ? 'basket.partialOne' : 'basket.partialMany', { n: note.n ?? 0 });

  function updateItems(next: CatalogReferenceBasketItem[]) {
    setItems(next);
    persistCatalogReferenceBasket(next);
  }

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const selectedReference = new URL(window.location.href).searchParams.get('catalogReference')?.trim();
      const storedItems = readCatalogReferenceBasket();
      const initialItems = selectedReference && !storedItems.some((item) => item.catalogReferenceId === selectedReference)
        ? addCatalogReferenceToBasket(storedItems, selectedReference)
        : storedItems;
      persistCatalogReferenceBasket(initialItems);
      setItems(initialItems);

      if (!initialItems.length) {
        setNote({ kind: 'chooseFirst' });
        setStatus('ready');
        return;
      }

      Promise.all(initialItems.map(async (item) => {
        const response = await requestJson<DirectoryResponse>(`/api/v2/directory?id=${encodeURIComponent(item.catalogReferenceId)}`);
        return [item.catalogReferenceId, response.profiles[0] ?? null] as const;
      })).then((resolved) => {
        if (!active) return;
        const visible = Object.fromEntries(resolved.filter((entry): entry is [string, CatalogueReference] => entry[1] !== null));
        const unavailable = resolved.filter(([, entry]) => entry === null).map(([id]) => id);
        const retained = unavailable.length ? removeCatalogReferenceBasketItems(initialItems, unavailable) : initialItems;
        if (unavailable.length) persistCatalogReferenceBasket(retained);
        setItems(retained);
        setReferences(visible);
        setNote(unavailable.length ? { kind: 'unavailable', n: unavailable.length } : null);
        setStatus('ready');
      }).catch((error: unknown) => {
        if (!active) return;
        setNote(error instanceof Error ? { kind: 'raw', raw: error.message } : { kind: 'loadFail' });
        setStatus('error');
      });
    });
    return () => { active = false; };
  }, []);

  const resolvedItems = useMemo(() => items.flatMap((item) => {
    const reference = references[item.catalogReferenceId];
    return reference ? [{ ...item, reference }] : [];
  }), [items, references]);

  async function createRfqs(event: React.FormEvent) {
    event.preventDefault();
    if (!resolvedItems.length) return;
    setStatus('submitting');
    setNote(null);
    const recordedIds: string[] = [];
    const submissionItems=items.map((item)=>item.idempotencyKey?item:{...item,idempotencyKey:crypto.randomUUID()});
    updateItems(submissionItems);
    try {
      for (const item of resolvedItems.map((item)=>submissionItems.find((candidate)=>candidate.catalogReferenceId===item.catalogReferenceId)!)) {
        await requestJson('/api/v2/rfq', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-idempotency-key': item.idempotencyKey! },
          body: JSON.stringify({
            catalogReferenceId: item.catalogReferenceId,
            quantity: item.quantity,
            deliveryLocation: deliveryLocation || undefined,
            responseWindowHours,
            notes: notes || undefined,
          }),
        });
        recordedIds.push(item.catalogReferenceId);
      }
      updateItems(removeCatalogReferenceBasketItems(items, recordedIds));
      setStatus('complete');
      setNote({ kind: 'created', n: recordedIds.length });
    } catch (error) {
      if (recordedIds.length) {
        updateItems(removeCatalogReferenceBasketItems(items, recordedIds));
        setStatus('error');
        setNote({ kind: 'partial', n: recordedIds.length });
      } else {
        setStatus('error');
        setNote(error instanceof Error ? { kind: 'raw', raw: error.message } : { kind: 'createFail' });
      }
    }
  }

  return <section className="requirement-basket" aria-labelledby="requirement-basket-title" style={{ "--bg":"var(--hv-bg-canvas)","--surface":"var(--hv-bg-surface)","--rail":"var(--hv-bg-surface)","--text":"var(--hv-text-primary)","--muted":"var(--hv-text-secondary)","--acc":"#4C404E","--acc2":"#6B5A70","--line":"var(--hv-border-subtle)","background":"var(--hv-bg-canvas)","color":"var(--hv-text-primary)",minHeight:"60vh",padding:"24px 0 64px" } as React.CSSProperties}>
    <header className="workspace-page-header"><div className="workspace-page-header-copy"><div className="eyebrow">{tx('Hotel buying list')}</div><h1 id="requirement-basket-title">{tx('Confirm the requirement list.')}</h1><p className="workspace-page-lead muted">{tx('This list records what the hotel needs. It does not place a paid order and it does not draw a credit line. A purchase order exists after an approved response. An external funder may later finance the invoice; HotelsVendors does not lend.')}</p><BuyingPath /></div></header>
    {status === 'loading' ? <p role="status">{tx('Loading selected references…')}</p> : null}
    {status === 'error' && !resolvedItems.length ? <section className="workspace-status" role="alert"><p>{message}</p><Link className="btn btn-dark" href="/marketplace">{tx('Return to catalogue')}</Link></section> : null}
    {status !== 'loading' && resolvedItems.length ? <form className="card workspace-form" onSubmit={(event) => void createRfqs(event)} style={{ padding: 24, background: "var(--hv-bg-surface)", border: "1px solid var(--hv-border-subtle)", borderRadius: 16, color: "var(--hv-text-primary)" }}>
      <div style={{ gridColumn: '1 / -1' }}><div className="eyebrow">{tx('Selected references')}</div><h2>{t(resolvedItems.length === 1 ? 'basket.itemsReadyOne' : 'basket.itemsReadyMany', { n: resolvedItems.length })}</h2><p className="muted">{tx('Each item becomes its own sealed RFQ so specifications, matching and approval stay traceable.')}</p></div>
      <div className="workspace-request-list-items" style={{ gridColumn: '1 / -1' }}>
        {resolvedItems.map((item) => <div className="workspace-request-list-item" key={item.catalogReferenceId}><div><strong>{item.reference.name}</strong><small>{operatingCategory(item.reference.category, item.reference.name).group}{item.reference.subcategory ? ` · ${item.reference.subcategory}` : ''} · {item.reference.purchaseUnit ?? item.reference.unitOfMeasure ?? tx('Unit to be confirmed')}</small></div><div className="workspace-quantity-control" aria-label={t('basket.quantityFor', { name: item.reference.name })}><button type="button" onClick={() => updateItems(setCatalogReferenceBasketQuantity(items, item.catalogReferenceId, item.quantity - 1))} aria-label={t('basket.decrease', { name: item.reference.name })}>−</button><span>{item.quantity}</span><button type="button" onClick={() => updateItems(setCatalogReferenceBasketQuantity(items, item.catalogReferenceId, item.quantity + 1))} aria-label={t('basket.increase', { name: item.reference.name })}>+</button></div><button type="button" className="btn btn-ghost" onClick={() => updateItems(setCatalogReferenceBasketQuantity(items, item.catalogReferenceId, 0))}>{tx('Remove')}</button></div>)}
      </div>
      <label>{tx('Response window')}<select value={responseWindowHours} onChange={(event) => setResponseWindowHours(Number(event.target.value))}><option value={4}>{tx('Same day — 4 hours')}</option><option value={24}>{tx('Planned — 1 business day')}</option><option value={72}>{tx('Technical / complex — 3 days')}</option></select></label>
      <label>{tx('Delivery location')} <span className="muted">({tx('optional')})</span><input maxLength={240} value={deliveryLocation} onChange={(event) => setDeliveryLocation(event.target.value)} /></label>
      <label style={{ gridColumn: '1 / -1' }}>{tx('Requirement notes')} <span className="muted">({tx('optional')})</span><input maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
      <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 12, flexWrap: 'wrap' }}><button className="btn btn-blue" disabled={status === 'submitting' || status === 'complete'}>{status === 'submitting' ? tx('Creating requests…') : status === 'complete' ? tx('Requests created') : t(resolvedItems.length === 1 ? 'basket.createOne' : 'basket.createMany', { n: resolvedItems.length })}</button><Link className="btn btn-ghost" href="/marketplace">{tx('Add more references')}</Link></div>
      {message ? <p className="workspace-status" role={status === 'error' ? 'alert' : 'status'} style={{ gridColumn: '1 / -1', margin: 0 }}>{message}{status === 'complete' ? <> <Link href="/workspace/marketplace">{tx('Open sourcing workspace')}</Link></> : null}</p> : null}
    </form> : null}
    {status === 'ready' && !resolvedItems.length ? <section className="workspace-status"><h2>{tx('Your requirement basket is empty.')}</h2><p>{message || tx('Choose reviewed catalogue references first. Unlisted needs can be recorded in the sourcing workspace.')}</p><Link className="btn btn-dark" href="/marketplace">{tx('Browse catalogue')}</Link></section> : null}
  </section>;
}

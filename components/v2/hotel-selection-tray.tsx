'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/v2-http';
import { readCatalogReferenceBasket, type CatalogReferenceBasketItem } from '@/lib/procurement/catalog-reference-basket';
import { BuyingPath } from '@/components/procurement/buying-path';
import { useLanguage } from '@/lib/i18n/language-context';

type Profile = { id: string; name: string; unitOfMeasure: string | null };
type DirectoryResponse = { profiles: Profile[] };

export function HotelSelectionTray() {
  const { t, tx } = useLanguage();
  const [items, setItems] = useState<CatalogReferenceBasketItem[]>([]);
  const [names, setNames] = useState<Record<string, Profile>>({});

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const stored = readCatalogReferenceBasket();
      setItems(stored);
      if (!stored.length) return;
      requestJson<DirectoryResponse>('/api/v2/directory').then((directory) => {
        if (!active) return;
        setNames(Object.fromEntries(directory.profiles.map((profile) => [profile.id, profile])));
      }).catch(() => { if (active) setNames({}); });
    });
    return () => { active = false; };
  }, []);

  const units = items.reduce((total, item) => total + item.quantity, 0);

  return <section className="card hotel-selection-tray" aria-labelledby="hotel-selection-title">
    <div className="hotel-selection-head">
      <div>
        <span className="eyebrow">{tx('Hotel buying list')}</span>
        <h2 id="hotel-selection-title">{items.length ? t(items.length === 1 ? 'dash.selectedOne' : 'dash.selectedMany', { n: items.length }) : tx('No references selected yet')}</h2>
        <p>{items.length ? t(units === 1 ? 'dash.unitsWaitingOne' : 'dash.unitsWaitingMany', { n: units }) : tx('Choose specifications in the directory. They stay on this list until you send them.')}</p>
      </div>
      <div className="hotel-selection-actions">
        <Link className="btn btn-blue" href={items.length ? '/workspace/marketplace/basket' : '/marketplace'}>{items.length ? tx('Review list') : tx('Open directory')}</Link>
        {items.length ? <Link className="btn btn-ghost" href="/marketplace">{tx('Add more')}</Link> : null}
      </div>
    </div>
    {items.length ? <ul className="hotel-selection-items">{items.slice(0, 5).map((item) => <li key={item.catalogReferenceId}><strong>{names[item.catalogReferenceId]?.name ?? tx('Reviewed reference')}</strong><span>{item.quantity} {names[item.catalogReferenceId]?.unitOfMeasure ?? tx('units')}</span></li>)}{items.length > 5 ? <li><strong>{t('dash.moreItems', { n: items.length - 5 })}</strong><span>{tx('Still in the list')}</span></li> : null}</ul> : null}
    <BuyingPath />
  </section>;
}

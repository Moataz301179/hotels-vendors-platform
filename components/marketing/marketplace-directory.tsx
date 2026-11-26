'use client';

import Link from 'next/link';
import Image from 'next/image';
import { SignInButton, useAuth } from '@clerk/nextjs';
import { Armchair, BedDouble, ClipboardCheck, Search, SlidersHorizontal, Sparkles, UtensilsCrossed, Wrench } from 'lucide-react';
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import styles from './marketplace-directory.module.css';
import { useLanguage } from '@/lib/i18n/language-context';
import { operatingCategory } from '@/lib/directory/operating-category';
import { APPROVED_COVERS, canonicalOperatingGroup, edibleRank, groupLabel, listingArabicName, specificListingImage, orderedOperatingGroups } from '@/lib/directory/listing-visual';
import { addCatalogReferenceToBasket, persistCatalogReferenceBasket, readCatalogReferenceBasket, setCatalogReferenceBasketQuantity, type CatalogReferenceBasketItem } from '@/lib/procurement/catalog-reference-basket';
import { BuyingPath } from '@/components/procurement/buying-path';

export type MarketplaceDirectoryEntry = {
  id: string;
  itemType: string;
  name: string;
  category: string | null;
  subcategory?: string | null;
  unitOfMeasure: string | null;
  purchaseUnit?: string | null;
  image: string | null;
  nameAr?: string | null;
  description: string | null;
};

function HotelListLink({ count }: { count: number }) {
  const { tx, isArabic } = useLanguage();
  const { isLoaded, isSignedIn } = useAuth();
  const href = '/workspace/marketplace/basket';
  const label = isArabic && count ? `${tx('Open hotel list')} (${count})` : tx(count ? `Open hotel list (${count})` : 'Open hotel list');
  if (isLoaded && isSignedIn) return <Link className={styles.listContinue} href={href}>{label}</Link>;
  return <SignInButton mode="modal" forceRedirectUrl={href} signUpForceRedirectUrl={href}><button type="button" className={styles.listContinue}>{label}</button></SignInButton>;
}

type Taxonomy = { group: string; subcategory: string; icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }> };

const GROUP_ICONS: Record<string, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>> = {
  'Restaurants & bars': UtensilsCrossed,
  'Housekeeping & laundry': Sparkles,
  'Guest rooms & amenities': BedDouble,
  'Engineering & maintenance': Wrench,
  'Furniture, fixtures & outdoor': Armchair,
  'Hotel services': ClipboardCheck,
  'Safety & compliance': ClipboardCheck,
  'Hotel technology': ClipboardCheck,
  'Uniforms & workwear': ClipboardCheck,
};

function taxonomyFor(entry: MarketplaceDirectoryEntry): Taxonomy {
  if (entry.itemType === 'SERVICE') return { group: 'Hotel services', subcategory: 'Maintenance, compliance & specialist services', icon: ClipboardCheck };
  const area = operatingCategory(entry.category, entry.name);
  const tax = {
    group: area.group,
    subcategory: area.subcategory ?? "All",
    icon: GROUP_ICONS[area.group] ?? ClipboardCheck,
  };
  return tax;
}

export function MarketplaceDirectory({ entries, initialCategory }: { entries: MarketplaceDirectoryEntry[]; initialCategory?: string }) {
  const { tx, isArabic } = useLanguage();
  const [activeCategory, setActiveCategory] = useState(canonicalOperatingGroup(initialCategory ?? 'All'));
  const [activeSubcategory, setActiveSubcategory] = useState('All');
  const [query, setQuery] = useState('');
  const [basket, setBasket] = useState<CatalogReferenceBasketItem[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const stored = readCatalogReferenceBasket();
      setBasket(stored);
      setQuantities(Object.fromEntries(stored.map((item) => [item.catalogReferenceId, item.quantity])));
    });
    return () => { active = false; };
  }, []);
  const categories = useMemo(() => ['All', ...orderedOperatingGroups(entries.map(entry => taxonomyFor(entry).group))], [entries]);
  const selectedCategory = categories.includes(activeCategory) ? activeCategory : 'All';
  const subcategories = useMemo(() => ['All', ...Array.from(new Set(entries.filter(entry => selectedCategory === 'All' || taxonomyFor(entry).group === selectedCategory).map(entry => taxonomyFor(entry).subcategory))).sort()], [selectedCategory, entries]);
  const visibleEntries = useMemo(() => entries.filter(entry => {
    const taxonomy = taxonomyFor(entry);
    const matchesCategory = selectedCategory === 'All' || taxonomy.group === selectedCategory;
    const matchesSubcategory = activeSubcategory === 'All' || taxonomy.subcategory === activeSubcategory;
    const haystack = `${entry.name} ${listingArabicName(entry.name, entry.nameAr) ?? ''} ${taxonomy.group} ${groupLabel(taxonomy.group)} ${taxonomy.subcategory} ${entry.subcategory ?? ''} ${entry.description ?? ''}`.toLowerCase();
    return matchesCategory && matchesSubcategory && haystack.includes(query.trim().toLowerCase());
  }), [selectedCategory, activeSubcategory, entries, query]);
  const listedUnits = basket.reduce((total, item) => total + item.quantity, 0);
  function listedQuantity(id: string) {
    return basket.find((item) => item.catalogReferenceId === id)?.quantity ?? 0;
  }
  function draftQuantity(id: string) {
    return quantities[id] ?? (listedQuantity(id) || 1);
  }
  function saveQuantity(id: string) {
    const quantity = draftQuantity(id);
    const next = listedQuantity(id)
      ? setCatalogReferenceBasketQuantity(basket, id, quantity)
      : addCatalogReferenceToBasket(basket, id, quantity);
    persistCatalogReferenceBasket(next);
    setBasket(next);
    setQuantities((current) => ({ ...current, [id]: quantity }));
  }

  const grouped = categories.filter((category) => category !== 'All').map((group) => ({
    group,
    cover: APPROVED_COVERS[group]?.image ?? null,
    entries: visibleEntries.filter((entry) => taxonomyFor(entry).group === group).sort((left, right) => {
      const leftSubcategory = left.subcategory || taxonomyFor(left).subcategory;
      const rightSubcategory = right.subcategory || taxonomyFor(right).subcategory;
      return edibleRank(leftSubcategory) - edibleRank(rightSubcategory) || left.name.localeCompare(right.name);
    }),
  })).filter((group) => group.entries.length);

  return <section className={styles.directory} aria-labelledby="directory-title">
    <div className="shell">
    <div className={styles.toolbar}>
      <div>
        <p className={styles.eyebrow}>{selectedCategory === 'All' ? tx('Reviewed directory') : `${tx(groupLabel(selectedCategory))} · ${tx('Catalogue')}`}</p>
        <h1 id="directory-title">{selectedCategory === 'All' ? tx('Select specifications. Send them from the hotel list.') : tx(groupLabel(selectedCategory))}</h1>
        <p>{tx('Each row is a supplier-neutral specification. Set a quantity and add it to the hotel list. Prices, stock and vendor names stay out of this directory.')}</p>
      </div>
      <div className={styles.count} aria-live="polite"><ClipboardCheck size={18}/><strong>{visibleEntries.length}</strong><span>{tx('reviewed specifications')}</span></div>
    </div>

    <div className={styles.controls}>
      <label className={styles.search}><Search size={18} aria-hidden="true"/><span className="sr-only">{tx('Search reviewed directory')}</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder={tx('Search a product, service or category')} /></label>
      <div className={styles.filters} aria-label={tx('Filter by operating area')}><SlidersHorizontal size={16} aria-hidden="true"/>{categories.map(category => <button key={category} type="button" aria-pressed={selectedCategory === category} onClick={() => { setActiveCategory(category); setActiveSubcategory('All'); }}>{tx(category === 'All' ? category : groupLabel(category))}</button>)}</div>
      {selectedCategory !== 'All' && subcategories.length > 2 && <div className={styles.subfilters} aria-label={tx('Filter by subcategory')}>{subcategories.map(subcategory => <button key={subcategory} type="button" aria-pressed={activeSubcategory === subcategory} onClick={() => setActiveSubcategory(subcategory)}>{tx(subcategory)}</button>)}</div>}
    </div>

    <div className={styles.selectionBar}><div><strong>{basket.length ? (isArabic ? `${basket.length} مرجع · ${listedUnits} وحدة` : tx(`${basket.length} reference${basket.length === 1 ? '' : 's'} · ${listedUnits} units`)) : tx('Nothing selected yet')}</strong><span>{tx('The hotel list is not checkout. An order is created only after approval. Funding, if used, comes from an external funder.')}</span></div><HotelListLink count={basket.length} /></div>
    {grouped.length ? grouped.map((group) => <section key={group.group} aria-labelledby={`album-${group.group}`}>
      <header className={styles.album} id={`album-${group.group}`}>
        {group.cover ? <Image src={group.cover} alt="" width={120} height={80} /> : <span className={styles.albumMark}>{tx('No approved cover')}</span>}
        <div><h3>{tx(groupLabel(group.group))}</h3><p>{(isArabic ? `${group.entries.length} مواصفة.` : tx(`${group.entries.length} specification${group.entries.length === 1 ? '' : 's'}.`))} {group.group === 'Restaurants & bars' ? tx('Food and beverage items are listed before kitchen equipment.') : ''}</p></div>
      </header>
      <div className={styles.list} role="table" aria-label={group.group}>
      <div className={styles.listHead} role="row"><span>{tx('Specification')}</span><span>{tx('Unit')}</span><span>{tx('How it is bought')}</span><span>{tx('Quantity')}</span><span>{tx('List')}</span></div>
      {group.entries.map(entry => {
        const taxonomy = taxonomyFor(entry);
        const Icon = taxonomy.icon;
        const saved = listedQuantity(entry.id);
        const draft = draftQuantity(entry.id);
        const unchanged = saved > 0 && draft === saved;
        const image = specificListingImage(entry.name, entry.category);
        const arabic = listingArabicName(entry.name, entry.nameAr);
        return <article className={styles.row} role="row" key={entry.id}>
          <div className={image ? styles.identity : `${styles.identity} ${styles.noThumb}`}>
            {image ? <span className={styles.thumb}><Image src={image} alt="" width={72} height={72} /></span> : null}
            <span>
              {isArabic && arabic
                ? <><Link href={`/marketplace/${entry.id}`} lang="ar">{arabic}</Link><em lang="en" dir="ltr">{entry.name}</em></>
                : <><Link href={`/marketplace/${entry.id}`}>{entry.name}</Link>{arabic ? <em lang="ar" dir="rtl">{arabic}</em> : null}</>}
              <small><Icon size={14} aria-hidden={true} />{tx(entry.subcategory || taxonomy.subcategory)}</small>
            </span>
          </div>
          <span className={styles.parameter}>{tx(entry.unitOfMeasure ?? 'Set later')}</span>
          <span className={styles.parameter}>{tx(entry.purchaseUnit ?? 'Quantity set in the request')}</span>
          <span className={styles.stepper} aria-label={tx(`Quantity for ${entry.name}`)}>
            <button type="button" onClick={() => setQuantities((current) => ({ ...current, [entry.id]: Math.max(1, draft - 1) }))} aria-label={`${tx('Decrease')} ${arabic ?? entry.name}`}>−</button>
            <input inputMode="numeric" aria-label={`${arabic ?? entry.name} ${tx('Quantity')}`} value={draft} onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isInteger(next) && next > 0 && next < 100000) setQuantities((current) => ({ ...current, [entry.id]: next }));
            }} />
            <button type="button" onClick={() => setQuantities((current) => ({ ...current, [entry.id]: draft + 1 }))} aria-label={`${tx('Increase')} ${arabic ?? entry.name}`}>+</button>
          </span>
          <button type="button" className={styles.add} disabled={unchanged} onClick={() => saveQuantity(entry.id)}>{tx(unchanged ? 'In the list' : saved ? 'Update' : 'Add to list')}</button>
        </article>;
      })}
      </div>
    </section>) : <div className={styles.empty}><h3>{tx(selectedCategory === 'All' ? 'No records match this selection.' : `No reviewed records are available in ${groupLabel(selectedCategory)} yet.`)}</h3><p>{tx(selectedCategory === 'All' ? 'Clear the search or choose another operating category. If the item is absent, a hotel can still create a structured requirement.' : 'This is a category-specific view. You can return to all sourcing areas or create a controlled requirement for the exact item.')}</p><button type="button" onClick={() => { setActiveCategory('All'); setActiveSubcategory('All'); setQuery(''); }}>{tx(selectedCategory === 'All' ? 'Show all records' : 'Show all sourcing areas')}</button></div>}
    <BuyingPath />
    </div>
  </section>;
}

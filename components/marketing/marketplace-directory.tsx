'use client';

import Link from 'next/link';
import { Search, SlidersHorizontal, FileText } from '@/components/ui/editorial-marks';
import { SignInButton, useAuth } from '@clerk/nextjs';
import { useEffect, useMemo, useState } from 'react';
import styles from './marketplace-directory.module.css';
import { RealSupplierProductGallery } from './real-supplier-product-gallery';
import type { RealSupplierProduct } from '@/lib/catalog/real-supplier-catalog';
import { specificationImage } from '@/lib/directory/specification-images';
import { operatingCategory } from '@/lib/directory/operating-category';
import { canonicalOperatingGroup, edibleRank, firstDirectoryImage, groupLabel, listingArabicName, orderedOperatingGroups } from '@/lib/directory/listing-visual';
import { addCatalogReferenceToBasket, persistCatalogReferenceBasket, readCatalogReferenceBasket, setCatalogReferenceBasketQuantity, type CatalogReferenceBasketItem } from '@/lib/procurement/catalog-reference-basket';
import { BuyingPath } from '@/components/procurement/buying-path';
import { useLanguage } from '@/lib/i18n/language-context';
import type { TranslationKey } from '@/lib/i18n/translations';
import { authContinuePath } from '@/lib/auth/clerk-routing';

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
  const { t } = useLanguage();
  const { isLoaded, isSignedIn } = useAuth();
  const href = '/workspace/marketplace/basket';
  const continueUrl = authContinuePath(href);
  const label = count ? `${t("market.hotelListCount")} (${count})` : t("market.hotelList");
  if (isLoaded && isSignedIn) return <Link className={styles.listContinue} href={href}>{label}</Link>;
  return <SignInButton mode="modal" forceRedirectUrl={continueUrl} signUpForceRedirectUrl={continueUrl}><button type="button" className={styles.listContinue}>{label}</button></SignInButton>;
}

type Taxonomy = { group: string; subcategory: string };

function taxonomyFor(entry: MarketplaceDirectoryEntry): Taxonomy {
  if (entry.itemType === 'SERVICE') return { group: 'Hotel services', subcategory: 'Maintenance, compliance & specialist services' };
  const area = operatingCategory(entry.category, entry.name);
  const tax = {
    group: area.group,
    subcategory: area.subcategory ?? "All",
  };
  return tax;
}

type ResolvedVisual = {
  image: string | null;
  source: 'directory' | 'specification';
};

function ReferenceVisual({ entry, visual }: { entry: MarketplaceDirectoryEntry; visual: ResolvedVisual }) {
  const { t } = useLanguage();
  const [failed, setFailed] = useState(false);
  if (!visual.image || failed) {
    return <span className={styles.specificationCode}>
      <FileText size={18} />
      <span>{entry.itemType === 'SERVICE' ? t("market.serviceSpec") : t("market.photoPending")}</span>
    </span>;
  }
  return <span className={styles.thumbMedia} data-image-source={visual.source}>
    {/* eslint-disable-next-line @next/next/no-img-element -- Stored directory photo or exact reviewed local specification match. */}
    <img src={visual.image} alt={`${entry.name}${visual.source === 'specification' ? ' — reference photograph' : ''}`} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
  </span>;
}

const groupKeys: Record<string, TranslationKey> = {
  'Restaurants & bars': 'areas.restaurants',
  'Housekeeping & laundry': 'areas.housekeeping',
  'Guest rooms & amenities': 'areas.guestRooms',
  'Engineering & maintenance': 'areas.engineering',
  'Furniture, fixtures & outdoor': 'areas.furniture',
  'Hotel technology': 'areas.technology',
  'Hotel services': 'areas.services',
};

function unitLabel(value: string | null | undefined, isArabic: boolean) {
  if (!value) return null;
  if (!isArabic) return value;
  return ({ kilogram: 'كجم', kg: 'كجم', piece: 'قطعة', liter: 'لتر', litre: 'لتر', carton: 'كرتونة', case: 'كرتونة', set: 'طقم' } as Record<string, string>)[value.toLowerCase()] ?? value;
}

export function MarketplaceDirectory({ entries: rawEntries, initialCategory, products = [], unavailable = false }: { entries: MarketplaceDirectoryEntry[]; initialCategory?: string; products?: RealSupplierProduct[]; unavailable?: boolean }) {
  const { isArabic, t, tx } = useLanguage();
  const entries = useMemo(() => rawEntries.filter((entry) => !/\b(?:nurse|scrubs?|medical|surgical|clinic(?:al)?|hospitals?)\b|(?:سكرب|سكراب|طبي|طبية|تمريض|مستشفى)/i.test(entry.name)), [rawEntries]);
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
  const categories = useMemo(() => ['All', ...orderedOperatingGroups([...entries.map(entry => taxonomyFor(entry).group), ...products.map(product => product.operatingGroup)])], [entries, products]);
  const selectedCategory = categories.includes(activeCategory) ? activeCategory : 'All';
  const subcategories = useMemo(() => ['All', ...Array.from(new Set(entries.filter(entry => selectedCategory === 'All' || taxonomyFor(entry).group === selectedCategory).map(entry => taxonomyFor(entry).subcategory))).sort()], [selectedCategory, entries]);
  const visibleEntries = useMemo(() => entries.filter(entry => {
    const taxonomy = taxonomyFor(entry);
    const matchesCategory = selectedCategory === 'All' || taxonomy.group === selectedCategory;
    const matchesSubcategory = activeSubcategory === 'All' || taxonomy.subcategory === activeSubcategory;
    const haystack = `${entry.name} ${listingArabicName(entry.name, entry.nameAr) ?? ''} ${taxonomy.group} ${groupLabel(taxonomy.group)} ${taxonomy.subcategory} ${entry.subcategory ?? ''} ${entry.description ?? ''}`.toLowerCase();
    return matchesCategory && matchesSubcategory && haystack.includes(query.trim().toLowerCase());
  }), [selectedCategory, activeSubcategory, entries, query]);
  const visibleProducts = useMemo(() => products.filter(product => {
    const matchesCategory = selectedCategory === 'All' || product.operatingGroup === selectedCategory;
    const text = `${product.productTitle} ${product.supplierName} ${product.categoryLabel} ${product.operatingGroup}`.toLowerCase();
    return matchesCategory && activeSubcategory === 'All' && text.includes(query.trim().toLowerCase());
  }), [products, selectedCategory, activeSubcategory, query]);
  const resolvedVisuals = useMemo(() => {
    const resolved = new Map<string, ResolvedVisual>();
    for (const entry of visibleEntries) {
      const directoryImage = firstDirectoryImage(entry.image);
      resolved.set(entry.id, directoryImage
        ? { image: directoryImage, source: 'directory' }
        : { image: entry.itemType === 'PRODUCT' ? specificationImage(entry.name) : null, source: 'specification' });
    }
    return resolved;
  }, [visibleEntries]);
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
    entries: visibleEntries.filter((entry) => taxonomyFor(entry).group === group).sort((left, right) => {
      const leftSubcategory = left.subcategory || taxonomyFor(left).subcategory;
      const rightSubcategory = right.subcategory || taxonomyFor(right).subcategory;
      return edibleRank(leftSubcategory) - edibleRank(rightSubcategory) || left.name.localeCompare(right.name);
    }),
  })).filter((group) => group.entries.length);

  return <section className={styles.directory} aria-labelledby="directory-title">
    <div className={styles.shell}>
    <div className={styles.toolbar}>
      <div>
        <p className={styles.eyebrow}>{selectedCategory === 'All' ? t("market.reviewedSpecs") : groupLabel(selectedCategory)}</p>
        <h1 id="directory-title">{selectedCategory === 'All' ? t("market.title") : groupLabel(selectedCategory)}</h1>
        <p>{t("market.intro")}</p>
      </div>
      <div className={styles.count} aria-live="polite"><FileText size={16}/><strong>{visibleEntries.length}</strong><span>{t("market.reviewedSpecs")}</span></div>
    </div>

    <div className={styles.controls}>
      <label className={styles.search}><Search size={18} aria-hidden="true"/><span className="sr-only">{t("market.search")}</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("market.search")} /></label>
      <div className={styles.filters} aria-label={t("market.filterArea")}><SlidersHorizontal size={16} aria-hidden="true"/>{categories.map(category => <button key={category} type="button" aria-pressed={selectedCategory === category} onClick={() => { setActiveCategory(category); setActiveSubcategory('All'); }}>{category === 'All' ? t("market.all") : (groupKeys[category] ? t(groupKeys[category]) : groupLabel(category))}</button>)}</div>
      {selectedCategory !== 'All' && subcategories.length > 2 && <div className={styles.subfilters} aria-label={t("market.filterSubcategory")}>{subcategories.map(subcategory => <button key={subcategory} type="button" aria-pressed={activeSubcategory === subcategory} onClick={() => setActiveSubcategory(subcategory)}>{tx(subcategory)}</button>)}</div>}
    </div>

    <div className={styles.selectionBar}><div><strong>{basket.length ? `${basket.length} ${t("registry.references")} · ${listedUnits} ${t("market.quantity")}` : t("market.nothingSelected")}</strong><span>{t("market.intro")}</span></div><HotelListLink count={basket.length} /></div>
    {visibleProducts.length > 0 && <section aria-labelledby="supplier-products-title">
      <header className={styles.album}><div><h2 id="supplier-products-title">{t("market.supplierProducts")}</h2><p>{visibleProducts.length} {t("market.supplierProductsIntro")}</p></div></header>
      <RealSupplierProductGallery products={visibleProducts} />
    </section>}
    {unavailable && <div className={styles.empty} role="status"><h2>{t("market.unavailableTitle")}</h2><p>{t("market.unavailableBody")}</p><Link href="/marketplace">{t("market.reload")}</Link></div>}
    {grouped.length ? grouped.map((group) => <section key={group.group} aria-labelledby={`album-${group.group}`}>
      <header className={styles.album} id={`album-${group.group}`}>
        <div><h2>{groupKeys[group.group] ? t(groupKeys[group.group]) : groupLabel(group.group)}</h2><p>{group.entries.length} {t("market.reviewedGroup")}</p></div>
      </header>
      <div className={styles.grid}>
      {group.entries.map(entry => {
        const taxonomy = taxonomyFor(entry);
        const saved = listedQuantity(entry.id);
        const draft = draftQuantity(entry.id);
        const unchanged = saved > 0 && draft === saved;
        const visual = resolvedVisuals.get(entry.id) ?? { image: null, source: 'specification' as const };
        const arabic = listingArabicName(entry.name, entry.nameAr);
        return <article className={styles.card} key={entry.id} aria-labelledby={`spec-${entry.id}`}>
          <div className={styles.frame}><ReferenceVisual key={visual.image} entry={entry} visual={visual} /></div>
          <div className={styles.cardBody}>
            <span className={styles.categoryTag}>{String(categories.indexOf(group.group)).padStart(2, '0')} · {entry.subcategory || taxonomy.subcategory}</span>
            <div className={styles.identity}>
              <h3 id={`spec-${entry.id}`}><Link href={`/marketplace/${entry.id}`}>{entry.name}</Link></h3>
              {arabic ? <p lang="ar" dir="rtl">{arabic}</p> : null}
            </div>
            <dl className={styles.parameters}>
              <div><dt>{t("market.unit")}</dt><dd>{unitLabel(entry.unitOfMeasure, isArabic) ?? t("common.notRecorded")}</dd></div>
              {entry.purchaseUnit && <div><dt>{t("market.pack")}</dt><dd>{tx(entry.purchaseUnit)}</dd></div>}
            </dl>
          <div className={styles.cardActions}>
          <span className={styles.quantityLabel}>{t("market.quantity")}</span>
          <div className={styles.stepper} role="group" aria-label={`Quantity for ${entry.name}`}>
            <button type="button" disabled={draft <= 1} onClick={() => setQuantities((current) => ({ ...current, [entry.id]: Math.max(1, draft - 1) }))} aria-label={`Decrease ${entry.name}`}>−</button>
            <input inputMode="numeric" aria-label={`${entry.name} · ${t("market.quantity")}`} value={draft} onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isInteger(next) && next > 0 && next < 100000) setQuantities((current) => ({ ...current, [entry.id]: next }));
            }} />
            <button type="button" disabled={draft >= 99999} onClick={() => setQuantities((current) => ({ ...current, [entry.id]: Math.min(99999, draft + 1) }))} aria-label={`Increase ${entry.name}`}>+</button>
          </div>
          <button type="button" className={styles.add} disabled={unchanged} onClick={() => saveQuantity(entry.id)}>{unchanged ? t("market.inRequirement") : saved ? t("market.updateRequirement") : t("market.addRequirement")}</button>
          </div>
          </div>
        </article>;
      })}
      </div>
    </section>) : <div className={styles.empty}><h3>{selectedCategory === 'All' ? t("market.noRecords") : t("market.noAreaRecords")}</h3><p>{t("market.intro")}</p><button type="button" onClick={() => { setActiveCategory('All'); setActiveSubcategory('All'); setQuery(''); }}>{selectedCategory === 'All' ? t("market.showAll") : t("market.showAreas")}</button></div>}
    <BuyingPath />
    </div>
  </section>;
}

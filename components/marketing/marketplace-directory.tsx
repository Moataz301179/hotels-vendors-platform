'use client';

import Link from 'next/link';
import Image from 'next/image';
import { SignInButton, useAuth } from '@clerk/nextjs';
import { motion, useReducedMotion } from 'framer-motion';
import { Armchair, BedDouble, ClipboardCheck, Search, Sparkles, UtensilsCrossed, Wrench } from 'lucide-react';
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import styles from './marketplace-directory.module.css';
import ui from './marketplace-rebuild.module.css';
import { useLanguage } from '@/lib/i18n/language-context';
import { operatingCategory } from '@/lib/directory/operating-category';
import { canonicalOperatingGroup, edibleRank, groupLabel, listingArabicName, orderedOperatingGroups } from '@/lib/directory/listing-visual';
import { specCopy } from '@/lib/directory/spec-copy';
import { IMAGES_ENABLED } from '@/lib/directory/image-flag';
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

type Icon = ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
type Mode = 'all' | 'product' | 'service';

function HotelListLink({ count }: { count: number }) {
  const { tx, isArabic } = useLanguage();
  const { isLoaded, isSignedIn } = useAuth();
  const href = '/workspace/marketplace/basket';
  const label = isArabic && count ? `${tx('Open hotel list')} (${count})` : tx(count ? `Open hotel list (${count})` : 'Open hotel list');
  if (isLoaded && isSignedIn) return <Link className={ui.openList} href={href}>{label}</Link>;
  return <SignInButton mode="modal" forceRedirectUrl={href} signUpForceRedirectUrl={href}><button type="button" className={ui.openList}>{label}</button></SignInButton>;
}

const GROUP_ICONS: Record<string, Icon> = {
  'Restaurants & bars': UtensilsCrossed,
  'Housekeeping & laundry': Sparkles,
  'Guest rooms & amenities': BedDouble,
  'Engineering & maintenance': Wrench,
  'Furniture, fixtures & outdoor': Armchair,
};

function taxonomyFor(entry: MarketplaceDirectoryEntry): { group: string; subcategory: string; icon: Icon } {
  if (entry.itemType === 'SERVICE') return { group: 'Hotel services', subcategory: 'Maintenance, compliance & specialist services', icon: ClipboardCheck };
  const area = operatingCategory(entry.category, entry.name);
  return { group: area.group, subcategory: area.subcategory ?? 'All', icon: GROUP_ICONS[area.group] ?? ClipboardCheck };
}

const STAGES = [
  { en: 'Specify', ar: 'حدّد', enText: 'Pick exact specifications and quantities for the hotel list.', arText: 'اختر المواصفات والكميات الدقيقة في قائمة الفندق.' },
  { en: 'Request quotes', ar: 'اطلب العروض', enText: 'The list becomes a request that suppliers answer. Nothing is bought yet.', arText: 'تتحول القائمة إلى طلب يردّ عليه الموردون. لا يتم شراء أي شيء بعد.' },
  { en: 'Approve', ar: 'اعتمد', enText: 'The hotel reviews the offers and approves before an order exists.', arText: 'يراجع الفندق العروض ويعتمد قبل إنشاء أي طلب شراء.' },
  { en: 'Deliver and settle', ar: 'التسليم والتسوية', enText: 'Receiving is checked against the order before payment moves.', arText: 'يُراجع الاستلام مقابل الطلب قبل تحويل أي دفعة.' },
];

export function MarketplaceDirectory({ entries, initialCategory, initialQuery }: { entries: MarketplaceDirectoryEntry[]; initialCategory?: string; initialQuery?: string }) {
  const { tx, isArabic } = useLanguage();
  const reduce = useReducedMotion();
  const t = (en: string, ar: string) => (isArabic ? ar : en);
  const [activeCategory, setActiveCategory] = useState(canonicalOperatingGroup(initialCategory ?? 'All'));
  const [activeSubcategory, setActiveSubcategory] = useState('All');
  const [mode, setMode] = useState<Mode>('all');
  const [query, setQuery] = useState(initialQuery ?? '');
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

  const copyOf = (entry: MarketplaceDirectoryEntry) => {
    const c = specCopy(entry.name);
    return {
      title: isArabic ? (c?.titleAr ?? listingArabicName(entry.name, entry.nameAr) ?? entry.name) : (c?.titleEn ?? entry.name),
      desc: isArabic ? (c?.descAr ?? '') : (c?.descEn ?? entry.description ?? ''),
      alt: isArabic ? entry.name : (c?.titleAr ?? listingArabicName(entry.name, entry.nameAr) ?? ''),
    };
  };
  const modeOf = (entry: MarketplaceDirectoryEntry): Mode => (entry.itemType === 'SERVICE' ? 'service' : 'product');
  const matchesQuery = (entry: MarketplaceDirectoryEntry) => {
    const c = specCopy(entry.name);
    const hay = `${entry.name} ${c?.titleAr ?? ''} ${c?.descEn ?? ''} ${c?.descAr ?? ''} ${listingArabicName(entry.name, entry.nameAr) ?? ''} ${taxonomyFor(entry).subcategory}`.toLowerCase();
    return hay.includes(query.trim().toLowerCase());
  };
  const base = useMemo(() => entries.filter((e) => (mode === 'all' || modeOf(e) === mode) && matchesQuery(e)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entries, mode, query]);
  const categories = useMemo(() => ['All', ...orderedOperatingGroups(entries.map((e) => taxonomyFor(e).group))], [entries]);
  const counts = useMemo(() => {
    const m: Record<string, number> = { All: base.length };
    for (const e of base) { const g = taxonomyFor(e).group; m[g] = (m[g] ?? 0) + 1; }
    return m;
  }, [base]);
  const modeCounts = useMemo(() => {
    const inCat = entries.filter((e) => (activeCategory === 'All' || taxonomyFor(e).group === activeCategory) && matchesQuery(e));
    return { all: inCat.length, product: inCat.filter((e) => modeOf(e) === 'product').length, service: inCat.filter((e) => modeOf(e) === 'service').length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, activeCategory, query]);
  const selectedCategory = categories.includes(activeCategory) ? activeCategory : 'All';
  const subcategories = useMemo(() => ['All', ...Array.from(new Set(base.filter((e) => selectedCategory === 'All' || taxonomyFor(e).group === selectedCategory).map((e) => taxonomyFor(e).subcategory))).sort()], [selectedCategory, base]);
  const visibleEntries = useMemo(() => base.filter((e) => {
    const tax = taxonomyFor(e);
    return (selectedCategory === 'All' || tax.group === selectedCategory) && (activeSubcategory === 'All' || tax.subcategory === activeSubcategory);
  }), [base, selectedCategory, activeSubcategory]);
  const filtersActive = selectedCategory !== 'All' || activeSubcategory !== 'All' || mode !== 'all' || query.trim() !== '';
  const clearAll = () => { setActiveCategory('All'); setActiveSubcategory('All'); setMode('all'); setQuery(''); };

  const listedUnits = basket.reduce((total, item) => total + item.quantity, 0);
  const listedQuantity = (id: string) => basket.find((item) => item.catalogReferenceId === id)?.quantity ?? 0;
  const draftQuantity = (id: string) => quantities[id] ?? (listedQuantity(id) || 1);
  function saveQuantity(id: string) {
    const quantity = draftQuantity(id);
    const next = listedQuantity(id) ? setCatalogReferenceBasketQuantity(basket, id, quantity) : addCatalogReferenceToBasket(basket, id, quantity);
    persistCatalogReferenceBasket(next);
    setBasket(next);
    setQuantities((current) => ({ ...current, [id]: quantity }));
  }

  const grouped = categories.filter((c) => c !== 'All').map((group) => ({
    group,
    entries: visibleEntries.filter((e) => taxonomyFor(e).group === group).sort((l, r) => {
      const ls = l.subcategory || taxonomyFor(l).subcategory;
      const rs = r.subcategory || taxonomyFor(r).subcategory;
      return edibleRank(ls) - edibleRank(rs) || l.name.localeCompare(r.name);
    }),
  })).filter((g) => g.entries.length);

  // Rows render visible immediately; scroll-triggered hiding left long lists looking empty on some devices.
  const fade = {};

  return <section className={styles.directory} aria-labelledby="directory-title">
    <div className="shell">
    <div className={styles.toolbar}>
      <div>
        <p className={styles.eyebrow}>{selectedCategory === 'All' ? tx('Reviewed directory') : `${tx(groupLabel(selectedCategory))} · ${tx('Catalogue')}`}</p>
        <h1 id="directory-title">{selectedCategory === 'All' ? tx('Select specifications. Send them from the hotel list.') : tx(groupLabel(selectedCategory))}</h1>
        <p>{tx('Each row is a supplier-neutral specification. Set a quantity and add it to the hotel list. Prices, stock and vendor names stay out of this directory.')}</p>
      </div>
    </div>
    <div className={ui.stats} aria-label={t('Catalogue summary', 'ملخص الكتالوج')}>
      {[{label:t('Specifications','المواصفات'),value:visibleEntries.length,note:t('reviewed rows','صفوف مراجعة')},{label:t('In hotel list','في قائمة الفندق'),value:basket.length,note:t('references selected','مراجع مختارة')},{label:t('Units','الوحدات'),value:listedUnits,note:t('total quantity','إجمالي الكمية')}].map(s=><div key={s.label} className={ui.statCard}><span>{s.label}</span><strong>{s.value}</strong><small>{s.note}</small></div>)}
    </div>

    <ol className={ui.lifecycle} aria-label={t('How a hotel list becomes an order', 'كيف تتحول قائمة الفندق إلى طلب')}>
      {STAGES.map((s, i) => <motion.li key={s.en} className={ui.stage} {...(reduce ? {} : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.06, duration: 0.28 } })}>
        <span className={ui.stageNo} aria-hidden="true">{i + 1}</span>
        <strong>{t(s.en, s.ar)}</strong>
        <small>{t(s.enText, s.arText)}</small>
      </motion.li>)}
    </ol>

    <div className={ui.filterBar}>
      <label className={ui.search}><Search size={18} aria-hidden="true"/><span className="sr-only">{tx('Search reviewed directory')}</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Search a specification, service or category', 'ابحث عن مواصفة أو خدمة أو فئة')} /></label>
      <div className={ui.modes} role="group" aria-label={t('Buying mode', 'نمط الشراء')}>
        {([['all', 'All', 'الكل'], ['product', 'Products, bought by quantity', 'منتجات تُشترى بالكمية'], ['service', 'Services, scheduled', 'خدمات مجدولة']] as const).map(([key, en, ar]) =>
          <button key={key} type="button" aria-pressed={mode === key} className={ui.mode} onClick={() => { setMode(key); setActiveSubcategory('All'); }}>{t(en, ar)} <b>{modeCounts[key]}</b></button>)}
      </div>
      <div className={ui.chips} role="group" aria-label={tx('Filter by operating area')}>
        {categories.map((c) => <button key={c} type="button" aria-pressed={selectedCategory === c} className={ui.chip} onClick={() => { setActiveCategory(c); setActiveSubcategory('All'); }}>{tx(c === 'All' ? c : groupLabel(c))} <b>{counts[c] ?? 0}</b></button>)}
      </div>
      {selectedCategory !== 'All' && subcategories.length > 2 && <div className={ui.chips} role="group" aria-label={tx('Filter by subcategory')}>
        {subcategories.map((s) => <button key={s} type="button" aria-pressed={activeSubcategory === s} className={`${ui.chip} ${ui.chipSub}`} onClick={() => setActiveSubcategory(s)}>{tx(s)}</button>)}
      </div>}
      {filtersActive && <button type="button" className={ui.clear} onClick={clearAll}>{t('Clear filters', 'مسح الفلاتر')}</button>}
    </div>

    <div className={ui.listBar} role="status" aria-live="polite">
      <div>
        <strong>{basket.length ? (isArabic ? `${basket.length} مرجع · ${listedUnits} وحدة` : `${basket.length} reference${basket.length === 1 ? '' : 's'} · ${listedUnits} units`) : t('Hotel list: nothing selected yet', 'قائمة الفندق: لم يتم اختيار شيء بعد')}</strong>
        <span>{t('The hotel list is not checkout. An order is created only after approval.', 'قائمة الفندق ليست دفعاً. لا يُنشأ طلب إلا بعد الاعتماد.')}</span>
      </div>
      <HotelListLink count={basket.length} />
    </div>

    {grouped.length ? grouped.map((group) => <section key={group.group} className={ui.section} aria-labelledby={`album-${group.group}`}>
      <header className={ui.sectionHead} id={`album-${group.group}`}>
        <h3>{tx(groupLabel(group.group))}</h3>
        <span>{isArabic ? `${group.entries.length} مواصفة` : `${group.entries.length} specification${group.entries.length === 1 ? '' : 's'}`}</span>
      </header>
      <div className={ui.rows} role="table" aria-label={tx(groupLabel(group.group))}>
        <div className={`${ui.row} ${ui.rowHead}`} role="row"><span>{tx('Specification')}</span><span>{tx('Unit')}</span><span>{tx('How it is bought')}</span><span>{tx('Quantity')}</span><span>{tx('List')}</span></div>
        {group.entries.map((entry) => {
          const tax = taxonomyFor(entry);
          const Icon = tax.icon;
          const saved = listedQuantity(entry.id);
          const draft = draftQuantity(entry.id);
          const unchanged = saved > 0 && draft === saved;
          const c = copyOf(entry);
          const image = IMAGES_ENABLED ? entry.image : null;
          return <motion.article className={ui.row} role="row" key={entry.id} {...fade}>
            <div className={ui.spec}>
              <span className={ui.frame}>{image ? <Image src={image} alt="" width={72} height={72} /> : <span className={ui.frameEmpty} aria-hidden="true"><Icon size={22}/></span>}</span>
              <span className={ui.specText}>
                <Link href={`/marketplace/${entry.id}`} lang={isArabic ? 'ar' : 'en'}>{c.title}</Link>
                {c.desc ? <span className={ui.desc} lang={isArabic ? 'ar' : 'en'}>{c.desc}</span> : null}
                <small><Icon size={14} aria-hidden={true} />{tx(entry.subcategory || tax.subcategory)}</small>
              </span>
            </div>
            <span className={ui.cell} data-label={tx('Unit')}>{entry.unitOfMeasure ? tx(entry.unitOfMeasure) : t('Set later', 'يُحدد لاحقاً')}</span>
            <span className={ui.cell} data-label={tx('How it is bought')}>{tx(entry.purchaseUnit ?? 'Quantity set in the request')}</span>
            <span className={ui.stepper} aria-label={`${t('Quantity for', 'الكمية لـ')} ${c.title}`}>
              <button type="button" onClick={() => setQuantities((q) => ({ ...q, [entry.id]: Math.max(1, draft - 1) }))} aria-label={`${tx('Decrease')} ${c.title}`}>−</button>
              <input inputMode="numeric" aria-label={`${c.title} ${tx('Quantity')}`} value={draft} onChange={(e) => {
                const next = Number(e.target.value);
                if (Number.isInteger(next) && next > 0 && next < 100000) setQuantities((q) => ({ ...q, [entry.id]: next }));
              }} />
              <button type="button" onClick={() => setQuantities((q) => ({ ...q, [entry.id]: draft + 1 }))} aria-label={`${tx('Increase')} ${c.title}`}>+</button>
            </span>
            <button type="button" className={ui.add} disabled={unchanged} onClick={() => saveQuantity(entry.id)}>{tx(unchanged ? 'In the list' : saved ? 'Update' : 'Add to list')}</button>
          </motion.article>;
        })}
      </div>
    </section>) : <div className={styles.empty}><h3>{tx('No records match this selection.')}</h3><p>{tx('Clear the search or choose another operating category. If the item is absent, a hotel can still create a structured requirement.')}</p><button type="button" onClick={clearAll}>{tx('Show all records')}</button></div>}

    <div className={ui.guide}>
      <h2>{t('Controlled buying path, step by step', 'مسار الشراء المنضبط خطوة بخطوة')}</h2>
      <BuyingPath />
    </div>
    </div>
  </section>;
}

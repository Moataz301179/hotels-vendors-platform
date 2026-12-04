'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { ArrowUpRight, Search, X } from '@/components/ui/editorial-marks';
import { SupplierCard } from './supplier-card';
import { SupplierLogo } from './supplier-logo';
import {
  REGISTRY_VERIFICATION_META,
  registryCategoriesSorted,
  registryCategoryMeta,
  registryHost,
  type RegistryCategory,
  type RegistryEntry,
} from '@/lib/registry/supplier-registry';
import styles from './supplier-registry.module.css';
import { useLanguage } from '@/lib/i18n/language-context';

/**
 * Everything a buyer might reasonably type — supplier brand, domain, city,
 * product family, category label and blurb — folded into one lowercase index.
 * Without the category layer, searching "detergent" or "linen" found nothing
 * because those words only exist in category metadata, not the entry itself.
 */
function searchableText(entry: RegistryEntry): string {
  const meta = registryCategoryMeta(entry.category);
  const host = registryHost(entry.website) ?? '';
  return [
    entry.name,
    entry.website,
    host,
    host.replace(/[^a-z0-9]/gi, ' '),
    entry.city ?? '',
    entry.note,
    entry.category.replace(/_/g, ' '),
    meta?.label ?? '',
    meta?.blurb ?? '',
    ...(meta?.families ?? []),
  ]
    .join(' ')
    .toLowerCase();
}

type Props = {
  entries: RegistryEntry[];
  initialCategory?: RegistryCategory | null;
  initialQuery?: string;
};

/**
 * Supplier registry — the visual, clickable marketplace supplier directory.
 *
 * Consumables-first: eight categories hotels consume fastest, each showing real
 * public-page references. Every tile links out to the supplier's own site.
 *
 * Verification is a legitimacy badge only (real business, not spam). It is not
 * a funding approval, a price check or an HV endorsement.
 */
export function SupplierRegistry({ entries, initialCategory, initialQuery }: Props) {
  const { t, tx } = useLanguage();
  const categories = registryCategoriesSorted();
  const [activeCategory, setActiveCategory] = useState<RegistryCategory | null>(
    initialCategory ?? null,
  );
  const [query, setQuery] = useState(initialQuery ?? '');
  const [openId, setOpenId] = useState<string | null>(null);
  // Render in pages so the grid stays fast at registry scale (680+ entries).
  const [page, setPage] = useState(1);
  const [galleryRotation, setGalleryRotation] = useState(0);
  const PAGE_SIZE = 24;

  // Sync the query when the incoming search param changes, without an effect.
  const [seenInitialQuery, setSeenInitialQuery] = useState(initialQuery);
  if (initialQuery !== seenInitialQuery) {
    setSeenInitialQuery(initialQuery);
    setQuery(initialQuery ?? '');
  }

  useEffect(() => {
    if (!entries.length) return;
    const kickoff = window.setTimeout(() => {
      setGalleryRotation(Math.floor(Math.random() * entries.length));
    }, 0);
    return () => window.clearTimeout(kickoff);
  }, [entries.length]);

  useEffect(() => {
    if (query || activeCategory || entries.length < 2) return;
    const timer = window.setInterval(() => {
      setGalleryRotation((current) => current + 1);
      setPage(1);
    }, 24000);
    return () => window.clearInterval(timer);
  }, [query, activeCategory, entries.length]);

  const orderedEntries = useMemo(() => {
    if (!entries.length) return entries;
    const offset = ((galleryRotation % entries.length) + entries.length) % entries.length;
    if (!offset) return entries;
    return [...entries.slice(offset), ...entries.slice(0, offset)];
  }, [entries, galleryRotation]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of entries) map.set(entry.category, (map.get(entry.category) ?? 0) + 1);
    return map;
  }, [entries]);

  const searchIndex = useMemo(
    () => new Map(entries.map((entry) => [entry.id, searchableText(entry)])),
    [entries],
  );

  const visible = useMemo(() => {
    // Every token must match somewhere in the entry's searchable text, so
    // "horeca chemical" and "juhayna dairy" both narrow correctly.
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return orderedEntries.filter((entry) => {
      if (activeCategory && entry.category !== activeCategory) return false;
      if (!tokens.length) return true;
      const hay = searchIndex.get(entry.id) ?? '';
      return tokens.every((token) => hay.includes(token));
    });
  }, [orderedEntries, activeCategory, query, searchIndex]);

  const paged = useMemo(() => visible.slice(0, page * PAGE_SIZE), [visible, page]);
  const openEntry = openId ? entries.find((entry) => entry.id === openId) ?? null : null;
  const activeMeta = activeCategory ? registryCategoryMeta(activeCategory) : null;

  return (
    <div className={styles.registry}>
      {/* ── Masthead ───────────────────────────────────────────── */}
      <header className={styles.masthead}>
        <div className={styles.mastheadTop}>
          <p className={styles.eyebrow}>{t('registry.kicker')}</p>
          <p className={styles.countLine}>
            <strong>{entries.length}</strong> {t('registry.count')}
            <span className={styles.countDivider} aria-hidden="true" />
            <strong>{categories.filter((meta) => counts.has(meta.code)).length}</strong> {t('registry.categories')}
          </p>
        </div>
        <h1 className={styles.title}>
          {t('registry.title')}
        </h1>
        <p className={styles.lede}>
          {t('registry.lede')}
        </p>

        {/* ── Search ──────────────────────────────────────────── */}
        <div className={styles.searchWrap}>
          <Search size={18} aria-hidden="true" className={styles.searchIcon} />
          <input
            type="search"
            className={styles.search}
            placeholder={t('registry.search')}
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }}
            aria-label={t('registry.search')}
          />
          {query ? (
            <button
              type="button"
              className={styles.searchClear}
              onClick={() => { setQuery(''); setPage(1); }}
              aria-label={t('registry.clearSearch')}
            >
              <X size={15} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </header>

      {/* ── Category rail ─────────────────────────────────────── */}
      <nav className={styles.rail} aria-label={t('registry.categories')}>
        <button
          type="button"
          className={`${styles.railItem} ${activeCategory === null ? styles['is-active'] : ''}`}
          aria-pressed={activeCategory === null}
          onClick={() => { setActiveCategory(null); setPage(1); }}
        >
          <span className={styles.railIcon} aria-hidden="true">00</span>
          <span className={styles.railLabel}>{t('registry.allCategories')}</span>
          <span className={styles.railCount}>{entries.length}</span>
        </button>
        {categories.map((meta, index) => {
          const count = counts.get(meta.code) ?? 0;
          const isActive = activeCategory === meta.code;
          return (
            <button
              key={meta.code}
              type="button"
              className={`${styles.railItem} ${isActive ? styles['is-active'] : ''}`}
              aria-pressed={isActive}
              onClick={() => { setActiveCategory(isActive ? null : meta.code); setPage(1); }}
              title={tx(meta.blurb)}
            >
              <span className={styles.railIcon} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className={styles.railLabel}>{tx(meta.label)}</span>
              <span className={styles.railCount}>{count}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Active category banner ────────────────────────────── */}
      {activeMeta ? (
        <div className={styles.banner}>
          <div>
            <p className={styles.bannerLabel}>{tx(activeMeta.label)}</p>
            <p className={styles.bannerBlurb}>{tx(activeMeta.blurb)}</p>
          </div>
          <div className={styles.bannerFamilies} aria-hidden="true">
            {activeMeta.families.map((family) => (
              <span key={family}>{family}</span>
            ))}
          </div>
        </div>
      ) : null}

      {/* ── Grid ──────────────────────────────────────────────── */}
      {visible.length ? (
        <>
          <SupplierCard
            entries={paged}
            activeId={openId}
            onOpen={(entry) => setOpenId((current) => (current === entry.id ? null : entry.id))}
          />
          {paged.length < visible.length ? (
            <div className={styles.pagination}>
              <p>{t('products.showing')} {paged.length} {t('products.of')} {visible.length} {t('registry.references')}</p>
              <button type="button" className={styles.loadMore} onClick={() => setPage((p) => p + 1)}>
                {t('registry.showMore')}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>{t('registry.noMatch')}</p>
          <p className={styles.emptyBody}>
            {t('registry.noMatchBody')}
          </p>
          <button
            type="button"
            className={styles.emptyReset}
            onClick={() => {
              setQuery('');
              setActiveCategory(null);
            }}
          >
            {t('registry.reset')}
          </button>
        </div>
      )}

      {/* ── Detail sheet ──────────────────────────────────────── */}
      {openEntry ? (
        <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={openEntry.name}>
          <div className={styles.sheetPanel}>
            <button
              type="button"
              className={styles.sheetClose}
              onClick={() => setOpenId(null)}
              aria-label={t('registry.close')}
            >
              <X size={18} aria-hidden="true" />
            </button>

            {openEntry.heroImage ? (
              <div className={styles.sheetHero}>
                <Image
                  src={openEntry.heroImage}
                  alt={`${openEntry.name} — image from its own website`}
                  fill
                  sizes="(max-width: 760px) 100vw, 420px"
                  className={styles.sheetHeroImage}
                />
              </div>
            ) : null}

            <div className={styles.sheetHead}>
              <SupplierLogo name={openEntry.name} src={openEntry.logo} className={styles.sheetMark} imageClassName={styles.sheetLogo} />
              <div>
                <p className={styles.sheetEyebrow}>{t('registry.reference')}</p>
                <h2 className={styles.sheetTitle}>{openEntry.name}</h2>
              </div>
            </div>

            <VerifyLine state={openEntry.verification} note={openEntry.verificationNote} />
            {openEntry.verification === 'VERIFIED_SUPPLIER' ? (
              <p className={styles.sheetDisclaimer}>{t('registry.reviewedNote')}</p>
            ) : null}

            <dl className={styles.sheetMeta}>
              <div>
                <dt>{t('registry.category')}</dt>
                <dd>{tx(registryCategoryMeta(openEntry.category)?.label ?? openEntry.category)}</dd>
              </div>
              {openEntry.city ? (
                <div>
                  <dt>{t('registry.location')}</dt>
                  <dd>{tx(openEntry.city)}</dd>
                </div>
              ) : null}
            </dl>

            <div className={styles.sheetActions}>
              <a
                className={styles.sheetPrimary}
                href={openEntry.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                {t('registry.browse')} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <Link
                className={styles.sheetSecondary}
                href="/login?redirect_url=%2Fworkspace%2Fmarketplace"
                onClick={() => setOpenId(null)}
              >
                {t('registry.addRequirement')}
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function VerifyLine({
  state,
  note,
}: {
  state: RegistryEntry['verification'];
  note?: string | null;
}) {
  const { tx } = useLanguage();
  const meta = REGISTRY_VERIFICATION_META[state];
  const Icon =
    state === 'VERIFIED_SUPPLIER' ? CheckCircle2 : state === 'REJECTED_SPAM' ? XCircle : Clock3;
  return (
    <p
      className={`${styles.sheetVerify} ${styles[`tone_${meta.tone}`] ?? ''}`}
      title={tx(meta.detail)}
    >
      <Icon size={15} aria-hidden="true" />
      <span>{tx(meta.label)}</span>
      {note ? <span className={styles.sheetVerifyNote}> — {note}</span> : null}
    </p>
  );
}

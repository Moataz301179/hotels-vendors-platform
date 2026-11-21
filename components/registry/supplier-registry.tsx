'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowUpRight, CheckCircle2, Clock3, XCircle, Search, X,
  LayoutGrid, Wheat, Coffee, Snowflake, SprayCan, ScrollText,
  Sparkles, Layers, Package, CookingPot, UtensilsCrossed,
  Armchair, Shirt, Waves, Tv,
  type LucideIcon,
} from 'lucide-react';
import { SupplierCard } from './supplier-card';
import {
  REGISTRY_VERIFICATION_META,
  registryCategoriesSorted,
  registryCategoryMeta,
  registryHost,
  type RegistryCategory,
  type RegistryEntry,
} from '@/lib/registry/supplier-registry';
import styles from './supplier-registry.module.css';

/** One symbol per category so the rail reads at a glance, not as a wall of text. */
const CATEGORY_ICONS: Record<RegistryCategory, LucideIcon> = {
  FOOD_BEVERAGE_DRY_GOODS: Wheat,
  FOOD_BEVERAGE_BEVERAGES: Coffee,
  FOOD_BEVERAGE_CHILLED_FROZEN: Snowflake,
  HOUSEKEEPING_CLEANING_CHEMICALS: SprayCan,
  HOUSEKEEPING_PAPER_DISPOSABLES: ScrollText,
  GUEST_AMENITIES: Sparkles,
  LINEN_TEXTILES: Layers,
  PACKAGING_DISPOSABLES: Package,
  COMMERCIAL_KITCHEN: CookingPot,
  TABLEWARE_BUFFET: UtensilsCrossed,
  FFE_FURNITURE: Armchair,
  STAFF_UNIFORMS: Shirt,
  OUTDOOR_POOL: Waves,
  IN_ROOM_EQUIPMENT: Tv,
};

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
export function SupplierRegistry({ entries, initialCategory }: Props) {
  const categories = registryCategoriesSorted();
  const [activeCategory, setActiveCategory] = useState<RegistryCategory | null>(
    initialCategory ?? null,
  );
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  // Render in pages so the grid stays fast at registry scale (680+ entries).
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 24;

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
    return entries.filter((entry) => {
      if (activeCategory && entry.category !== activeCategory) return false;
      if (!tokens.length) return true;
      const hay = searchIndex.get(entry.id) ?? '';
      return tokens.every((token) => hay.includes(token));
    });
  }, [entries, activeCategory, query, searchIndex]);

  const paged = useMemo(() => visible.slice(0, page * PAGE_SIZE), [visible, page]);
  const verifiedCount = entries.filter((e) => e.verification === 'VERIFIED_SUPPLIER').length;
  const openEntry = openId ? entries.find((entry) => entry.id === openId) ?? null : null;
  const activeMeta = activeCategory ? registryCategoryMeta(activeCategory) : null;

  return (
    <div className={styles.registry}>
      {/* ── Masthead ───────────────────────────────────────────── */}
      <header className={styles.masthead}>
        <div className={styles.mastheadTop}>
          <p className={styles.eyebrow}>Supplier registry</p>
          <p className={styles.countLine}>
            <strong>{entries.length}</strong> public references
            <span className={styles.countDivider} aria-hidden="true" />
            <strong>{verifiedCount}</strong> verified
          </p>
        </div>
        <h1 className={styles.title}>
          The consumables hotels reorder every week.
        </h1>
        <p className={styles.lede}>
          Every tile is a real supplier&apos;s own website — click through to browse their
          catalogue, then bring what you need back into a protected requirement.
        </p>

        {/* ── Search ──────────────────────────────────────────── */}
        <div className={styles.searchWrap}>
          <Search size={18} aria-hidden="true" className={styles.searchIcon} />
          <input
            type="search"
            className={styles.search}
            placeholder="Search brand, product, city or category"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }}
            aria-label="Search the supplier registry by brand, product, city or category"
          />
          {query ? (
            <button
              type="button"
              className={styles.searchClear}
              onClick={() => { setQuery(''); setPage(1); }}
              aria-label="Clear search"
            >
              <X size={15} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </header>

      {/* ── Category rail ─────────────────────────────────────── */}
      <nav className={styles.rail} aria-label="Consumable categories">
        <button
          type="button"
          className={`${styles.railItem} ${activeCategory === null ? styles['is-active'] : ''}`}
          onClick={() => { setActiveCategory(null); setPage(1); }}
        >
          <LayoutGrid size={15} aria-hidden="true" className={styles.railIcon} />
          <span className={styles.railLabel}>All categories</span>
          <span className={styles.railCount}>{entries.length}</span>
        </button>
        {categories.map((meta) => {
          const count = counts.get(meta.code) ?? 0;
          const isActive = activeCategory === meta.code;
          const Icon = CATEGORY_ICONS[meta.code] ?? Package;
          return (
            <button
              key={meta.code}
              type="button"
              className={`${styles.railItem} ${isActive ? styles['is-active'] : ''}`}
              onClick={() => { setActiveCategory(isActive ? null : meta.code); setPage(1); }}
              title={meta.blurb}
            >
              <Icon size={15} aria-hidden="true" className={styles.railIcon} />
              <span className={styles.railLabel}>{meta.label}</span>
              <span className={styles.railCount}>{count}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Active category banner ────────────────────────────── */}
      {activeMeta ? (
        <div className={styles.banner}>
          <div>
            <p className={styles.bannerLabel}>{activeMeta.label}</p>
            <p className={styles.bannerBlurb}>{activeMeta.blurb}</p>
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
              <p>Showing {paged.length} of {visible.length} references</p>
              <button type="button" className={styles.loadMore} onClick={() => setPage((p) => p + 1)}>
                Show more suppliers
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No supplier matches that search.</p>
          <p className={styles.emptyBody}>
            Try a brand, a domain, a product family or a city — or clear the filter to see every reference.
          </p>
          <button
            type="button"
            className={styles.emptyReset}
            onClick={() => {
              setQuery('');
              setActiveCategory(null);
            }}
          >
            Reset search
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
              aria-label="Close supplier details"
            >
              ✕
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
              <span className={styles.sheetMark}>
                {openEntry.logo ? (
                  <Image src={openEntry.logo} alt="" fill sizes="64px" className={styles.sheetLogo} />
                ) : (
                  openEntry.name.slice(0, 2).toUpperCase()
                )}
              </span>
              <div>
                <p className={styles.sheetEyebrow}>Supplier reference</p>
                <h2 className={styles.sheetTitle}>{openEntry.name}</h2>
              </div>
            </div>

            <VerifyLine state={openEntry.verification} note={openEntry.verificationNote} />

            <dl className={styles.sheetMeta}>
              <div>
                <dt>Category</dt>
                <dd>{registryCategoryMeta(openEntry.category)?.label ?? openEntry.category}</dd>
              </div>
              {openEntry.city ? (
                <div>
                  <dt>Location</dt>
                  <dd>{openEntry.city}</dd>
                </div>
              ) : null}
              <div>
                <dt>Source observed</dt>
                <dd>{openEntry.observedAt}</dd>
              </div>
            </dl>

            {openEntry.note ? <p className={styles.sheetNote}>{openEntry.note}</p> : null}

            <div className={styles.sheetActions}>
              <a
                className={styles.sheetPrimary}
                href={openEntry.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                Browse their site <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <Link
                className={styles.sheetSecondary}
                href="/login?redirect_url=%2Fworkspace%2Fmarketplace"
                onClick={() => setOpenId(null)}
              >
                Add to a requirement
              </Link>
            </div>

            <p className={styles.sheetDisclaimer}>
              A verified supplier is a real business confirmed by review. It is not a funding
              approval, a price check or a guarantee. Commercial terms stay with the supplier.
            </p>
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
  const meta = REGISTRY_VERIFICATION_META[state];
  const Icon =
    state === 'VERIFIED_SUPPLIER' ? CheckCircle2 : state === 'REJECTED_SPAM' ? XCircle : Clock3;
  return (
    <p
      className={`${styles.sheetVerify} ${styles[`tone_${meta.tone}`] ?? ''}`}
      title={meta.detail}
    >
      <Icon size={15} aria-hidden="true" />
      <span>{meta.label}</span>
      {note ? <span className={styles.sheetVerifyNote}> — {note}</span> : null}
    </p>
  );
}

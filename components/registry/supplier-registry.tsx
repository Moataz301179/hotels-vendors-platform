'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Clock3, XCircle, Search } from 'lucide-react';
import { SupplierCard } from './supplier-card';
import {
  REGISTRY_VERIFICATION_META,
  registryCategoriesSorted,
  registryCategoryMeta,
  type RegistryCategory,
  type RegistryEntry,
} from '@/lib/registry/supplier-registry';
import styles from './supplier-registry.module.css';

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

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of entries) map.set(entry.category, (map.get(entry.category) ?? 0) + 1);
    return map;
  }, [entries]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (activeCategory && entry.category !== activeCategory) return false;
      if (!needle) return true;
      return (
        entry.name.toLowerCase().includes(needle) ||
        entry.city?.toLowerCase().includes(needle) ||
        entry.note.toLowerCase().includes(needle) ||
        entry.website.toLowerCase().includes(needle)
      );
    });
  }, [entries, activeCategory, query]);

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
          <Search size={16} aria-hidden="true" className={styles.searchIcon} />
          <input
            type="search"
            className={styles.search}
            placeholder="Search supplier, city or product family"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search the supplier registry"
          />
        </div>
      </header>

      {/* ── Category rail ─────────────────────────────────────── */}
      <nav className={styles.rail} aria-label="Consumable categories">
        <button
          type="button"
          className={`${styles.railItem} ${activeCategory === null ? styles['is-active'] : ''}`}
          onClick={() => setActiveCategory(null)}
        >
          <span className={styles.railLabel}>All categories</span>
          <span className={styles.railCount}>{entries.length}</span>
        </button>
        {categories.map((meta) => {
          const count = counts.get(meta.code) ?? 0;
          const isActive = activeCategory === meta.code;
          return (
            <button
              key={meta.code}
              type="button"
              className={`${styles.railItem} ${isActive ? styles['is-active'] : ''}`}
              onClick={() => setActiveCategory(isActive ? null : meta.code)}
            >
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
        <SupplierCard
          entries={visible}
          activeId={openId}
          onOpen={(entry) => setOpenId((current) => (current === entry.id ? null : entry.id))}
        />
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No supplier matches that search.</p>
          <p className={styles.emptyBody}>
            Try a city, a product family, or clear the filter to see all references.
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

            <p className={styles.sheetEyebrow}>Supplier reference</p>
            <h2 className={styles.sheetTitle}>{openEntry.name}</h2>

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

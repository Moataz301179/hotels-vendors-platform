'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import styles from './catalog.module.css';
import { buildTree, itemsIn, type CatalogItem } from './catalog-taxonomy';

const PAGE_SIZE = 96;

export default function CatalogExplorer({
  items,
  initialGroup = null,
}: {
  items: CatalogItem[];
  initialGroup?: string | null;
}) {
  const [group, setGroup] = useState<string | null>(initialGroup);
  const [sub, setSub] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [query, setQuery] = useState('');
  // Motion that explains a change: when the filter reflows the list, items move
  // instead of teleporting. No decoration, 200ms, and it respects reduced motion.
  const [gridRef] = useAutoAnimate<HTMLElement>();

  const tree = useMemo(() => buildTree(items), [items]);
  const scoped = useMemo(() => itemsIn(items, group, sub), [items, group, sub]);

  // A catalogue of three thousand items is unusable without search. Matching is
  // on the words a buyer actually types: product name, sub-category, group.
  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return scoped;
    const words = term.split(/\s+/);
    return scoped.filter((item) => {
      const haystack = `${item.name} ${item.subcategory ?? ''} ${item.group} ${item.catalogId ?? ''}`.toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
  }, [scoped, query]);

  const visible = shown.slice(0, limit);

  function pick(g: string | null, s: string | null) {
    setGroup(g);
    setSub(s);
    setLimit(PAGE_SIZE);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className={styles.sideToggle}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Hide categories' : 'Categories & sub-categories'}
      </button>
      <div className={styles.layout}>
        <aside className={`${styles.side} ${open ? styles.sideOpen : ''}`} aria-label="Catalogue categories">
          <p className={styles.sideTitle}>Categories</p>
          <button
            type="button"
            className={`${styles.sideBtn} ${!group ? styles.sideOn : ''}`}
            aria-pressed={!group}
            onClick={() => pick(null, null)}
          >
            <span>All products</span>
            <span className={styles.sideCount}>{items.length}</span>
          </button>
          {tree.map((g) => {
            const isOn = group === g.name;
            return (
              <div key={g.name}>
                <button
                  type="button"
                  className={`${styles.sideBtn} ${isOn && !sub ? styles.sideOn : ''}`}
                  aria-pressed={isOn && !sub}
                  onClick={() => pick(g.name, null)}
                >
                  <span>{g.name}</span>
                  <span className={styles.sideCount}>{g.count}</span>
                </button>
                {isOn && g.subs.length > 0 && (
                  <ul className={styles.subs}>
                    {g.subs.map((s) => (
                      <li key={s.label}>
                        <button
                          type="button"
                          className={`${styles.subBtn} ${sub === s.label ? styles.subOn : ''}`}
                          aria-pressed={sub === s.label}
                          onClick={() => pick(g.name, s.label)}
                        >
                          <span>{s.label}</span>
                          <span className={styles.sideCount}>{s.count}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </aside>
        <div>
          <div className={styles.searchRow}>
            <label className={styles.search}>
              <Search size={18} aria-hidden="true" />
              <span className="sr-only">Search the catalogue</span>
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setLimit(PAGE_SIZE);
                }}
                placeholder="Search towels, linen, coffee, packaging…"
                autoComplete="off"
              />
            </label>
            {query ? (
              <button type="button" className={styles.searchClear} onClick={() => setQuery('')}>
                Clear
              </button>
            ) : null}
          </div>

          <nav className={styles.chips} aria-label="Product groups">
            <button
              type="button"
              className={!group ? styles.on : ''}
              aria-pressed={!group}
              onClick={() => pick(null, null)}
            >
              All {items.length}
            </button>
            {tree.map((g) => (
              <button
                key={g.name}
                type="button"
                className={group === g.name ? styles.on : ''}
                aria-pressed={group === g.name}
                onClick={() => pick(g.name, null)}
              >
                {g.name}
              </button>
            ))}
          </nav>
          <p className={styles.status} role="status">
            Showing {visible.length} of {shown.length} products
            {query ? ` · “${query}”` : ''}
            {group ? ` · ${group}` : ''}
            {sub ? ` · ${sub}` : ''}
          </p>

          {shown.length === 0 ? (
            <div className={styles.empty}>
              <strong>No product matches “{query}”.</strong>
              <p>Try a shorter word — for example “towel”, “linen”, “coffee” or “packaging”.</p>
              <button type="button" className={styles.moreBtn} onClick={() => setQuery('')}>
                Clear the search
              </button>
            </div>
          ) : null}
          <section className={styles.grid} aria-label="Products" ref={gridRef}>
            {visible.map((i) => (
              <Link key={i.catalogId ?? i.rank} href={`/catalog/p/${i.catalogId}`} className={styles.cardLink}>
                <article className={styles.card} data-group={i.group}>
                  <div className={styles.img}>
                    {i.image ? (
                      <Image
                        src={i.image}
                        alt={i.name}
                        width={i.w}
                        height={i.h}
                        unoptimized
                        loading={i.rank <= 24 ? 'eager' : 'lazy'}
                      />
                    ) : (
                      <span className={styles.noImage}>No pack photo</span>
                    )}
                  </div>
                  <div className={styles.body}>
                    <span className={`${styles.tag} ${styles.tag2}`}>{i.subcategory ?? i.group}</span>
                    <h2>{i.name}</h2>
                    <p>{i.group}</p>
                    {i.availability === 'planned' ? (
                      <p className={styles.planned}>Planned — not yet manufactured</p>
                    ) : null}
                  </div>
                </article>
              </Link>
            ))}
          </section>
          {visible.length < shown.length && (
            <div className={styles.more}>
              <button type="button" className={styles.moreBtn} onClick={() => setLimit((v) => v + PAGE_SIZE)}>
                Show more products
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

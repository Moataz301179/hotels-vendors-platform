'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import styles from './catalog.module.css';
import { buildTree, itemsIn, type CatalogItem } from './catalog-taxonomy';

export default function CatalogExplorer({ items }: { items: CatalogItem[] }) {
  const [group, setGroup] = useState<string | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const tree = useMemo(() => buildTree(items), [items]);
  const shown = useMemo(() => itemsIn(items, group, sub), [items, group, sub]);

  function pick(g: string | null, s: string | null) {
    setGroup(g);
    setSub(s);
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
            {shown.length} of {items.length} products
            {group ? ` · ${group}` : ''}
            {sub ? ` · ${sub}` : ''}
          </p>
          <section className={styles.grid} aria-label="Products">
            {shown.map((i) => (
              <article key={i.rank} className={styles.card} data-group={i.group}>
                <div className={styles.img}>
                  <Image
                    src={i.image}
                    alt={i.name}
                    width={i.w}
                    height={i.h}
                    unoptimized
                    loading={i.rank <= 12 ? 'eager' : 'lazy'}
                  />
                </div>
                <div className={styles.body}>
                  <span className={i.tier === 1 ? styles.tag : `${styles.tag} ${styles.tag2}`}>
                    {i.tier === 1 ? 'Core staple' : 'Extended'}
                  </span>
                  <h2>{i.name}</h2>
                  <p>{i.group}</p>
                  <p className={styles.sup}>{i.supplier}</p>
                </div>
              </article>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}

import Image from 'next/image';
import { publicPageMetadata } from '@/lib/seo';
import catalog from '@/data/approved-catalog-first200.json';
import styles from './catalog.module.css';

export const metadata = publicPageMetadata(
  'Most-used hotel supplies',
  'Listed products that Egyptian 3 to 5 star hotels use every day: food and beverage, housekeeping, linen and paper.',
  '/catalog',
);

type Item = { rank: number; tier: number; group: string; name: string; supplier: string; image: string; w: number; h: number };
const GROUPS = ['Food and beverage', 'Housekeeping', 'Linen', 'Paper and disposables', 'Amenities', 'Tableware'];

export default function CatalogPage() {
  const items = catalog.items as Item[];
  const groups = GROUPS.filter((g) => items.some((i) => i.group === g));
  return (
    <main className={`hv-public-page ${styles.page}`}>
      <section className={styles.head}>
        <h1>Most-used hotel supplies</h1>
        <p>Listed products that 3 to 5 star hotels in Egypt use every day. Ordered by typical daily use, not by sales. Product photos come from the listed suppliers.</p>
        <nav className={styles.chips} aria-label="Product groups">
          <a href="#all" className={styles.on}>All {items.length}</a>
          {groups.map((g) => <a key={g} href={`#${g.toLowerCase().replace(/[^a-z]+/g, '-')}`}>{g}</a>)}
        </nav>
      </section>
      <section id="all" className={styles.grid} aria-label="All products">
        {items.map((i) => (
          <article key={i.rank} className={styles.card} data-group={i.group}>
            <div className={styles.img}><Image src={i.image} alt={i.name} width={i.w} height={i.h} unoptimized loading={i.rank <= 12 ? 'eager' : 'lazy'} /></div>
            <div className={styles.body}>
              <span className={i.tier === 1 ? styles.tag : `${styles.tag} ${styles.tag2}`}>{i.tier === 1 ? 'Core staple' : 'Extended'}</span>
              <h2>{i.name}</h2>
              <p>{i.group}</p>
              <p className={styles.sup}>{i.supplier}</p>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

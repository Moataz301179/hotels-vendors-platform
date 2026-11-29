import { publicPageMetadata } from '@/lib/seo';
import catalog from '@/data/approved-catalog-first200.json';
import styles from './catalog.module.css';
import CatalogExplorer from './catalog-explorer';
import type { CatalogItem } from './catalog-taxonomy';

export const metadata = publicPageMetadata(
  'Most-used hotel supplies',
  'Listed products that Egyptian 3 to 5 star hotels use every day: food and beverage, housekeeping, linen and paper.',
  '/catalog',
);

export default function CatalogPage() {
  const items = catalog.items as CatalogItem[];
  return (
    <main className={`hv-public-page ${styles.page}`}>
      <section className={styles.head}>
        <h1>Most-used hotel supplies</h1>
        <p>Listed products that 3 to 5 star hotels in Egypt use every day. Ordered by typical daily use, not by sales. Product photos come from the listed suppliers.</p>
      </section>
      <CatalogExplorer items={items} />
    </main>
  );
}

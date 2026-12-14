import { publicPageMetadata } from '@/lib/seo';
import catalog from '@/data/catalog-3k.json';
import styles from './catalog.module.css';
import CatalogExplorer from './catalog-explorer';
import type { CatalogItem } from './catalog-taxonomy';

export const metadata = publicPageMetadata(
  'Hotel supply catalogue',
  'Photo catalogue of products Egyptian hotels buy: food and beverage, furniture, linen, housekeeping, packaging, kitchen, tableware, outdoor and guest amenities. Supplier photos, no prices.',
  '/catalog',
);

type Row = {
  rank: number;
  catalogId: string;
  group: string;
  subcategory: string;
  name: string;
  supplier: string;
  image: string;
  w: number;
  h: number;
  source?: string;
  availability?: string;
  note?: string;
};

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawGroup = Array.isArray(params.group) ? params.group[0] : params.group;
  const rows = catalog.items as Row[];
  const items: CatalogItem[] = rows.map((row) => ({
    rank: row.rank,
    tier: 2,
    group: row.group,
    subcategory: row.subcategory,
    name: row.name,
    image: row.image,
    w: row.w,
    h: row.h,
    catalogId: row.catalogId,
    availability: row.availability,
    note: row.note,
  }));
  const groups = Array.from(new Set(items.map((item) => item.group)));
  const initialGroup = rawGroup && groups.includes(rawGroup) ? rawGroup : null;
  const supplierCount = new Set(rows.map((row) => row.supplier)).size;

  return (
    <main className={`hv-public-page ${styles.page}`}>
      <section className={styles.head}>
        <h1>Hotel supply catalogue.</h1>
        <p>
          {items.length.toLocaleString('en-GB')} listed products from {supplierCount} Egyptian
          suppliers. Photos come from the listed suppliers. Prices, stock and commercial terms are
          not published here: a hotel requests a product, and supplier terms arrive inside its
          workspace.
        </p>
      </section>
      <CatalogExplorer items={items} initialGroup={initialGroup} />
    </main>
  );
}

import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { publicPageMetadata } from '@/lib/seo';
import catalog from '@/data/catalog-3k.json';
import styles from '../../catalog.module.css';
import { CatalogRequestAction } from '@/components/marketing/catalog-request-action';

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
};

const rows = catalog.items as Row[];

export const metadata = publicPageMetadata(
  'Catalogue product',
  'A listed product from the HotelsVendors hotel supply catalogue. Supplier photo, no published price.',
  '/catalog',
);

export default async function CatalogProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = rows.find((row) => row.catalogId === id);
  if (!item) notFound();

  return (
    <main className={`hv-public-page ${styles.page}`}>
      <div className={styles.detail}>
        <div className={styles.detailMedia}>
          <Image src={item.image} alt={item.name} width={item.w} height={item.h} unoptimized />
        </div>
        <div className={styles.detailBody}>
          <Link href="/catalog" className={styles.secondaryLink}>
            <ArrowLeft size={15} aria-hidden="true" /> Back to the catalogue
          </Link>
          <h1>{item.name}</h1>
          <p className={styles.detailMeta}>
            {item.group} · {item.subcategory}
          </p>
          <p className={styles.detailMeta}>Listed by {item.supplier}</p>
          {item.source ? (
            <p className={styles.detailMeta}>
              <a className={styles.secondaryLink} href={item.source} rel="nofollow noopener" target="_blank">
                Supplier product page
              </a>
            </p>
          ) : null}
          <p className={styles.detailMeta}>
            No price, stock or commercial term is published for a catalogue product. A hotel records
            the requirement here, and supplier terms come back inside the hotel workspace.
          </p>
          <div className={styles.detailActions}>
            <CatalogRequestAction catalogId={item.catalogId} name={item.name} />
            <Link href="/catalog" className={styles.secondaryLink}>
              Keep browsing the catalogue
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

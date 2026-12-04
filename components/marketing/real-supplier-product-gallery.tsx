'use client';

import Link from 'next/link';
import { ArrowUpRight } from '@/components/ui/editorial-marks';
import { SupplierLogo } from '@/components/registry/supplier-logo';
import { useLanguage } from '@/lib/i18n/language-context';

import type { RealSupplierProduct } from '@/lib/catalog/real-supplier-catalog';
import styles from './real-supplier-product-gallery.module.css';

type ShowcaseProps = {
  id: string;
  products: RealSupplierProduct[];
  eyebrow: string;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
};

function normalizeText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function RealSupplierProductShowcase({ id, products, eyebrow, title, description, actionHref, actionLabel }: ShowcaseProps) {
  const { tx } = useLanguage();
  if (!products.length) return null;
  return <section className={styles.showcase} aria-labelledby={id}>
    <div className={styles.shell}>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>{tx(eyebrow)}</p>
          <h2 id={id}>{tx(title)}</h2>
        </div>
        <div className={styles.headingCopy}>
          <p>{tx(description)}</p>
          {actionHref && actionLabel ? <Link href={actionHref} className={styles.headingAction}>{tx(actionLabel)} <ArrowUpRight size={15} aria-hidden="true" /></Link> : null}
        </div>
      </header>
      <RealSupplierProductGallery products={products} />
    </div>
  </section>;
}

export function RealSupplierProductGallery({ products }: { products: RealSupplierProduct[] }) {
  const { isArabic, t, tx } = useLanguage();
  if (!products.length) return null;
  const seen = new Set<string>();
  const seenTitles = new Set<string>();
  const unique = products.filter((product) => {
    const identity = `${normalizeText(product.supplierName)}:${normalizeText(product.productTitle)}`.toLocaleLowerCase('en');
    if (seen.has(product.productImage) || seenTitles.has(identity)) return false;
    seen.add(product.productImage);
    seenTitles.add(identity);
    return true;
  });
  return <div className={styles.grid}>
    {unique.map((product) => {
      const productTitle = normalizeText(product.productTitle);
      const productHeadingId = `supplier-product-${product.id}`;
      const unitLabel = [product.unitOfMeasure, product.packSize].filter(Boolean).join(' · ');
      const localizedUnit = isArabic
        ? unitLabel.replace(/\b(kilogram|kg)\b/gi, 'كجم').replace(/\b(piece|unit)\b/gi, 'قطعة').replace(/\b(liter|litre)\b/gi, 'لتر').replace(/\b(carton|case)\b/gi, 'كرتونة')
        : unitLabel;
      return <article className={styles.card} key={product.id} aria-labelledby={productHeadingId}>
        <figure className={styles.frame}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Downloaded first-party product asset stored under /public. */}
          <img src={product.productImage} alt={productTitle} loading="lazy" decoding="async" />
        </figure>
        <div className={`${styles.body} hv-observation-body`}>
          <div className={styles.categoryRow}>
            <span>{product.categoryCode} · {tx(product.categoryLabel)}</span>
          </div>
          <h3 id={productHeadingId} dir="auto">{productTitle}</h3>
          {localizedUnit ? <p className={styles.unitMeta}><span>{t("products.unitPack")}</span><strong>{localizedUnit}</strong></p> : null}
          <div className={styles.supplier}>
            <SupplierLogo name={product.supplierName} src={product.supplierLogo} className={styles.logoPlate} />
            <strong className={styles.supplierName}>{product.supplierName}</strong>
          </div>
          <div className={styles.actions}>
            <Link
              href={`/marketplace?productId=${encodeURIComponent(product.id)}`}
              className={styles.primaryAction}
              aria-label={`${t("products.viewInMarketplace")}: ${productTitle}`}
            >
              {t("products.viewInMarketplace")} <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>;
    })}
  </div>;
}

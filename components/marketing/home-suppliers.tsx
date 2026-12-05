"use client";

import Image from "next/image";

import { useLanguage } from "@/lib/i18n/language-context";
import type { ListedSupplierPhoto } from "@/lib/registry/listed-supplier-photos";

import styles from "./home-suppliers.module.css";

/**
 * Part 4 of Mozi order: the suppliers band.
 *
 * Source: HomeSupplierStrip's data (getListedSupplierPhotos), the reviewed
 * supplier allowlist where decision is "keep" and strict is true, each with the
 * photo the registry already ships. The strip itself leaves the hero, so no
 * supplier photo appears twice on the page, and each supplier is rendered once
 * here: a static grid, not a looping marquee, so no image is repeated.
 *
 * The band is the deep purple #4c404e, the tiles are the surface #f6f2ea, and
 * the accent is the brand gold. No plain white ground anywhere.
 */
export function HomeSuppliers({ listedSuppliers }: { listedSuppliers: ListedSupplierPhoto[] }) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  if (!listedSuppliers.length) return null;

  return (
    <section className={styles.root} aria-labelledby="home-suppliers-title">
      <div className={styles.shell}>
        <div className={styles.head}>
          <div>
            <p className={styles.kicker}>{T("Suppliers", "الموردون")}</p>
            <h2 id="home-suppliers-title" className={styles.title}>
              {T("Suppliers listed on the HotelsVendors registry", "موردون مدرجون في سجل HotelsVendors")}
            </h2>
          </div>
          <p className={styles.basis}>
            {T("Names and product photos belong to the suppliers.", "الأسماء وصور المنتجات خاصة بالموردين.")}
          </p>
        </div>

        <ul className={styles.grid}>
          {listedSuppliers.map((sup) => (
            <li key={sup.name} className={styles.tile}>
              <Image
                src={sup.image}
                alt=""
                width={72}
                height={54}
                sizes="72px"
                className={styles.photo}
              />
              <span className={styles.name}>{sup.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

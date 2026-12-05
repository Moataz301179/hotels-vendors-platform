"use client";

import Image from "next/image";
import Link from "next/link";

import { ArrowRight } from "@/components/ui/editorial-marks";
import { useLanguage } from "@/lib/i18n/language-context";

import { EditorialReveal } from "./motion-primitives";
import styles from "./homepage-editorial.module.css";
import { HomeCategoryStrip } from "./home-scroll-story";
import {
  HomeAudience,
  HomeHeroPortfolio,
  HomeSupplierStrip,
  type ListedSupplierPhoto,
} from "./home-hero-portfolio";
import { HomeHovinSection } from "./home-hovin";
import { HomeProductTour } from "./home-product-tour";

type FeaturedProduct = {
  id: string;
  supplierName: string;
  productTitle: string;
  productImage: string;
  categoryLabel: string;
  unitOfMeasure?: string | null;
  packSize?: string | null;
};

type OperatingArea = {
  code: string;
  title: string;
  shortTitle: string;
  group: string;
  subcategories: readonly string[];
  image: string;
  imageAlt: string;
  supplierCount: number;
};

type SupplierMark = {
  name: string;
  logo: string;
};

type CatalogueTotals = {
  supplierCount: number;
  productCount: number;
  updatedLabel: string;
  registrySupplierCount?: number;
};

type HomepageEditorialProps = {
  supplierCount: number;
  operatingAreas: OperatingArea[];
  featuredProducts: FeaturedProduct[];
  supplierMarks: SupplierMark[];
  listedSuppliers: ListedSupplierPhoto[];
  catalogueTotals: CatalogueTotals;
};

export function HomepageEditorial({
  operatingAreas,
  supplierMarks,
  listedSuppliers,
}: HomepageEditorialProps) {
  return (
    <div className={styles.page} data-homepage>
      <HomeHeroPortfolio />
      <HomeProductTour />
      <HomeHovinSection />
      <HomeAudience />
      <HomeCategoryStrip areas={operatingAreas} />
      <SupplierNetwork marks={supplierMarks} listedSuppliers={listedSuppliers} />
      <HomeScopeNote />
    </div>
  );
}

function HomeScopeNote() {
  const { isArabic } = useLanguage();
  const modules = isArabic
    ? ["تكامل محرك التخطيط (غير مدمج)", "SAP", "Odoo", "المحاسبة", "موصلات API"]
    : ["Planning engine integration (unintegrated)", "SAP", "Odoo", "Accounting", "API connectors"];
  const badge = isArabic ? "غير متصل" : "Not connected";

  return (
    <section className={styles.scopeNote} aria-label={isArabic ? "نطاق البيانات" : "Data scope"}>
      <div className={styles.scopeShell}>
        <p className={styles.scopeKicker}>{isArabic ? "نطاق البيانات" : "Data scope"}</p>
        <div className={styles.scopeGrid}>
          <div className={styles.scopeGroup}>
            <h2>{isArabic ? "بيانات توضيحية" : "Sample data"}</h2>
            <p>
              {isArabic
                ? "جميع الشاشات والأرقام والسجلات في هذه الصفحة توضيحية."
                : "All screens, figures and records on this page are illustrative."}
            </p>
          </div>
          <div className={`${styles.scopeGroup} ${styles.scopeGroupDivided}`}>
            <h2>{isArabic ? "غير مدمج بعد" : "Not yet integrated"}</h2>
            <ul className={styles.scopeList}>
              {modules.map((module) => (
                <li key={module}>
                  <span>{module}</span>
                  <span className={styles.scopeBadge}>{badge}</span>
                </li>
              ))}
            </ul>
            <p className={styles.scopeClosing}>
              {isArabic
                ? "لا تُعرض هذه الوحدات كوظائف مباشرة."
                : "These modules are not presented as live."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SupplierNetwork({
  marks,
  listedSuppliers,
}: {
  marks: SupplierMark[];
  listedSuppliers: ListedSupplierPhoto[];
}) {
  const { isArabic, t } = useLanguage();

  return (
    <section className={styles.supplierSection} aria-labelledby="supplier-network-title">
      <div className={styles.sectionShell}>
        <EditorialReveal className={styles.sectionHeading}>
          <div>
            <p className={styles.kicker}>{t("home.supplierNetworkKicker")}</p>
            <h2 id="supplier-network-title">
              {isArabic
                ? "اعثر على موردين في سجل HotelsVendors."
                : "Find suppliers on the HotelsVendors registry."}
            </h2>
            <p className={styles.supplierBasis}>
              {isArabic
                ? "وجود في السجل فقط — وليس شراكة مؤكدة أو تزكية أو تسجيلًا مكتملًا."
                : "Registry presence only — not a confirmed partnership, endorsement or completed onboarding."}
            </p>
          </div>
          <Link href="/suppliers/registry" className={styles.textLink}>
            {isArabic ? "تصفح السجل" : "Browse registry"} <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </EditorialReveal>

        <HomeSupplierStrip listedSuppliers={listedSuppliers} />

        {marks.length ? (
          <>
            <div className={styles.supplierGrid}>
              {marks.map((mark) => (
                <Link
                  key={mark.name}
                  href="/suppliers/registry"
                  className={styles.marqueeMark}
                  aria-label={`${t("registry.browse")}: ${mark.name}`}
                >
                  <Image
                    src={mark.logo}
                    alt=""
                    width={150}
                    height={36}
                    sizes="150px"
                    className={styles.marqueeLogo}
                  />
                </Link>
              ))}
            </div>
            <p className={styles.supplierBasis}>
              {isArabic
                ? "أسماء الموردين وصور المنتجات مملوكة لأصحابها."
                : "Supplier names and product photos belong to their respective owners."}
            </p>
          </>
        ) : null}
      </div>
    </section>
  );
}

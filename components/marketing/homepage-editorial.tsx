"use client";

import { ArrowRight } from "@/components/ui/editorial-marks";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  FileCheck2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import type { TranslationKey } from "@/lib/i18n/translations";

import {
  EditorialReveal,
  StaggerIndex,
  StaggerIndexItem,
} from "./motion-primitives";
import styles from "./homepage-editorial.module.css";
import { HomeAdvantagePanels } from "./home-advantage-panels";
import { HomeCinematicHero } from "./home-cinematic-hero";
import { HomeCategoryOrbit } from "./home-category-orbit";
import { HomeScrollStory } from "./home-scroll-story";
import {
  HomeFitStrip,
  HomeHeroPortfolio,
  HomeSupplierStrip,
  type ListedSupplierPhoto,
} from "./home-hero-portfolio";
import { HomeWorkspace } from "./home-workspace";
import { HomeIntegration } from "./home-integration";
import { HomeSolverMotion } from "./home-solver-motion";
import { HomeEvidenceCounts } from "./home-evidence-counts";
import { HomeCostNow } from "./home-cost-now";
import { ScrollHeading } from "./scroll-heading";
import { HomeHovinSection, HomeHelpLine } from "./home-hovin";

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
  featuredProducts,
  supplierMarks,
  listedSuppliers,
  catalogueTotals,
}: HomepageEditorialProps) {
  const { isArabic, t } = useLanguage();

  return (
    <div className={styles.page} data-homepage>
      {/* 1. Hero */}
      <HomeCinematicHero />
      <HomeFitStrip />

      {/* 2. HOVIN — the owner-approved order is hero → systems strip → HOVIN →
             solver → cost → governance → help line → finale. Do not reorder
             this on design judgement; the sequence is the product argument. */}
      <HomeHovinSection />
      <div data-section="solver-explainer" className={styles.solverExplainer}>
        <EditorialReveal className={styles.solverExplainerInner}>
          <p className={styles.kicker}>{isArabic ? "عرض حي" : "Live solver showcase"}</p>
          <ScrollHeading className={styles.solverTitle}>
            {isArabic ? "متطلب واحد. خطة واحدة." : "One requirement in. One compliant plan out."}
          </ScrollHeading>
          <p className={styles.lead}>
            {isArabic
              ? "شغّل العرض أو تقدّم خطوة بخطوة لتتبّع طلب فندقي واحد عبر كل مورد مقابل المواصفة نفسها. التغيير في الكميات فقط؛ أسعار الوحدات وترسية الموردين تبقى مسجّلة كما هي."
              : "Step through one hotel requirement as it moves across every supplier against the same specification. Each preset changes quantities only; recorded unit prices and supplier awards stay unchanged."}
          </p>
        </EditorialReveal>
      </div>
      <HomeSolverMotion locale={isArabic ? "ar" : "en"} />

      {/* 4. Problem + controls */}
      <HomeCostNow locale={isArabic ? "ar" : "en"} />
      <HomeAdvantagePanels locale={isArabic ? "ar" : "en"} />

      {/* Category coverage rail and standalone join CTA removed: both were
          duplicates of the merged registry finale (categories + CTA). */}

      <HomeHelpLine />

      {/* 6. Merged finale — catalogue evidence + registry suppliers + supply
             categories reconciled into one section, last before the footer. */}
      <div data-section="registry-finale" className={styles.registryFinale}>
        <ScrollHeading className={styles.evidenceTitle}>
          {isArabic ? "معدود من الكتالوج والسجل الخاصين بنا." : "Counted from our own catalogue and registry."}
        </ScrollHeading>
        <HomeEvidenceCounts />
        <HomeSupplierStrip listedSuppliers={supplierMarks.map((mark) => ({ name: mark.name, image: mark.logo }))} />
        <HomeCategoryOrbit areas={operatingAreas} />
      </div>

    </div>
  );
}


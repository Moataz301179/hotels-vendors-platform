"use client";

import { HomeProductTour } from "@/components/marketing/home-product-tour";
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
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import type { TranslationKey } from "@/lib/i18n/translations";

import {
  EditorialReveal,
  StaggerIndex,
  StaggerIndexItem,
} from "./motion-primitives";
import styles from "./homepage-editorial.module.css";
import { HomeCategoryStrip } from "./home-scroll-story";
import { HomeSuppliers } from "./home-suppliers";
import {
  HomeAudience,
  HomeHeroPortfolio,
  type ListedSupplierPhoto,
} from "./home-hero-portfolio";
import { HomeIntegration } from "./home-integration";
import { HomeWorkspace } from "./home-workspace";
import { HomeSolverMotion } from "./home-solver-motion";
import { HomeAdvantagePanels } from "./home-advantage-panels";
import { SolverCycleVideo } from "./solver-cycle-video";
import { HomeDecisionView } from "./home-decision-view";
import { HomeHovinSection } from "./home-hovin";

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

const procurementStages = [
  {
    id: "sealed-demand",
    label: "01 Sealed Demand",
    title: "Demand is fixed before supplier identity moves.",
    summary: "Quantity, delivery context and approval scope lock into one protected requirement.",
    status: "SEALED DEMAND",
    stepLabel: "Requirement locked",
    rows: [
      ["250 kg Long-Grain Rice", "Quantity, grade and delivery window sealed"],
      ["400 Egyptian Cotton Bath Towels", "Specification and receiving site attached"],
      ["Commercial Espresso System", "Installation scope and acceptance terms fixed"],
    ],
    meta: "3 line items · 1 authorized buyer · vendor identity withheld",
    controls: [
      ["Supplier identity", "Masked"],
      ["Buyer authorization", "Pending"],
      ["Sealed brief", "Requirement locked"],
    ],
    eta: "ETA STATUS · AWAITING ISSUED INVOICE",
  },
  {
    id: "qualified-quotes",
    label: "02 Qualified Quotes",
    title: "Qualified suppliers answer the same sealed brief.",
    summary: "Eligible vendors respond against one requirement without seeing competing terms.",
    status: "3 QUALIFIED RESPONSES",
    stepLabel: "Commercial terms sealed",
    rows: [
      ["250 kg Long-Grain Rice", "Vendor A · terms sealed"],
      ["400 Egyptian Cotton Bath Towels", "Vendor B · terms sealed"],
      ["Commercial Espresso System", "Vendor C · terms sealed"],
    ],
    meta: "3 eligible vendors · 3 sealed response sets · 0 cross-vendor disclosure",
    controls: [
      ["Supplier identity", "3 masked response sets"],
      ["Competing terms", "Not disclosed"],
      ["Buyer review", "Qualified"],
    ],
    eta: "ETA STATUS · INVOICE NOT YET ISSUED",
  },
  {
    id: "hovin-receipt",
    label: "03 HOVIN Dock Receipt",
    title: "Receiving evidence closes the delivery loop.",
    summary:
      "The property records quantity, condition and dock evidence against the approved order.",
    status: "RECEIPT EVIDENCE ATTACHED",
    stepLabel: "Dock receipt recorded",
    rows: [
      ["250 kg Long-Grain Rice", "Received · 250 kg · sealed"],
      ["400 Egyptian Cotton Bath Towels", "Received · 400 units · sealed"],
      ["Commercial Espresso System", "Received · serials attached"],
    ],
    meta: "HOVIN receipt · 3/3 lines checked · condition evidence attached",
    controls: [
      ["HOVIN dock receipt", "3 / 3 verified"],
      ["Condition evidence", "Attached"],
      ["Buyer authorization", "Confirmed"],
    ],
    eta: "ETA STATUS · VERIFICATION READY",
  },
  {
    id: "settlement-eta",
    label: "04 48h Settlement & ETA",
    title: "ETA evidence and settlement routing resolve together.",
    summary:
      "The sealed trail hands a verified invoice to the settlement path selected for the buyer.",
    status: "ETA VERIFIED · SETTLEMENT ROUTED",
    stepLabel: "Proof complete",
    rows: [
      ["250 kg Long-Grain Rice", "ETA UUID attached · settlement eligible"],
      ["400 Egyptian Cotton Bath Towels", "ETA UUID attached · settlement eligible"],
      ["Commercial Espresso System", "ETA UUID attached · settlement eligible"],
    ],
    meta: "ETA evidence complete · 48h route requested · external approval and terms apply",
    controls: [
      ["ETA status", "Verified"],
      ["Settlement route", "48h requested"],
      ["Record", "UUID sealed"],
    ],
    eta: "ETA VERIFIED · UUID SEALED TO RECORD",
  },
] as const;

const procurementStagesArabic: Record<string, {
  label: string;
  title: string;
  summary: string;
  status: string;
  stepLabel: string;
  rows: readonly (readonly [string, string])[];
  meta: string;
  controls: readonly (readonly [string, string])[];
  eta: string;
}> = {
  "sealed-demand": {
    label: "01 طلب محكم",
    title: "يثبت الطلب قبل الكشف عن هوية المورد.",
    summary: "تُقفل الكمية وسياق التسليم ونطاق الموافقة في متطلب محمي واحد.",
    status: "طلب محكم",
    stepLabel: "تم إغلاق المتطلب",
    rows: [["250 كجم أرز طويل الحبة", "الكمية والدرجة ونافذة التسليم محكمة"], ["400 منشفة حمام قطن مصري", "المواصفة وموقع الاستلام مرتبطان"], ["نظام إسبريسو تجاري", "نطاق التركيب وشروط القبول مثبتة"]],
    meta: "3 بنود · مشترٍ واحد مصرح · هوية المورد محجوبة",
    controls: [["هوية المورد", "محجوبة"], ["صلاحية المشتري", "قيد الانتظار"], ["الموجز المحكم", "الطلب مغلق"]],
    eta: "حالة ETA · في انتظار إصدار الفاتورة",
  },
  "qualified-quotes": {
    label: "02 عروض أسعار مؤهلة",
    title: "الموردون المؤهلون يستجيبون للموجز المحكم نفسه.",
    summary: "يقدم الموردون المؤهلون عروضهم على متطلب واحد دون الاطلاع على العروض المنافسة.",
    status: "3 استجابات مؤهلة",
    stepLabel: "تم إغلاق الشروط التجارية",
    rows: [["250 كجم أرز طويل الحبة", "المورد أ · الشروط محكمة"], ["400 منشفة حمام قطن مصري", "المورد ب · الشروط محكمة"], ["نظام إسبريسو تجاري", "المورد ج · الشروط محكمة"]],
    meta: "3 موردين مؤهلين · 3 مجموعات استجابة محكمة · صفر إفصاح بين الموردين",
    controls: [["هوية المورد", "3 استجابات محجوبة"], ["الشروط المنافسة", "غير مفصح عنها"], ["مراجعة المشتري", "مؤهلة"]],
    eta: "حالة ETA · لم تصدر الفاتورة بعد",
  },
  "hovin-receipt": {
    label: "03 استلام HOVIN بالموقع",
    title: "دليل الاستلام يغلق دورة التسليم.",
    summary: "يسجل العقار الكمية والحالة ودليل الرصيف مقابل الطلب المعتمد.",
    status: "تم إرفاق دليل الاستلام",
    stepLabel: "تم تسجيل استلام الرصيف",
    rows: [["250 كجم أرز طويل الحبة", "تم الاستلام · 250 كجم · محكم"], ["400 منشفة حمام قطن مصري", "تم الاستلام · 400 وحدة · محكم"], ["نظام إسبريسو تجاري", "تم الاستلام · الأرقام التسلسلية مرفقة"]],
    meta: "استلام HOVIN · تم فحص 3/3 بنود · دليل الحالة مرفق",
    controls: [["استلام رصيف HOVIN", "3 / 3 موثق"], ["دليل الحالة", "مرفق"], ["صلاحية المشتري", "مؤكدة"]],
    eta: "حالة ETA · جاهز للتحقق",
  },
  "settlement-eta": {
    label: "04 تسوية 48 ساعة والفاتورة الإلكترونية",
    title: "دليل ETA ومسار التسوية يتحققان معاً.",
    summary: "يسلم المسار المحكم فاتورة موثقة إلى مسار التسوية الذي اختاره المشتري.",
    status: "ETA موثقة · تم توجيه التسوية",
    stepLabel: "اكتمل الإثبات",
    rows: [["250 كجم أرز طويل الحبة", "UUID من ETA مرفق · مؤهل للتسوية"], ["400 منشفة حمام قطن مصري", "UUID من ETA مرفق · مؤهل للتسوية"], ["نظام إسبريسو تجاري", "UUID من ETA مرفق · مؤهل للتسوية"]],
    meta: "دليل ETA مكتمل · طلب مسار 48 ساعة · تسري الموافقة والشروط الخارجية",
    controls: [["حالة ETA", "موثقة"], ["مسار التسوية", "48 ساعة مطلوبة"], ["السجل", "UUID محكم"]],
    eta: "ETA موثقة · UUID محكم بالسجل",
  },
};

const operatingAreaCopy: Record<string, { title: TranslationKey; shortTitle: TranslationKey }> = {
  "01": { title: "areas.restaurants", shortTitle: "areas.restaurantsShort" },
  "02": { title: "areas.housekeeping", shortTitle: "areas.housekeepingShort" },
  "03": { title: "areas.guestRooms", shortTitle: "areas.guestRoomsShort" },
  "04": { title: "areas.engineering", shortTitle: "areas.engineeringShort" },
  "05": { title: "areas.furniture", shortTitle: "areas.furnitureShort" },
  "06": { title: "areas.services", shortTitle: "areas.servicesShort" },
  "07": { title: "areas.safety", shortTitle: "areas.safetyShort" },
  "08": { title: "areas.technology", shortTitle: "areas.technologyShort" },
  "09": { title: "areas.uniforms", shortTitle: "areas.uniformsShort" },
};

const atelierRoles = [
  {
    id: "hotels",
    labelEn: "Hotels",
    labelAr: "الفنادق",
    headingEn: "From what you need to what arrives.",
    headingAr: "من ما تحتاجه إلى ما يصل.",
    bodyEn:
      "Define the requirement, review sourcing options and keep the purchase record through receiving and reconciliation.",
    bodyAr:
      "تحديد المتطلب، مراجعة خيارات التوريد، والاحتفاظ بسجل الشراء حتى الاستلام والتسوية.",
  },
  {
    id: "suppliers",
    labelEn: "Suppliers",
    labelAr: "الموردون",
    headingEn: "Respond against one record.",
    headingAr: "الاستجابة مقابل سجل واحد.",
    bodyEn:
      "Respond to requirements and provide product, quote and fulfilment information against the same purchase record.",
    bodyAr:
      "الاستجابة للمتطلبات وتقديم معلومات المنتج والعرض والتنفيذ مقابل سجل الشراء نفسه.",
  },
  {
    id: "funders",
    labelEn: "Funders",
    labelAr: "الممولون",
    headingEn: "A separate funding conversation.",
    headingAr: "حوار تمويل منفصل.",
    bodyEn:
      "Review a funding request when funding is needed, linked to the same purchase record. Funding is conditional and does not imply approval or guaranteed settlement.",
    bodyAr:
      "مراجعة طلب تمويل عند الحاجة إليه، مرتبطًا بسجل الشراء نفسه. التمويل مشروط ولا يعني الموافقة أو تسوية مضمونة.",
  },
] as const;

const atelierSteps = [
  {
    id: "request",
    number: "01",
    labelEn: "Request",
    labelAr: "طلب",
    headingEn: "Request",
    headingAr: "طلب",
    bodyEn: "Describe the hotel's requirement and quantities.",
    bodyAr: "وصف متطلب الفندق والكميات.",
  },
  {
    id: "approve",
    number: "02",
    labelEn: "Approve",
    labelAr: "موافقة",
    headingEn: "Approve",
    headingAr: "موافقة",
    bodyEn: "The accountable authorized reviewer reviews the proposed purchase.",
    bodyAr: "يراجع المراجع المخول المسؤول طلب الشراء المقترح.",
  },
  {
    id: "order",
    number: "03",
    labelEn: "Order",
    labelAr: "طلبية",
    headingEn: "Order",
    headingAr: "طلبية",
    bodyEn: "Record the authorized purchase against the same purchase record.",
    bodyAr: "تسجيل الشراء المخول مقابل سجل الشراء نفسه.",
  },
  {
    id: "receive",
    number: "04",
    labelEn: "Receive",
    labelAr: "استلام",
    headingEn: "Receive",
    headingAr: "استلام",
    bodyEn: "Record quantities received and any differences against that record.",
    bodyAr: "تسجيل الكميات المستلمة وأي فروق مقابل السجل نفسه.",
  },
  {
    id: "reconcile",
    number: "05",
    labelEn: "Reconcile",
    labelAr: "تسوية",
    headingEn: "Reconcile",
    headingAr: "تسوية",
    bodyEn: "Compare purchase, receiving and invoice records and identify differences.",
    bodyAr: "مقارنة سجلات الشراء والاستلام والفاتورة وتحديد الفروق.",
  },
] as const;

function moveAtelierTabFocus(
  event: KeyboardEvent<HTMLButtonElement>,
  index: number,
  count: number,
  refs: { current: Array<HTMLButtonElement | null> },
  select: (next: number) => void,
) {
  let next = index;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % count;
  else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + count) % count;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = count - 1;
  else return;

  event.preventDefault();
  select(next);
  refs.current[next]?.focus();
}

function cleanTitle(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function HomepageEditorial({
  operatingAreas,
  featuredProducts,
  supplierMarks,
  listedSuppliers,
  catalogueTotals,
}: HomepageEditorialProps) {
  const { isArabic, t } = useLanguage();
  const [activeRole, setActiveRole] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const roleTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const stepTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rolePanelId = useId();
  const stepPanelId = useId();

  return (
    <div className={styles.page} data-homepage>
      <HomeHeroPortfolio />

      {/* Part 2 of Mozi order: the approved solver section, video plus its media. */}
      <section className={styles.solverSection}>
        <SolverCycleVideo locale={isArabic ? "ar" : "en"} />
      </section>

      <HomeIntegration locale={isArabic ? "ar" : "en"} />
      <HomeWorkspace locale={isArabic ? "ar" : "en"} />
      {/* the old solver-motion block is off the page: part 2 is the approved solver section above */}
      <HomeAdvantagePanels locale={isArabic ? "ar" : "en"} />

      <HomeDecisionView />

      {/* Part 4 of Mozi order: suppliers band, from the reviewed supplier allowlist. */}
      <HomeSuppliers listedSuppliers={listedSuppliers} />

      <HomeAudience />

      <HomeProductTour />

      <HomeCategoryStrip areas={operatingAreas} />

      <SupplierNetwork marks={supplierMarks} />

      <HomeHovinSection />


    </div>
  );
}

function SupplierNetwork({ marks }: { marks: SupplierMark[] }) {
  const { isArabic, t } = useLanguage();
  return <section className={styles.supplierSection} aria-labelledby="supplier-network-title">
    <div className={styles.headBand}>
    <div className={styles.sectionShell}>
      <EditorialReveal className={styles.sectionHeading}>
        <div><p className={styles.kicker}>{t("home.supplierNetworkKicker")}</p><h2 id="supplier-network-title">{isArabic ? "انضم إلى أكبر شبكة موردين لقطاع الضيافة في مصر" : "Join the biggest supplier network for the hospitality sector in Egypt"}</h2><p className={styles.supplierBasis}>{isArabic ? t("home.supplierNetworkBasis") : "Browse suppliers listed on the HotelsVendors registry as of 21 Nov 2026. A directory listing reflects catalog or registry presence only—not a confirmed partnership, endorsement, or completed onboarding."}</p></div>
        <Link href="/suppliers/registry" className={styles.textLink}>{isArabic ? t("home.browseRegistry") : "Browse registry"} <ArrowRight size={15} aria-hidden="true" /></Link>
      </EditorialReveal>
    </div>
    </div>
    <div className={`${styles.sectionShell} ${styles.supplierBody}`}>
      <p className={styles.supplierBasis}>Status: Directory listed</p>
      {marks.length ? <><SupplierMarquee marks={marks} /><p className={styles.supplierBasis}>{isArabic ? t("home.supplierMarksNote") : "Supplier names and product photos belong to their respective owners."}</p></> : null}
    </div>
  </section>;
}

function OperatingAreas({ areas }: { areas: OperatingArea[] }) {
  const { t } = useLanguage();
  return (
    <section className={styles.areasSection} aria-labelledby="operating-areas-title">
      <div className={styles.sectionShell}>
        <EditorialReveal className={styles.sectionHeading}>
          <div>
            <p className={styles.kicker}>{t("areas.kicker")}</p>
            <h2 id="operating-areas-title">{t("areas.title")}</h2>
          </div>
          <p>{t("areas.description")}</p>
        </EditorialReveal>

        <StaggerIndex className={styles.areaList}>
          {areas.map((area) => {
            const localized = operatingAreaCopy[area.code];
            const title = localized ? t(localized.title) : area.title;
            const shortTitle = localized ? t(localized.shortTitle) : area.shortTitle;
            return (
              <StaggerIndexItem className={styles.areaItem} key={area.code}>
                <Link
                  href={`/marketplace?category=${encodeURIComponent(area.group)}`}
                  className={styles.areaRow}
                  aria-label={`${t("areas.open")}: ${title} · ${area.supplierCount} ${area.supplierCount === 1 ? t("areas.supplier") : t("areas.suppliers")}`}
                >
                  <span className={styles.areaThumb}>
                    <Image
                      src={area.image}
                      alt=""
                      fill
                      sizes="(max-width: 720px) 50vw, (max-width: 1100px) 33vw, 33vw"
                      className={styles.areaThumbImage}
                    />
                  </span>
                  <span className={styles.areaCardContent}>
                    <span className={styles.areaTitle}>
                      <span className={styles.areaCode}>{area.code}</span>
                      <strong>{title}</strong>
                      <small>{shortTitle}</small>
                    </span>
                    <span className={styles.areaCount}>{area.supplierCount > 0 ? (<><strong>{area.supplierCount}</strong><small>{area.supplierCount === 1 ? t("areas.supplier") : t("areas.suppliers")}</small></>) : (<small>{t("areas.none")}</small>)}</span>
                  </span>
                </Link>
              </StaggerIndexItem>
            );
          })}
        </StaggerIndex>
      </div>
    </section>
  );
}

function FeaturedProducts({
  products,
  catalogueTotals,
}: {
  products: FeaturedProduct[];
  catalogueTotals: CatalogueTotals;
}) {
  const { t } = useLanguage();

  return (
    <section className={styles.productsSection} aria-labelledby="featured-products-title">
      <div className={styles.sectionShell}>
        <EditorialReveal className={styles.sectionHeading}>
          <div>
            <p className={styles.kicker}>{t("products.previewKicker")}</p>
            <h2 id="featured-products-title">{t("products.previewTitle")}</h2>
            <Link href="/catalog" className={`${styles.textLink} ${styles.sectionHeadingLink}`}>
              {t("products.browseCatalogue")} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <p>{t("products.previewDescription")}</p>
        </EditorialReveal>

        <div className={styles.productGrid}>
          {products.map((product) => {
            const unitLabel = [product.unitOfMeasure, product.packSize].filter(Boolean).join(" · ");
            return (
              <article
                key={product.id}
                className={styles.productCard}
              >
                <div className={styles.productFrame}>
                  <img
                    src={product.productImage}
                    alt={cleanTitle(product.productTitle)}
                    loading="lazy"
                    decoding="async"
                    onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
                  />
                </div>
                <div className={`${styles.productCaption} hv-observation-body`}>
                  <strong title={cleanTitle(product.productTitle)}>{cleanTitle(product.productTitle)}</strong>
                  <span>
                    {product.supplierName} · {product.categoryLabel}
                  </span>
                  {unitLabel ? (
                    <span className={styles.productUnit}>
                      <b>{t("products.unitPack")}</b> {unitLabel}
                    </span>
                  ) : null}
                  <div className={styles.productActions}>
                    <Link
                      href={`/marketplace?productId=${encodeURIComponent(product.id)}`}
                      className={styles.productPrimaryAction}
                    >
                      {t("products.viewInMarketplace")} <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SupplierMarquee({ marks }: { marks: SupplierMark[] }) {
  const { t } = useLanguage();

  return (
    <div className={styles.marqueeViewport}>
      <div className={styles.marqueeTrack}>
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
    </div>
  );
}


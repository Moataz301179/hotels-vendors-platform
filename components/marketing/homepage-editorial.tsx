"use client";

import { ArrowRight } from "@/components/ui/editorial-marks";
import Image from "next/image";
import Link from "next/link";
import { SPEC_COPY } from "@/lib/directory/spec-copy";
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
  supplierCount,
  operatingAreas,
  featuredProducts,
  supplierMarks,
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
      <section className={styles.hero} aria-labelledby="home-hero-title">
        <div className={styles.atelierOpening}>
          <div className={styles.atelierTitle}>
            <p className={styles.atelierEyebrow}>
              {isArabic ? "المشتريات الفندقية، بعناية." : "HOTEL PURCHASING, CONSIDERED."}
            </p>
            <h1 id="home-hero-title">
              {isArabic ? (
                <>ضيافة جيدة.<br /><em>توريد مدروس.</em></>
              ) : (
                <>Good hospitality.<br /><em>Considered purchasing.</em></>
              )}
            </h1>
            <p className={styles.atelierLead}>
              {isArabic
                ? "طلب شراء واحد يجمع توريد الفندق والإمداد والتمويل في حوار واحد."
                : "One purchase order brings hotel purchasing, supply and funding into the same conversation."}
            </p>
          </div>

          <div className={styles.atelierGallery}>
            <figure className={`${styles.atelierFigure} ${styles.atelierProperty}`}>
              <div className={styles.atelierPhotoFrame}>
                <Image
                  src="/atelier-lobby.jpg"
                  alt="Lounge seating and chandeliers inside a hotel"
                  width={1920}
                  height={1080}
                  priority
                  sizes="100vw"
                  className={styles.atelierPhoto}
                />
              </div>
            </figure>

            <div className={styles.atelierNote}>
              {isArabic ? (
                <>
                  <p>أمر شراء واحد يربط الفندق والمورد والممول.</p>
                </>
              ) : (
                <>
                  <p>One purchase order connects the hotel, the supplier and the funder.</p>
                </>
              )}
            </div>

          </div>


          <div className={styles.atelierEngagement}>
            <p className={styles.atelierScopeNote}>{isArabic ? "عرض توضيحي للعملية" : "Illustrative process"}</p>


            <div className={styles.atelierRoles}>
              <p className={styles.atelierSectionLabel}>
                {isArabic ? "من يستخدمه" : "Who uses it"}
              </p>
              <div
                className={styles.atelierRoleTabs}
                role="tablist"
                aria-label={isArabic ? "استكشف أدوار المشاركين" : "Explore participant roles"}
              >
                {atelierRoles.map((role, index) => (
                  <button
                    key={role.id}
                    ref={(node) => {
                      roleTabRefs.current[index] = node;
                    }}
                    id={`${rolePanelId}-tab-${role.id}`}
                    type="button"
                    role="tab"
                    aria-selected={index === activeRole}
                    aria-controls={`${rolePanelId}-panel`}
                    tabIndex={index === activeRole ? 0 : -1}
                    className={styles.atelierRoleTab}
                    onClick={() => setActiveRole(index)}
                    onKeyDown={(event) =>
                      moveAtelierTabFocus(event, index, atelierRoles.length, roleTabRefs, setActiveRole)
                    }
                  >
                    {isArabic ? role.labelAr : role.labelEn}
                  </button>
                ))}
              </div>
              <div
                className={styles.atelierRoleCopy}
                id={`${rolePanelId}-panel`}
                role="tabpanel"
                aria-labelledby={`${rolePanelId}-tab-${atelierRoles[activeRole].id}`}
                tabIndex={0}
                aria-live="polite"
              >
                <h3>{isArabic ? atelierRoles[activeRole].headingAr : atelierRoles[activeRole].headingEn}</h3>
                <p>{isArabic ? atelierRoles[activeRole].bodyAr : atelierRoles[activeRole].bodyEn}</p>
              </div>
              <p className={styles.atelierDelivery}>
                {isArabic
                  ? "يتبع التسليم احتياجات الطلب. قد يقوم المورد بالتسليم مباشرة؛ ويشارك ناقل منفصل عند الحاجة إلى الشحن."
                  : "Delivery follows the order's needs. The supplier may deliver directly; a separate carrier participates when shipping is needed."}
              </p>
            </div>

            <div className={styles.atelierFlow}>
              <p className={styles.atelierSectionLabel}>
                {isArabic ? "تتبع عملية شراء واحدة" : "FOLLOW ONE PURCHASE"}
              </p>
              <div
                className={styles.atelierFlowButtons}
                role="tablist"
                aria-label={isArabic ? "مراحل الشراء" : "Purchase stages"}
              >
                {atelierSteps.map((step, index) => (
                  <button
                    key={step.id}
                    ref={(node) => {
                      stepTabRefs.current[index] = node;
                    }}
                    id={`${stepPanelId}-tab-${step.id}`}
                    type="button"
                    role="tab"
                    aria-selected={index === activeStep}
                    aria-controls={`${stepPanelId}-panel`}
                    tabIndex={index === activeStep ? 0 : -1}
                    className={styles.atelierFlowButton}
                    onClick={() => setActiveStep(index)}
                    onKeyDown={(event) =>
                      moveAtelierTabFocus(event, index, atelierSteps.length, stepTabRefs, setActiveStep)
                    }
                  >
                    <span>{step.number}</span>{isArabic ? step.labelAr : step.labelEn}
                  </button>
                ))}
              </div>
              <div
                className={styles.atelierFlowDetail}
                id={`${stepPanelId}-panel`}
                role="tabpanel"
                aria-labelledby={`${stepPanelId}-tab-${atelierSteps[activeStep].id}`}
                tabIndex={0}
                aria-live="polite"
              >
                <span>{atelierSteps[activeStep].number}</span>
                <h3>{isArabic ? atelierSteps[activeStep].headingAr : atelierSteps[activeStep].headingEn}</h3>
                <p>{isArabic ? atelierSteps[activeStep].bodyAr : atelierSteps[activeStep].bodyEn}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.planningSection} aria-labelledby="purchase-planning-title">
        <div className={styles.sectionShell}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.kicker}>{t("plan.kicker")}</p>
              <h2 id="purchase-planning-title">{t("plan.title")}</h2>
            </div>
            <p>
              {t("plan.intro")}
            </p>
          </div>
          <ul className={styles.planningList}>
            <li>{t("plan.b1")}</li>
            <li>{t("plan.b2")}</li>
            <li>{t("plan.b3")}</li>
          </ul>
          <p className={styles.planningNote}>
            {t("plan.note")}
          </p>
        </div>
      </section>

      <section className={styles.planningSection} aria-labelledby="fee-funding-title">
        <div className={styles.sectionShell}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.kicker}>{t("fee.kicker")}</p>
              <h2 id="fee-funding-title">{t("fee.title")}</h2>
            </div>
            <p>
              {t("fee.intro")}
            </p>
          </div>
          <p className={styles.planningNote}>
            {t("fee.note")}
          </p>
        </div>
      </section>

      <SupplierNetwork marks={supplierMarks} supplierCount={supplierCount} />

      <OperatingAreas areas={operatingAreas} />

      <FeaturedProducts products={featuredProducts} catalogueTotals={catalogueTotals} />

    </div>
  );
}

function SupplierNetwork({ marks, supplierCount }: { marks: SupplierMark[]; supplierCount: number }) {
  const { t } = useLanguage();
  return <section className={styles.supplierSection} aria-labelledby="supplier-network-title">
    <div className={styles.sectionShell}>
      <EditorialReveal className={styles.sectionHeading}>
        <div><p className={styles.kicker}>{t("home.supplierNetworkKicker")}</p><h2 id="supplier-network-title">{`${supplierCount} ${t("home.supplierNetworkTitle")}`}</h2><p className={styles.supplierBasis}>{t("home.supplierNetworkBasis")}</p></div>
        <Link href="/suppliers/registry" className={styles.textLink}>{t("home.browseRegistry")} <ArrowRight size={15} aria-hidden="true" /></Link>
      </EditorialReveal>
      {marks.length ? <><SupplierMarquee marks={marks} /><p className={styles.supplierBasis}>{t("home.supplierMarksNote")}</p></> : null}
    </div>
  </section>;
}

function ProcurementTrail() {
  const { isArabic, t } = useLanguage();
  const [activeStage, setActiveStage] = useState(0);
  const [scrollDirection, setScrollDirection] = useState<"up" | "down">("down");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabsRef = useRef<HTMLDivElement>(null);
  const tabPanelId = useId();
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const tabsInView = useInView(tabsRef, { amount: 0.15 });
  const stage = procurementStages[activeStage];
  const localizedStage = isArabic ? procurementStagesArabic[stage.id] : null;
  const lastScrollY = useRef(0);

  useMotionValueEvent(scrollY, "change", (current) => {
    const delta = current - lastScrollY.current;
    if (Math.abs(delta) > 4) {
      setScrollDirection(delta > 0 ? "down" : "up");
      lastScrollY.current = current;
    }
  });

  function selectStage(index: number) {
    setActiveStage(index);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % procurementStages.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + procurementStages.length) % procurementStages.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = procurementStages.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    selectStage(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <section className={styles.trailSection} aria-labelledby="trail-title">
      <div className={styles.sectionShell}>
        <div className={styles.trailLayout}>
          <div className={styles.trailSticky}>
            <EditorialReveal>
              <p className={styles.kicker}>{t("trail.kicker")}</p>
              <h2 id="trail-title">{t("trail.title")}</h2>
            </EditorialReveal>

            <motion.div
              ref={tabsRef}
              className={styles.stageSelector}
              role="tablist"
              aria-label={t("trail.tabsLabel")}
              aria-orientation="vertical"
              initial={false}
              animate={{
                opacity: tabsInView || reduceMotion ? 1 : 0.55,
                y: reduceMotion || tabsInView ? 0 : scrollDirection === "down" ? 10 : -10,
              }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              {procurementStages.map((item, index) => {
                const selected = index === activeStage;
                return (
                  <motion.button
                    key={item.id}
                    ref={(node) => {
                      tabRefs.current[index] = node;
                    }}
                    layout
                    type="button"
                    role="tab"
                    id={`${tabPanelId}-tab-${item.id}`}
                    aria-selected={selected}
                    aria-controls={`${tabPanelId}-panel`}
                    tabIndex={selected ? 0 : -1}
                    className={`${styles.stageButton} ${selected ? styles.stageButtonActive : ""}`}
                    onClick={() => selectStage(index)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {selected ? (
                      <motion.span
                        layoutId="active-stage-marker"
                        className={styles.stageButtonMarker}
                        aria-hidden="true"
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      />
                    ) : null}
                    <span>{isArabic ? procurementStagesArabic[item.id].label : item.label}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </motion.button>
                );
              })}
            </motion.div>
          </div>

          <div
            className={styles.ledgerPanel}
            role="tabpanel"
            id={`${tabPanelId}-panel`}
            aria-labelledby={`${tabPanelId}-tab-${stage.id}`}
            tabIndex={0}
            aria-live="polite"
          >
            <div className={styles.ledgerTopline}>
              <span>{t("trail.live")}</span>
              <strong>HOVIN / PO-EG-0421</strong>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={stage.id}
                className={styles.ledgerBody}
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: reduceMotion ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className={styles.ledgerHead}>
                  <div>
                    <span>{localizedStage?.stepLabel ?? stage.stepLabel}</span>
                    <h3>{localizedStage?.title ?? stage.title}</h3>
                    <p>{localizedStage?.summary ?? stage.summary}</p>
                  </div>
                  <div className={styles.ledgerStatus}>
                    <ShieldCheck strokeWidth={1.5} size={16} aria-hidden="true" />
                    {localizedStage?.status ?? stage.status}
                  </div>
                </div>

                <div className={styles.trailControls}>
                  {(localizedStage?.controls ?? stage.controls).map(([label, value]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>

                <div className={styles.poLines}>
                  <div className={styles.poLinesHead}>
                    <span>{t("trail.hotelPoLine")}</span>
                    <span>{t("trail.trailStatus")}</span>
                  </div>
                  {(localizedStage?.rows ?? stage.rows).map(([item, status], index) => (
                    <div className={styles.poLine} key={item}>
                      <span className={styles.lineIndex}>{String(index + 1).padStart(2, "0")}</span>
                      <strong>{item}</strong>
                      <span>{status}</span>
                      {stage.id === "hovin-receipt" || stage.id === "settlement-eta" ? (
                        <Check strokeWidth={1.5} size={15} aria-hidden="true" />
                      ) : (
                        <LockKeyhole strokeWidth={1.5} size={14} aria-hidden="true" />
                      )}
                    </div>
                  ))}
                </div>

                <div className={styles.ledgerFoot}>
                  <p>{localizedStage?.meta ?? stage.meta}</p>
                  <span className={styles.etaBadge}>
                    <FileCheck2 strokeWidth={1.5} size={15} aria-hidden="true" />
                    {localizedStage?.eta ?? stage.eta}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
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
                  <span className={styles.areaThumb} style={area.code === "07" ? { background: "#e9e9e7" } : undefined}>
                    <Image
                      src={area.image}
                      alt=""
                      fill
                      sizes="(max-width: 720px) 50vw, (max-width: 1100px) 33vw, 33vw"
                      className={styles.areaThumbImage}
                      style={area.code === "07" ? { objectFit: "contain" } : undefined}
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
  const { isArabic, t } = useLanguage();
  void products;
  const SPEC_PICKS: Array<[string, string, string]> = [
    ['Laundry detergent for hotel linen', 'Housekeeping', 'التدبير الفندقي'],
    ['White bath towel, 70 × 140 cm', 'Linen', 'الكتان'],
    ['Roasted coffee beans', 'Food and beverage', 'الأغذية والمشروبات'],
    ['Stainless gastronorm food pan', 'Kitchen', 'المطبخ'],
    ['Hotel mattress, king size', 'Furniture', 'الأثاث'],
    ['Portable fire extinguisher', 'Safety', 'السلامة'],
    ['Guest-room smoke detector', 'Safety', 'السلامة'],
    ['Reception shirt', 'Uniforms', 'الأزياء الموحدة'],
  ];
  const cards = SPEC_PICKS.filter(([k]) => SPEC_COPY[k]).map(([k, en, ar]) => ({
    id: k, productTitle: k, titleAr: SPEC_COPY[k].titleAr, descEn: SPEC_COPY[k].descEn, descAr: SPEC_COPY[k].descAr,
    categoryLabel: isArabic ? ar : en, unitOfMeasure: null as string | null, packSize: null as string | null,
  }));
  return (
    <section style={{ background: 'var(--hv-bg-canvas)', color: 'var(--hv-text-primary)', borderBottom: '1px solid var(--hv-border-subtle)', padding: '72px 0' }} aria-labelledby="featured-products-title">
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24, alignItems: 'end', flexWrap: 'wrap', marginBottom: 28 }}>
          <div>
            <p style={{ margin: 0, color: 'var(--hv-text-secondary)', fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' }}>{isArabic ? 'كتالوج الموردين' : 'Supplier catalogue'}</p>
            <h2 id="featured-products-title" style={{ margin: '10px 0 8px', fontSize: 'clamp(28px,3.4vw,42px)', lineHeight: 1.08, letterSpacing: '-.04em', fontFamily: 'var(--font-display, ui-serif, Georgia, serif)' }}>{isArabic ? 'مواصفات جاهزة للطلب' : 'Specifications ready to request'}</h2>
            <p style={{ margin: 0, color: 'var(--hv-text-secondary)', maxWidth: 640, fontSize: 15, lineHeight: 1.7 }}>{isArabic ? 'اختر المواصفة، حدد الكمية، ثم أرسلها كطلب عرض سعر. بلا أسماء موردين أو أسعار على الصفحة العامة.' : 'Pick a specification, set quantity, then send it as an RFQ. No supplier names or prices on the public page.'}</p>
          </div>
          <Link href="/marketplace" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--hv-text-primary)', textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
            {isArabic ? 'تصفح الكتالوج الكامل' : 'Browse full catalogue'} <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 14 }}>
          {cards.map((product) => {
            const unitLabel = [product.unitOfMeasure, product.packSize].filter(Boolean).join(' · ');
            return (
              <Link
                key={product.id}
                href={`/marketplace?q=${encodeURIComponent(cleanTitle(product.productTitle).split(' ').slice(0,3).join(' '))}`}
                style={{ display: 'grid', gridTemplateRows: 'auto 1fr', gap: 0, border: '1px solid var(--hv-border-subtle)', borderRadius: 14, background: 'var(--hv-bg-surface)', overflow: 'hidden', textDecoration: 'none', color: 'inherit', minWidth: 0 }}
              >
                <div aria-hidden="true" style={{ aspectRatio: '4 / 3', background: 'var(--hv-bg-canvas)', borderBottom: '1px solid var(--hv-border-subtle)', display: 'grid', placeItems: 'center', color: 'var(--hv-text-secondary)', fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>{isArabic ? 'الصورة قيد المراجعة' : 'Image pending'}</div>
                <div style={{ padding: 16, display: 'grid', gap: 8 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--hv-text-secondary)' }}>{product.categoryLabel}</span>
                  <strong style={{ fontSize: 15, lineHeight: 1.35, color: 'var(--hv-text-primary)', letterSpacing: '-.01em' }}>{isArabic ? product.titleAr : cleanTitle(product.productTitle)}</strong>
                  <span style={{ fontSize: 12.5, lineHeight: 1.55, color: 'var(--hv-text-secondary)' }}>{isArabic ? product.descAr : product.descEn}</span>
                  {unitLabel ? <span style={{ fontSize: 12, color: 'var(--hv-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>{unitLabel}</span> : null}
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 4, fontSize: 13, fontWeight: 600, color: 'var(--hv-text-primary)' }}>{isArabic ? 'عرض المواصفة' : 'View specification'} <ArrowRight size={14} aria-hidden="true" /></span>
                </div>
              </Link>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 12, marginTop: 20 }}>
          {[
            { v: Object.keys(SPEC_COPY).length, l: isArabic ? 'مواصفة' : 'specifications' },
            { v: 'RFQ', l: isArabic ? 'طلب عرض سعر محكم' : 'sealed quote request' },
          ].map((s) => (
            <div key={String(s.l)} style={{ padding: '14px 16px', border: '1px solid var(--hv-border-subtle)', borderRadius: 12, background: 'var(--hv-bg-surface)' }}>
              <strong style={{ display: 'block', fontSize: 22, color: 'var(--hv-text-primary)', fontVariantNumeric: 'tabular-nums', letterSpacing: '-.03em' }}>{s.v}</strong>
              <span style={{ fontSize: 12, color: 'var(--hv-text-secondary)' }}>{s.l}</span>
            </div>
          ))}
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

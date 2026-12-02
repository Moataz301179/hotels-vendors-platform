"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SlideUp } from "./slide-up";
import { useLanguage } from "@/lib/i18n/language-context";
import { useOnceFadeUp } from "./use-once-fade-up";
import styles from "./home-hero-portfolio.module.css";

export type ListedSupplierPhoto = { name: string; image: string };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (t: number) => 1 - Math.pow(1 - t, 3);
const money = (value: number) => `EGP ${value.toLocaleString("en-US")}`;

type PropertyId = "hurghada" | "sharm" | "cairo";
type LineId = "towels" | "linen" | "shampoo";
type StatusKind = "ready" | "held" | "matched";

type Property = {
  id: PropertyId;
  nameEn: string;
  nameAr: string;
  qty: Record<LineId, number>;
  approverEn: string;
  approverAr: string;
};

const PROPERTIES: readonly Property[] = [
  {
    id: "hurghada",
    nameEn: "Hurghada Resort",
    nameAr: "منتجع الغردقة",
    qty: { towels: 200, linen: 135, shampoo: 2000 },
    approverEn: "Finance Director",
    approverAr: "المدير المالي",
  },
  {
    id: "sharm",
    nameEn: "Sharm Bay Hotel",
    nameAr: "فندق خليج شرم",
    qty: { towels: 120, linen: 80, shampoo: 900 },
    approverEn: "Group CFO",
    approverAr: "المدير المالي للمجموعة",
  },
  {
    id: "cairo",
    nameEn: "Cairo Nile Suites",
    nameAr: "أجنحة النيل بالقاهرة",
    qty: { towels: 90, linen: 60, shampoo: 600 },
    approverEn: "Finance Director",
    approverAr: "المدير المالي",
  },
];

type Line = { id: LineId; en: string; ar: string; unit: number; lead: number; short: number };

const LINES: readonly Line[] = [
  { id: "towels", en: "Bath towels 70×140", ar: "مناشف حمام 70×140", unit: 168, lead: 5, short: 0 },
  { id: "linen", en: "Bed linen 300TC", ar: "طقم ملاية 300TC", unit: 299, lead: 4, short: 2 },
  { id: "shampoo", en: "Shampoo 30ml", ar: "شامبو 30 مل", unit: 12, lead: 2, short: 0 },
];

const RATIONALE: Record<LineId, { en: string; ar: string; tokensEn: string[]; tokensAr: string[] }> = {
  towels: {
    en: "The lowest total inside the 5-day window, with no receiving exception on this line.",
    ar: "أقل إجمالي داخل نافذة 5 أيام، دون أي استثناء استلام في هذا البند.",
    tokensEn: ["Lowest total", "5-day lead", "No exception"],
    tokensAr: ["أقل إجمالي", "تسليم 5 أيام", "لا استثناء"],
  },
  linen: {
    en: "Held: receiving is 2 units short of the order and the invoice. The Solver draft shows the trade-off and holds EGP 598 before settlement.",
    ar: "معلق: الاستلام ناقص وحدتين عن الطلب والفاتورة. توضح مسودة سولفر المقايضة وتحتفظ بـ 598 جنيهًا قبل التسوية.",
    tokensEn: ["2 units short", "EGP 598 held", "Awaiting sign-off"],
    tokensAr: ["ناقص وحدتين", "598 جنيهًا معلقة", "في انتظار الاعتماد"],
  },
  shampoo: {
    en: "Matched across purchase order, receipt and invoice. The ETA fields are shown as a sample match.",
    ar: "مطابق بين أمر الشراء والاستلام والفاتورة. حقول ETA معروضة كمطابقة توضيحية.",
    tokensEn: ["PO = GRN = INV", "No variance", "ETA sample"],
    tokensAr: ["الطلب = الاستلام = الفاتورة", "لا فروق", "عينة ETA"],
  },
};

const STATUS_COPY: Record<StatusKind, { en: string; ar: string }> = {
  ready: { en: "Ready", ar: "جاهز" },
  held: { en: "Held", ar: "معلق" },
  matched: { en: "Matched", ar: "مطابق" },
};

function statusFor(line: Line): StatusKind {
  if (line.short > 0) return "held";
  return line.id === "shampoo" ? "matched" : "ready";
}

export function HomeHeroPortfolio({ belowStage }: { belowStage?: ReactNode } = {}) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);
  const wrap = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const execLayer = useRef<HTMLDivElement>(null);
  const execReveal = useOnceFadeUp<HTMLDivElement>();
  const [propId, setPropId] = useState<PropertyId>("hurghada");
  const [lineId, setLineId] = useState<LineId>("linen");

  const property = PROPERTIES.find((p) => p.id === propId) ?? PROPERTIES[0];
  const rows = LINES.map((line) => {
    const qty = property.qty[line.id];
    return {
      ...line,
      qty,
      grn: qty - line.short,
      held: line.short * line.unit,
      total: qty * line.unit,
      status: statusFor(line),
    };
  });
  const planNet = rows.reduce((sum, row) => sum + row.total, 0);
  const heldTotal = rows.reduce((sum, row) => sum + row.held, 0);
  const netAfterHold = planNet - heldTotal;
  const vat = Math.round(netAfterHold * 0.14);
  const total = netAfterHold + vat;
  const demand = rows.reduce((sum, row) => sum + row.qty, 0);
  const selected = rows.find((row) => row.id === lineId) ?? rows[0];
  const rationale = RATIONALE[selected.id];
  const announce = ar
    ? `${property.nameAr}، ${selected.ar}: ${rationale.ar} الإجمالي ${money(total)}.`
    : `${property.nameEn}, ${selected.en}: ${rationale.en} Total ${money(total)}.`;

  const inputs = [
    { en: "Demand", ar: "الطلب", value: `${demand.toLocaleString("en-US")} ${T("units", "وحدة")}` },
    { en: "Low stock", ar: "مخزون منخفض", value: T("4 lines", "4 بنود") },
    { en: "Due this week", ar: "مستحق هذا الأسبوع", value: T("3 deliveries", "3 تسليمات") },
    { en: "Budget", ar: "الميزانية", value: "82%" },
    { en: "Credit", ar: "الائتمان", value: T("OK", "سليم") },
    { en: "Offers", ar: "العروض", value: T("6 per line", "6 لكل بند") },
  ];

  useEffect(() => {
    const wrapEl = wrap.current;
    const coverEl = cover.current;
    const execEl = execLayer.current;
    if (!wrapEl || !coverEl || !execEl) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      execEl.removeAttribute("inert");
      execEl.removeAttribute("aria-hidden");
      return;
    }

    let raf = 0;
    const apply = () => {
      raf = 0;
      if (window.innerWidth <= 720) {
        coverEl.style.transform = "";
        coverEl.style.opacity = "";
        execEl.style.transform = "";
        execEl.style.opacity = "";
        coverEl.removeAttribute("aria-hidden");
        execEl.removeAttribute("inert");
        execEl.removeAttribute("aria-hidden");
        return;
      }

      const rect = wrapEl.getBoundingClientRect();
      const span = Math.max(1, rect.height - window.innerHeight);
      const p = clamp(-rect.top / span);
      const coverF = out(clamp(p / 0.55));
      const execF = out(clamp(p / 0.35));

      coverEl.style.transform = `translate3d(0, ${(-104 * coverF).toFixed(2)}%, 0)`;
      coverEl.style.opacity = String(1 - clamp(p / 0.42));
      coverEl.style.pointerEvents = p > 0.02 ? "none" : "auto";
      execEl.style.transform = `translate3d(0, ${((1 - execF) * 5).toFixed(2)}%, 0)`;
      execEl.style.opacity = String(0.55 + 0.45 * execF);

      if (p > 0.34) {
        coverEl.setAttribute("aria-hidden", "true");
        execEl.removeAttribute("inert");
        execEl.removeAttribute("aria-hidden");
      } else {
        coverEl.removeAttribute("aria-hidden");
        execEl.setAttribute("inert", "");
        execEl.setAttribute("aria-hidden", "true");
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const statusClass = (status: StatusKind) =>
    status === "held" ? styles.badgeHeld : status === "matched" ? styles.badgeMatched : styles.badgeReady;

  return (
    <section className={styles.hero} aria-labelledby="home-hero-title" data-hero-portfolio>
      <SlideUp className={styles.head}>
        <h1 id="home-hero-title">
          {T("The full procurement system built for Egyptian hotels.", "نظام المشتريات الكامل المبني للفنادق المصرية.")}
        </h1>
        <p className={styles.leadLine}>
          {T("Approve your orders in one tap from your mobile app.", "اعتمد طلباتك بلمسة واحدة من تطبيق الموبايل.")}
        </p>
        <p className={styles.tagline}>{T("Integrated with your ERP.", "متكامل مع نظام الـ ERP لديك.")}</p>
        <div className={styles.ctas}>
          <Link href="/solutions/hotels" className={styles.ctaPrimary}>{T("Hotels", "الفنادق")}</Link>
          <Link href="/solutions/suppliers" className={styles.ctaSecondary}>{T("Suppliers", "الموردون")}</Link>
        </div>
      </SlideUp>

      <div className={styles.book} ref={wrap}>
        <div className={styles.stage}>
          <div className={styles.execLayer} ref={execLayer} dir={ar ? "rtl" : "ltr"}>
            <div className={styles.exec} ref={execReveal}>
              <header className={styles.execTop}>
                <div>
                  <p className={styles.execKicker}>{T("SOLVER · DECISION ENGINE", "سولفر · محرك القرار")}</p>
                  <h2 className={styles.execTitle}>{T("A plan the CFO can sign.", "خطة يستطيع المدير المالي اعتمادها.")}</h2>
                </div>
                <span className={styles.execBadge}>{T("Solver draft", "مسودة سولفر")}</span>
              </header>

              <div className={styles.execProps} role="group" aria-label={T("Choose a property", "اختر عقارًا")}>
                {PROPERTIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.execPropBtn}
                    aria-pressed={item.id === propId}
                    onClick={() => setPropId(item.id)}
                  >
                    {ar ? item.nameAr : item.nameEn}
                  </button>
                ))}
              </div>

              <div className={styles.execRibbon}>
                {inputs.map((item) => (
                  <div className={styles.execInput} key={item.en}>
                    <span>{ar ? item.ar : item.en}</span>
                    <b><bdi dir="ltr">{item.value}</bdi></b>
                  </div>
                ))}
              </div>

              <div className={styles.execGrid}>
                <div className={styles.execCol}>
                  <section className={styles.panel} aria-labelledby="exec-plan-title">
                    <div className={styles.panelHead}>
                      <h3 id="exec-plan-title" className={styles.panelTitle}>{T("Plan lines", "بنود الخطة")}</h3>
                      <span className={styles.panelMeta}>{ar ? property.nameAr : property.nameEn}</span>
                    </div>
                    <div className={styles.planHead} aria-hidden="true">
                      <span>{T("Item", "الصنف")}</span>
                      <span className={styles.planNum}>{T("Qty", "الكمية")}</span>
                      <span className={`${styles.planNum} ${styles.planUnit}`}>{T("Unit", "الوحدة")}</span>
                      <span className={`${styles.planNum} ${styles.planLead}`}>{T("Lead", "التسليم")}</span>
                      <span className={styles.planNum}>{T("Line total", "إجمالي البند")}</span>
                      <span>{T("Status", "الحالة")}</span>
                    </div>
                    {rows.map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        className={styles.planRow}
                        aria-pressed={row.id === selected.id}
                        onClick={() => setLineId(row.id)}
                      >
                        <span className={styles.planLine}>{ar ? row.ar : row.en}</span>
                        <span className={styles.planNum}><bdi dir="ltr">{row.qty.toLocaleString("en-US")}</bdi></span>
                        <span className={`${styles.planNum} ${styles.planUnit}`}><bdi dir="ltr">{money(row.unit)}</bdi></span>
                        <span className={`${styles.planNum} ${styles.planLead}`}><bdi dir="ltr">{row.lead}d</bdi></span>
                        <span className={styles.planNum}><bdi dir="ltr">{money(row.total)}</bdi></span>
                        <span className={`${styles.badge} ${statusClass(row.status)}`}>
                          {ar ? STATUS_COPY[row.status].ar : STATUS_COPY[row.status].en}
                        </span>
                      </button>
                    ))}
                    <p className={styles.panelNote}>
                      {T("Plan totals are sample data. VAT is not inferred for live invoices.", "إجماليات الخطة بيانات توضيحية. لا تُحتسب ضريبة القيمة المضافة للفواتير الفعلية تلقائيًا.")}
                    </p>
                  </section>
                </div>

                <div className={styles.execCol}>
                  <section className={styles.panel} aria-labelledby="exec-why-title">
                    <div className={styles.panelHead}>
                      <h3 id="exec-why-title" className={styles.panelTitle}>{T("Why this plan", "لماذا هذه الخطة")}</h3>
                    </div>
                    <p className={styles.whyText}>{ar ? rationale.ar : rationale.en}</p>
                    <div className={styles.tokens}>
                      {(ar ? rationale.tokensAr : rationale.tokensEn).map((token) => (
                        <span key={token} className={styles.token}>{token}</span>
                      ))}
                    </div>
                  </section>

                  <section className={styles.panel} aria-labelledby="exec-variance-title">
                    <div className={styles.panelHead}>
                      <h3 id="exec-variance-title" className={styles.panelTitle}>{T("Variance ledger", "سجل الفروق")}</h3>
                      <span className={styles.panelMeta}>{T("PO · GRN · INV", "طلب · استلام · فاتورة")}</span>
                    </div>
                    <div className={styles.ledgerHead} aria-hidden="true">
                      <span>{T("Item", "الصنف")}</span>
                      <span className={styles.ledgerNum}>PO</span>
                      <span className={styles.ledgerNum}>GRN</span>
                      <span className={styles.ledgerNum}>INV</span>
                      <span className={styles.ledgerNum}>Δ</span>
                      <span className={styles.ledgerNum}>{T("Held", "معلق")}</span>
                    </div>
                    {rows.map((row) => {
                      const delta = row.grn - row.qty;
                      return (
                        <div key={row.id} className={styles.ledgerRow} data-held={row.held > 0 ? "1" : undefined}>
                          <span className={styles.ledgerItem}>{ar ? row.ar : row.en}</span>
                          <span className={styles.ledgerNum}><bdi dir="ltr">{row.qty.toLocaleString("en-US")}</bdi></span>
                          <span className={styles.ledgerNum}><bdi dir="ltr">{row.grn.toLocaleString("en-US")}</bdi></span>
                          <span className={styles.ledgerNum}><bdi dir="ltr">{row.qty.toLocaleString("en-US")}</bdi></span>
                          <span className={styles.ledgerNum} data-tone={delta < 0 ? "variance" : undefined}><bdi dir="ltr">{delta}</bdi></span>
                          <span className={styles.ledgerNum}><bdi dir="ltr">{row.held ? money(row.held) : "0"}</bdi></span>
                        </div>
                      );
                    })}
                  </section>

                  <section className={styles.panel} aria-labelledby="exec-vat-title">
                    <div className={styles.panelHead}>
                      <h3 id="exec-vat-title" className={styles.panelTitle}>{T("VAT and ETA", "الضريبة وETA")}</h3>
                      <span className={styles.panelMeta}>{T("14%", "14%")}</span>
                    </div>
                    <dl className={styles.vatGrid}>
                      <dt>{T("Plan net", "صافي الخطة")}</dt>
                      <dd><bdi dir="ltr">{money(planNet)}</bdi></dd>
                      <dt>{T("Held before settlement", "معلق قبل التسوية")}</dt>
                      <dd><bdi dir="ltr">{money(heldTotal)}</bdi></dd>
                      <dt>{T("VAT 14% · illustrative", "ضريبة 14% · توضيحية")}</dt>
                      <dd><bdi dir="ltr">{money(vat)}</bdi></dd>
                      <dt className={styles.vatTotal}>{T("Total after hold", "الإجمالي بعد التعليق")}</dt>
                      <dd className={styles.vatTotal}><bdi dir="ltr">{money(total)}</bdi></dd>
                    </dl>
                    <p className={styles.etaRow}>
                      <span>{T("ETA fields", "حقول ETA")}</span>
                      <b>{T("Matched · sample", "مطابقة · عينة")}</b>
                    </p>
                  </section>
                </div>
              </div>

              <div className={styles.execApproval}>
                <div className={styles.approver}>
                  <span>{T("Primary approver", "المعتمد الأساسي")}</span>
                  <b>{T("Hotel GM", "المدير العام للفندق")}</b>
                </div>
                <div className={styles.approver}>
                  <span>{T("Co-approver", "المعتمد المشارك")}</span>
                  <b>{ar ? property.approverAr : property.approverEn}</b>
                </div>
                <span className={styles.gate}>{T("Locked until sign-off", "مقفل حتى الاعتماد")}</span>
              </div>

              <p className={styles.srOnly} aria-live="polite">{announce}</p>
            </div>
          </div>

          <div className={styles.cover} ref={cover}>
            <Image src="/atelier-lobby.jpg" alt={T("Lounge seating and chandeliers inside a hotel", "مقاعد وثريات داخل فندق")} fill priority sizes="100vw" className={styles.coverPhoto} />
            <div className={styles.coverScrim} />
            <p className={styles.scrollHint} aria-hidden="true">{T("Scroll to open the plan", "مرر لفتح الخطة")}</p>
          </div>
        </div>
      </div>

      {belowStage}
    </section>
  );
}

export function HomeSupplierStrip({ listedSuppliers }: { listedSuppliers: ListedSupplierPhoto[] }) {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);

  return (
    <div className={styles.strip} aria-label={T("Listed suppliers", "موردون مدرجون")}>
      <p className={styles.stripLabel}>{T("Listed suppliers on the HotelsVendors registry. Photos are the suppliers' own product shots.", "موردون مدرجون في سجل HotelsVendors. الصور من منتجات الموردين.")}</p>
      <div className={styles.viewport}>
        <div className={styles.track}>
          {[...listedSuppliers, ...listedSuppliers].map((sup, i) => (
            <figure key={`${sup.name}-${i}`} className={styles.tile} aria-hidden={i >= listedSuppliers.length ? true : undefined}>
              <Image src={sup.image} alt="" width={72} height={54} sizes="72px" className={styles.tilePhoto} />
              <figcaption>{sup.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomeAudience() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, arText: string) => (ar ? arText : en);
  return (
    <div className={styles.belowFold}>
        <div className={styles.infoGrid} aria-label={T("Who HotelsVendors is for", "لمن صُممت HotelsVendors")}>
          <SlideUp as="article" className={styles.infoPanel}>
            <p>{T("FOR HOTEL TEAMS", "لفرق الفنادق")}</p>
            <h2>{T("One controlled route from need to receipt.", "مسار منضبط واحد من الاحتياج إلى الاستلام.")}</h2>
            <span>{T("Plan across properties, approve before spend and receive against the same order record.", "خطط عبر العقارات، واعتمد قبل الإنفاق، واستلم مقابل سجل الطلب نفسه.")}</span>
            <Link href="/solutions/hotels">{T("Explore hotel workflows", "استكشف مسارات الفنادق")}</Link>
          </SlideUp>
          <SlideUp as="article" className={styles.infoPanel}>
            <p>{T("FOR THE SUPPLY NETWORK", "لشبكة التوريد")}</p>
            <h2>{T("Clear requirements. Traceable fulfilment.", "متطلبات واضحة. تنفيذ قابل للتتبع.")}</h2>
            <span>{T("Suppliers, carriers and funders work from the purchase record without replacing hotel authority.", "يعمل الموردون والناقلون والممولون من سجل الشراء دون استبدال صلاحيات الفندق.")}</span>
            <Link href="/solutions/suppliers">{T("Explore supplier workflows", "استكشف مسارات الموردين")}</Link>
          </SlideUp>
        </div>

        <SlideUp className={styles.etaTrust}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/eta-seal.png" width={26} height={26} alt={T("Built for Egyptian e-invoicing (ETA)", "مبني للفاتورة الإلكترونية المصرية (ETA)")} />
          <span aria-hidden="true">{T("Built for Egyptian e-invoicing (ETA)", "مبني للفاتورة الإلكترونية المصرية (ETA)")}</span>
        </SlideUp>
      </div>
  );
}

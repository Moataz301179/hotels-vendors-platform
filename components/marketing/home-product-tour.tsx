"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-product-tour.module.css";

type Step = {
  id: string;
  number: string;
  labelEn: string;
  labelAr: string;
  headingEn: string;
  headingAr: string;
  bodyEn: string;
  bodyAr: string;
  img: string;
  altEn: string;
  altAr: string;
  /** Mobile: render at this width inside a horizontally scrollable frame so baked text stays readable. */
  mw?: number;
  /** Mobile LTR: initial horizontal scroll offset, so wide app screens open on content, not the sidebar. */
  ms?: number;
};

/** Copy carried over verbatim from the purchase-record steps already in the homepage. */
const STEPS: readonly Step[] = [
  {
    id: "request",
    number: "01",
    labelEn: "Request",
    labelAr: "طلب",
    headingEn: "Request",
    headingAr: "طلب",
    bodyEn: "Describe the hotel's requirement and quantities.",
    bodyAr: "وصف متطلب الفندق والكميات.",
    img: "/home-visuals/platform.hero1.tight.jpg",
    altEn: "One shared purchase record with its order thread",
    altAr: "سجل شراء واحد مشترك مع محادثة الطلب",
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
    img: "/home-visuals/walkthrough.img7.tight.jpg",
    mw: 1980,
    ms: 275,
    altEn: "Approval screen for order PO-2481",
    altAr: "شاشة اعتماد الطلب PO-2481",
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
    img: "/home-visuals/walkthrough.hero1.crop.jpg",
    mw: 1400,
    ms: 190,
    altEn: "Orders across all properties",
    altAr: "الطلبات عبر كل العقارات",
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
    img: "/home-visuals/walkthrough.img8.png",
    mw: 1280,
    altEn: "Goods received note GRN-0412",
    altAr: "إذن استلام البضائع GRN-0412",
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
    img: "/home-visuals/walkthrough.img9.png",
    mw: 1280,
    altEn: "Audit trail for order PO-2481",
    altAr: "سجل التدقيق للطلب PO-2481",
  },
];

export function HomeProductTour() {
  const { isArabic: ar } = useLanguage();
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const visualRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const step = STEPS[active];
  const T = (en: string, arText: string) => (ar ? arText : en);

  // Wide steps open scrolled past the app sidebar in LTR; in RTL the frame naturally starts at the right edge (scrollLeft 0).
  useEffect(() => {
    const el = visualRef.current;
    if (!el || !step.mw) return;
    el.scrollLeft = ar ? 0 : step.ms ?? 0;
  }, [active, ar, step]);

  function onKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % STEPS.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + STEPS.length) % STEPS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = STEPS.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  }

  return (
    <section className={styles.section} aria-labelledby="home-tour-title">
      <div className={styles.shell}>
        <div className={styles.head}>
          <p className={styles.kicker}>{T("THE PURCHASE RECORD, END TO END", "سجل الشراء من أوله إلى آخره")}</p>
          <h2 id="home-tour-title">{T("One record, five steps.", "سجل واحد، خمس خطوات.")}</h2>
        </div>

        <div className={styles.tabs} role="tablist" aria-label={T("Purchase steps", "خطوات الشراء")}>
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              id={`tour-tab-${s.id}`}
              ref={(el) => {
                refs.current[i] = el;
              }}
              aria-selected={i === active}
              aria-controls={panelId}
              tabIndex={i === active ? 0 : -1}
              className={`${styles.tab} ${i === active ? styles.tabOn : ""}`}
              onClick={() => setActive(i)}
              onKeyDown={(event) => onKey(event, i)}
            >
              <span className={styles.tabNum}>{s.number}</span>
              <span>{ar ? s.labelAr : s.labelEn}</span>
            </button>
          ))}
        </div>

        <div className={styles.frame} role="tabpanel" id={panelId} aria-labelledby={`tour-tab-${step.id}`}>
          <div className={styles.bar}>
            <i />
            <i />
            <i />
            <span>app.hotelsvendors.com / purchase-record</span>
          </div>
          <div className={styles.body}>
            <div className={styles.visual}>
              <div ref={visualRef} className={step.mw ? styles.visualWide : undefined}>
                <img
                  src={step.img}
                  alt={ar ? step.altAr : step.altEn}
                  loading="lazy"
                  style={step.mw ? ({ "--mw": `${step.mw}px` } as CSSProperties) : undefined}
                />
              </div>
              {step.mw ? (
                <span className={styles.swipeHint} aria-hidden="true">
                  {T("Swipe to see the full screen →", "→ اسحب لرؤية الشاشة كاملة")}
                </span>
              ) : null}
            </div>
            <div className={styles.side}>
            <div className={styles.copy}>
              <p className={styles.stepNum}>{step.number}</p>
              <h3>{ar ? step.headingAr : step.headingEn}</h3>
              <p>{ar ? step.bodyAr : step.bodyEn}</p>
            </div>
            <ol className={styles.rail}>
              {STEPS.map((s, i) => (
                <li
                  key={s.id}
                  className={i === active ? styles.railOn : i < active ? styles.railDone : ""}
                  aria-current={i === active ? "step" : undefined}
                >
                  <span className={styles.dot} aria-hidden="true" />
                  <span>{ar ? s.labelAr : s.labelEn}</span>
                </li>
              ))}
            </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

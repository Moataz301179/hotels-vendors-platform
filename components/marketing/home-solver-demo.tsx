"use client";

/**
 * Section 3 of the homepage copy spec: the solver.
 *
 * Three states of one recorded run: the requirement, the offers, the plan.
 * The panel carries the numbers. The text column carries only the labels the
 * spec defines. No status chips, no disclaimers.
 *
 * Locale is a prop so the same component renders in a real RTL layout. Pass
 * `locale` from useLanguage() at the call site; nothing here flips at runtime
 * beyond that prop.
 */

import { useState } from "react";

import styles from "./home-solver-demo.module.css";

type Locale = "en" | "ar";

type ResultKey = "won" | "higher" | "notApproved" | "minimum" | "cheaperLost";

type Offer = { supplier: string; unit: number; delivery: number; result: ResultKey };

type Item = {
  id: string;
  name: { en: string; ar: string };
  demand: number;
  opening: number;
  par: number;
  qty: number;
  unit: number;
  total: number;
  winner: string;
  offers?: Offer[];
};

const ITEMS: Item[] = [
  {
    id: "towels",
    name: { en: "Towels", ar: "مناشف" },
    demand: 21,
    opening: 11,
    par: 1,
    qty: 11,
    unit: 221.16,
    total: 2432.76,
    winner: "D",
    offers: [
      { supplier: "D", unit: 221.16, delivery: 0, result: "won" },
      { supplier: "A", unit: 218.4, delivery: 120, result: "cheaperLost" },
      { supplier: "E", unit: 230.1, delivery: 0, result: "notApproved" },
    ],
  },
  { id: "chicken", name: { en: "Chicken", ar: "دجاج" }, demand: 67, opening: 29, par: 5, qty: 43, unit: 208.97, total: 8985.71, winner: "B" },
  { id: "eggs", name: { en: "Eggs", ar: "بيض" }, demand: 33, opening: 13, par: 2, qty: 22, unit: 4.65, total: 102.3, winner: "B" },
  { id: "oil", name: { en: "Sunflower oil", ar: "زيت عباد الشمس" }, demand: 21, opening: 7, par: 1, qty: 15, unit: 76.67, total: 1150.05, winner: "B" },
  { id: "rice", name: { en: "Rice", ar: "أرز" }, demand: 56, opening: 21, par: 4, qty: 39, unit: 29.16, total: 1137.24, winner: "B" },
  { id: "sheets", name: { en: "Bed sheets", ar: "شراشف سرير" }, demand: 33, opening: 17, par: 2, qty: 18, unit: 300.96, total: 5417.28, winner: "B" },
  { id: "soap", name: { en: "Soap", ar: "صابون" }, demand: 78, opening: 34, par: 6, qty: 50, unit: 6.64, total: 332, winner: "B" },
  { id: "tomatoes", name: { en: "Tomatoes", ar: "طماطم" }, demand: 21, opening: 11, par: 1, qty: 11, unit: 19.38, total: 213.18, winner: "D" },
];

const AWARDED = 19770.52;
const DELIVERY = 1450;
const ALL_IN = 21220.52;

const COPY = {
  en: {
    kicker: "SOLVER",
    title: "One plan. Every constraint checked.",
    sub: "Demand, stock, budgets, credit and supplier offers go in. One plan that satisfies all of them comes out.",
    states: ["What the hotel needs", "What every supplier offered", "The plan after the checks"],
    next: "Next",
    back: "Back",
    cta: "See how a plan is checked",
    cols1: ["Item", "Demand", "Opening", "Par"],
    cols2: ["Item", "Line total", "Supplier", "Unit price", "Result"],
    cols3: ["Item", "Qty", "Unit", "Line total"],
    results: {
      won: "Won",
      higher: "Higher price at the same quantity",
      notApproved: "Not an approved supplier",
      minimum: "Supplier minimum order value not met",
      cheaperLost: "Cheaper per unit, lost on the delivered total",
    } as Record<ResultKey, string>,
    notes2: [
      "Unit price at the tier each offer reaches for the awarded quantity.",
      "Delivery is charged once per supplier for the ordering period.",
      "Supplier names are masked in this view until award.",
    ],
    budgetCap: "Budget cap",
    budgetLine: ["F&B EGP 24,556", "Housekeeping EGP 24,365"],
    checks: "Checks passed",
    checksCount: "103",
    totals: ["Awarded total", "Delivery", "All in"],
    note3: "Every item is ordered to land exactly on its par floor, no more.",
    count: "8 items",
    budget: "1 budget",
    deliveryNote: "charged once per supplier",
  },
  ar: {
    kicker: "المحرك",
    title: "خطة واحدة. وكل القيود محسوبة.",
    sub: "الطلب والمخزون والميزانية والائتمان وعروض الموردين تدخل. وتخرج خطة واحدة تستوفيها كلها.",
    states: ["ما يحتاجه الفندق", "ما عرضه كل مورد", "الخطة بعد الفحص"],
    next: "التالي",
    back: "السابق",
    cta: "كيف تُفحص الخطة",
    cols1: ["الصنف", "الطلب", "المخزون الحالي", "الحد الأدنى"],
    cols2: ["الصنف", "إجمالي البند", "المورد", "سعر الوحدة", "النتيجة"],
    cols3: ["الصنف", "الكمية", "الوحدة", "إجمالي البند"],
    results: {
      won: "فاز",
      higher: "سعر أعلى للكمية نفسها",
      notApproved: "مورد غير معتمد",
      minimum: "لم يبلغ الحد الأدنى للطلب",
      cheaperLost: "أرخص للوحدة وخسر بإجمالي التوصيل",
    } as Record<ResultKey, string>,
    notes2: [
      "سعر الوحدة عند الشريحة التي يصل إليها كل عرض للكمية المرساة.",
      "يُحتسب التوصيل مرة واحدة لكل مورد في فترة الطلب.",
      "أسماء الموردين محجوبة في هذا العرض حتى الترسية.",
    ],
    budgetCap: "سقف الميزانية",
    budgetLine: ["الأغذية والمشروبات 24,556 ج", "التدبير الفندقي 24,365 ج"],
    checks: "الفحوص الناجحة",
    checksCount: "103",
    totals: ["إجمالي الترسية", "التوصيل", "الإجمالي شامل التوصيل"],
    note3: "كل صنف يُطلب ليصل إلى حده الأدنى تماماً، دون زيادة.",
    count: "8 أصناف",
    budget: "ميزانية واحدة",
    deliveryNote: "مرة واحدة لكل مورد",
  },
} as const;

const money = (value: number) =>
  `EGP ${value.toLocaleString("en-US", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

function Chevron() {
  return (
    <svg className={styles.chevron} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      <path d="M2 7h9M7.5 3.5 11 7l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function HomeSolverDemo({ locale = "en", initialState = 0 }: { locale?: Locale; initialState?: 0 | 1 | 2 }) {
  const t = COPY[locale];
  const [state, setState] = useState<number>(initialState);
  const expanded = ITEMS[0];
  const rest = ITEMS.slice(1);

  return (
    <section className={styles.root} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale} aria-labelledby="solver-title">
      <div className={styles.shell}>
        <div className={styles.copy}>
          <p className={styles.kicker}>{t.kicker}</p>
          <h2 id="solver-title" className={styles.title}>
            {t.title}
          </h2>
          <p className={styles.sub}>{t.sub}</p>

          <ol className={styles.rail}>
            {t.states.map((label, index) => (
              <li key={label}>
                <button
                  type="button"
                  className={styles.railStep}
                  data-active={index === state}
                  aria-pressed={index === state}
                  onClick={() => setState(index)}
                >
                  <span className={styles.railNumber}>{String(index + 1).padStart(2, "0")}</span>
                  <span className={styles.railLabel}>{label}</span>
                </button>
              </li>
            ))}
          </ol>

          <div className={styles.controls}>
            <button type="button" className={styles.ghost} onClick={() => setState((s) => Math.max(0, s - 1))} disabled={state === 0}>
              {t.back}
            </button>
            <button type="button" className={styles.solid} onClick={() => setState((s) => Math.min(2, s + 1))} disabled={state === 2}>
              {t.next}
              <Chevron />
            </button>
          </div>

          <a className={styles.link} href="/how-it-works">
            {t.cta}
            <Chevron />
          </a>
        </div>

        <div className={styles.stage}>
          <div className={styles.screen}>
            <header className={styles.screenHead}>
              <span className={styles.step}>0{state + 1} / 03</span>
              <span className={styles.stepLabel}>{t.states[state]}</span>
              <span className={styles.stepMeta}>
                {t.count} · {t.budget}
              </span>
            </header>

            {state === 0 && (
              <div className={styles.panel}>
                <div className={styles.rowHead}>
                  <span>{t.cols1[0]}</span>
                  <span>{t.cols1[1]}</span>
                  <span>{t.cols1[2]}</span>
                  <span>{t.cols1[3]}</span>
                  <span aria-hidden="true" />
                </div>
                {ITEMS.map((item) => {
                  const fill = Math.max(6, Math.min(100, Math.round((item.opening / item.demand) * 100)));
                  return (
                    <div className={styles.row} key={item.id}>
                      <span className={styles.itemName}>{item.name[locale]}</span>
                      <span className={styles.num}>{item.demand}</span>
                      <span className={styles.num}>{item.opening}</span>
                      <span className={styles.num}>{item.par}</span>
                      <span className={styles.parBar} aria-hidden="true">
                        <i style={{ width: `${fill}%` }} />
                      </span>
                    </div>
                  );
                })}
                <div className={styles.foot}>
                  <span className={styles.footLabel}>{t.budgetCap}</span>
                  {t.budgetLine.map((line) => (
                    <span className={styles.footValue} key={line}>
                      {line}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {state === 1 && (
              <div className={styles.panel}>
                <div className={styles.expanded}>
                  <div className={styles.expandedHead}>
                    <span className={styles.itemName}>{expanded.name[locale]}</span>
                    <span className={styles.expandedTotal}>{money(expanded.total)}</span>
                  </div>
                  <div className={styles.offerHeadRow} aria-hidden="true">
                    <span>{locale === "ar" ? "المورد" : "Supplier"}</span>
                    <span>{locale === "ar" ? "سعر الوحدة" : "Unit price"}</span>
                    <span>{locale === "ar" ? "التوصيل" : "Delivery"}</span>
                    <span>{locale === "ar" ? "إجمالي البند" : "Line total"}</span>
                    <span>{locale === "ar" ? "النتيجة" : "Result"}</span>
                  </div>
                  {expanded.offers?.map((offer) => {
                    const lineTotal = offer.unit * expanded.qty + offer.delivery;
                    return (
                      <div className={styles.offerRow} key={offer.supplier} data-won={offer.result === "won"}>
                        <span className={styles.offerName}>
                          {locale === "ar" ? `المورد ${offer.supplier}` : `Supplier ${offer.supplier}`}
                        </span>
                        <span className={styles.offerPrice}>{money(offer.unit)}</span>
                        <span className={styles.offerDelivery}>{money(offer.delivery)}</span>
                        <span className={styles.offerTotal}>{money(lineTotal)}</span>
                        <span className={styles.offerResult}>{t.results[offer.result]}</span>
                      </div>
                    );
                  })}
                </div>

                <div className={styles.compactGrid}>
                  {rest.map((item) => (
                    <div className={styles.compact} key={item.id}>
                      <span className={styles.itemName}>{item.name[locale]}</span>
                      <span className={styles.winner}>
                        {locale === "ar" ? `المورد ${item.winner}` : `Supplier ${item.winner}`}
                      </span>
                      <span className={styles.num}>{money(item.unit)}</span>
                    </div>
                  ))}
                </div>

                <ul className={styles.notes}>
                  {t.notes2.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            {state === 2 && (
              <div className={styles.panel}>
                <div className={styles.rowHead4}>
                  <span>{t.cols3[0]}</span>
                  <span>{t.cols3[1]}</span>
                  <span>{t.cols3[2]}</span>
                  <span>{t.cols3[3]}</span>
                </div>
                {ITEMS.map((item) => (
                  <div className={styles.row4} key={item.id}>
                    <span className={styles.itemName}>{item.name[locale]}</span>
                    <span className={styles.num}>{item.qty}</span>
                    <span className={styles.unit}>{money(item.unit)}</span>
                    <span className={styles.lineTotal}>{money(item.total)}</span>
                  </div>
                ))}

                <div className={styles.sealRow}>
                  <div className={styles.sealBlock}>
                    <span className={styles.seal} aria-hidden="true">
                      <b>{t.checksCount}</b>
                    </span>
                    <span className={styles.sealLabel}>{t.checks}</span>
                  </div>
                  <div className={styles.totals}>
                    <div className={styles.totalLine}>
                      <span>{t.totals[0]}</span>
                      <b>{money(AWARDED)}</b>
                    </div>
                    <div className={styles.totalLine}>
                      <span>
                        {t.totals[1]} <em>{t.deliveryNote}</em>
                      </span>
                      <b>{money(DELIVERY)}</b>
                    </div>
                    <div className={`${styles.totalLine} ${styles.totalAll}`}>
                      <span>{t.totals[2]}</span>
                      <b>{money(ALL_IN)}</b>
                    </div>
                  </div>
                </div>
                <p className={styles.note3}>{t.note3}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HomeSolverDemo;

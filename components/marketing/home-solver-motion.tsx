"use client";

/**
 * Section 3 of the reordered deck: the solver, as motion.
 *
 * One recorded run, three beats, on one board. Nothing is replaced between
 * beats: the same eight lines stay, the five answers arrive on them, and the
 * plan settles onto the same lines. That is the point of the section, so the
 * layout must not swap screens.
 *
 * Labels are limited to the six the copy defines: Item, Qty, Unit, Line total,
 * Awarded total, Checks passed. No option cards, no comparison grid, no status
 * chips, no disclaimers.
 *
 * The run data is the same recorded run as home-solver-demo.tsx (eight lines,
 * five suppliers A-E, awarded 19,770.52, 103 checks). It is repeated here
 * rather than imported so this section can ship without touching the demo.
 *
 * Scroll drives it through a CSS custom property-free path: a rAF-throttled
 * scroll listener writes one progress value and everything is derived from it.
 * `progress` is a prop so a static frame can be rendered for reduced motion,
 * for a still, or for a frame grab.
 *
 * Locale is a prop; the layout is real RTL through logical properties.
 */

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import styles from "./home-solver-motion.module.css";

type Locale = "en" | "ar";

type Line = {
  id: string;
  name: { en: string; ar: string };
  qty: number;
  unit: number;
  total: number;
  /** index of the supplier (0-4 = A-E) that won this line */
  awarded: number;
};

/* The recorded run. Eight lines in, five suppliers back, one plan out. */
const LINES: Line[] = [
  { id: "towels", name: { en: "Towels", ar: "مناشف" }, qty: 11, unit: 221.16, total: 2432.76, awarded: 3 },
  { id: "chicken", name: { en: "Chicken", ar: "دجاج" }, qty: 43, unit: 208.97, total: 8985.71, awarded: 1 },
  { id: "eggs", name: { en: "Eggs", ar: "بيض" }, qty: 22, unit: 4.65, total: 102.3, awarded: 1 },
  { id: "oil", name: { en: "Sunflower oil", ar: "زيت عباد الشمس" }, qty: 15, unit: 76.67, total: 1150.05, awarded: 1 },
  { id: "rice", name: { en: "Rice", ar: "أرز" }, qty: 39, unit: 29.16, total: 1137.24, awarded: 1 },
  { id: "sheets", name: { en: "Bed sheets", ar: "شراشف سرير" }, qty: 18, unit: 300.96, total: 5417.28, awarded: 1 },
  { id: "soap", name: { en: "Soap", ar: "صابون" }, qty: 50, unit: 6.64, total: 332, awarded: 1 },
  { id: "tomatoes", name: { en: "Tomatoes", ar: "طماطم" }, qty: 11, unit: 19.38, total: 213.18, awarded: 3 },
];

const AWARDED_TOTAL = 19770.52;
const CHECKS = 103;

const COPY = {
  en: {
    title: "The solver returns one plan.",
    line: "You enter the requirement. Every supplier prices it. The solver returns one plan that meets the budget, the stock position and the delivery window.",
    beats: ["The requirement", "Every offer", "One plan"],
    beatLines: [
      "Each line with its quantity and delivery date.",
      "Every approved supplier prices the same requirement.",
      "Every line meets the stock minimum and the budget, and all checks pass.",
    ],
    close: "One plan, ready for approval.",
    cols: ["Item", "Qty", "Unit", "Line total"],
    awarded: "Awarded total",
    checks: "Checks passed",
  },
  ar: {
    title: "المحرك يعيد خطة واحدة.",
    line: "تدخل المتطلب. ويسعّره كل مورد. ويعيد المحرك خطة واحدة تستوفي الميزانية ووضع المخزون ونافذة التسليم.",
    beats: ["المتطلب", "كل عرض", "خطة واحدة"],
    beatLines: [
      "كل بند بكميته وموعد تسليمه.",
      "كل مورد معتمد يسعّر المتطلب نفسه.",
      "كل بند يستوفي الحد الأدنى للمخزون والميزانية، وتنجح كل الفحوص.",
    ],
    close: "خطة واحدة، جاهزة للاعتماد.",
    cols: ["الصنف", "الكمية", "الوحدة", "إجمالي البند"],
    awarded: "إجمالي الترسية",
    checks: "الفحوص الناجحة",
  },
};

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const money = (v: number) =>
  v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------- the progress map, all of it in one place ---------- */
const MAP = {
  head: [0.0, 0.04],
  rows: [0.0, 0.05], // first row in, last row in
  rowStagger: 0.013,
  /* 0.14 - 0.28 holds: the requirement alone on screen */
  offers: [0.28, 0.042], // first supplier, per-supplier stagger
  offersSpan: 0.05,
  /* 0.50 - 0.62 holds: five answers sitting on the lines */
  plan: [0.62, 0.012], // first row, per-row stagger
  planSpan: 0.10,
  collapse: [0.66, 0.80],
  total: [0.80, 0.95], // the count to the awarded total gets 0.15 of the track
  note: [0.86, 0.95],
  checks: [0.84, 0.97],
  close: [0.94, 1.0],
  beat1Out: [0.25, 0.30],
  beat2In: [0.25, 0.30],
  beat2Out: [0.57, 0.62],
  beat3In: [0.57, 0.62],
};

export function HomeSolverMotion({
  locale = "en",
  progress,
}: {
  locale?: Locale;
  progress?: number;
}) {
  const t = COPY[locale];
  const rootRef = useRef<HTMLElement | null>(null);
  const [scrolled, setScrolled] = useState(0);

  useEffect(() => {
    if (progress !== undefined) return;
    const el = rootRef.current;
    if (!el) return;

    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setScrolled(1);
      return;
    }

    // The motion plays once, inside the section, when it comes into view.
    // No tall track and no pinned full screen: the section keeps its own height.
    let raf = 0;
    let started = 0;
    let finished = false;
    const DURATION = 1800;
    const tick = (ts: number) => {
      if (!started) started = ts;
      const t = Math.min(1, (ts - started) / DURATION);
      setScrolled(t);
      if (t < 1) raf = window.requestAnimationFrame(tick);
      else finished = true;
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !finished && !raf) {
            raf = window.requestAnimationFrame(tick);
          }
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [progress]);

  const p = clamp01(progress !== undefined ? progress : scrolled);
  const staticMode = progress !== undefined;

  const headIn = ease(seg(p, MAP.head[0], MAP.head[1]));
  const rowsIn = LINES.map((_, i) =>
    ease(seg(p, MAP.rows[0] + i * MAP.rowStagger, MAP.rows[1] + i * MAP.rowStagger)),
  );
  const offerIn = (supplier: number) =>
    ease(seg(p, MAP.offers[0] + supplier * MAP.offers[1], MAP.offers[0] + supplier * MAP.offers[1] + MAP.offersSpan));
  const planIn = LINES.map((_, i) =>
    ease(seg(p, MAP.plan[0] + i * MAP.plan[1], MAP.plan[0] + i * MAP.plan[1] + MAP.planSpan)),
  );
  const collapse = ease(seg(p, MAP.collapse[0], MAP.collapse[1]));
  const totalIn = ease(seg(p, MAP.total[0], MAP.total[1]));
  const noteIn = ease(seg(p, MAP.note[0], MAP.note[1]));
  const checksIn = ease(seg(p, MAP.checks[0], MAP.checks[1]));
  const closeIn = ease(seg(p, MAP.close[0], MAP.close[1]));

  const beat0 = 1 - ease(seg(p, MAP.beat1Out[0], MAP.beat1Out[1]));
  const beat1 = ease(seg(p, MAP.beat2In[0], MAP.beat2In[1])) * (1 - ease(seg(p, MAP.beat2Out[0], MAP.beat2Out[1])));
  const beat2 = ease(seg(p, MAP.beat3In[0], MAP.beat3In[1]));
  const beatOpacity = [beat0, beat1, beat2];

  const shownTotal = AWARDED_TOTAL * totalIn;

  return (
    <section
      ref={rootRef}
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      data-static={staticMode ? "true" : "false"}
      aria-labelledby="solver-motion-title"
    >
      <div className={styles.track}>
        <div className={styles.pin}>
          <div className={styles.shell}>
            <div className={styles.copy}>
              <h2 id="solver-motion-title" className={styles.title}>
                {t.title}
              </h2>
              <p className={styles.line}>{t.line}</p>
              <ol className={styles.beats}>
                {t.beats.map((label, index) => (
                  <li
                    key={label}
                    className={styles.beatItem}
                    data-active={beatOpacity[index] > 0.5}
                    style={{ opacity: 0.62 + beatOpacity[index] * 0.38 }}
                  >
                    <span className={styles.beatMark} aria-hidden="true" style={{ transform: `scaleY(${0.35 + beatOpacity[index] * 0.65})` }} />
                    <span className={styles.beatText}>
                      <span className={styles.beatLabel}>{label}</span>
                      <span
                        className={styles.beatLine}
                        style={{ opacity: 0.62 + beatOpacity[index] * 0.38 }}
                      >
                        {t.beatLines[index]}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            <figure className={styles.plate}>
              <Image
                src="/buffet-line.jpg"
                width={736}
                height={981}
                sizes="(max-width: 900px) 100vw, 280px"
                className={styles.plateImg}
                alt="Buffet line with warm serving dishes in a hotel restaurant"
              />
            </figure>
            </div>

            <figure className={styles.stage}>
              <div className={styles.beatLabel} aria-hidden="true">
                {t.beats.map((label, index) => (
                  <span key={label} className={styles.beatLabelText} style={{ opacity: beatOpacity[index] }}>
                    {label}
                  </span>
                ))}
              </div>

              <div className={styles.board}>
                <div className={styles.headRow} style={{ opacity: headIn }}>
                  <span className={styles.colItem}>{t.cols[0]}</span>
                  <span className={styles.colNum}>{t.cols[1]}</span>
                  <span className={styles.colNum} style={{ opacity: planIn[0] > 0 ? 1 : 0 }}>
                    {t.cols[2]}
                  </span>
                  <span className={styles.colNum} style={{ opacity: planIn[0] > 0 ? 1 : 0 }}>
                    {t.cols[3]}
                  </span>
                  <span className={styles.colTicks} />
                </div>

                <div className={styles.rows}>
                  {LINES.map((row, i) => (
                    <div
                      className={styles.row}
                      key={row.id}
                      style={{
                        opacity: rowsIn[i],
                        transform: `translateY(${(1 - rowsIn[i]) * 10}px)`,
                      }}
                    >
                      <span className={styles.colItem}>{row.name[locale]}</span>
                      <span className={`${styles.colNum} ${styles.qty}`}>{row.qty}</span>
                      <span
                        className={`${styles.colNum} ${styles.unit}`}
                        style={{ opacity: planIn[i], transform: `translateY(${(1 - planIn[i]) * 6}px)` }}
                      >
                        {money(row.unit)}
                      </span>
                      <span
                        className={`${styles.colNum} ${styles.total}`}
                        style={{ opacity: planIn[i], transform: `translateY(${(1 - planIn[i]) * 6}px)` }}
                      >
                        {money(row.total)}
                      </span>
                      <span className={styles.colTicks} aria-hidden="true">
                        {[0, 1, 2, 3, 4].map((supplier) => {
                          const arrived = offerIn(supplier);
                          const won = row.awarded === supplier;
                          const opacity = won
                            ? arrived * 0.42 + collapse * 0.58
                            : arrived * 0.42 * (1 - collapse * 0.74);
                          return (
                            <i
                              key={supplier}
                              className={styles.tick}
                              data-won={won && collapse > 0.5 ? "true" : "false"}
                              style={{ opacity, transform: `scaleY(${0.5 + arrived * 0.5})` }}
                            />
                          );
                        })}
                      </span>
                    </div>
                  ))}
                </div>

                <div className={styles.footRow}>
                  <div className={styles.totalBlock}>
                    <span className={styles.footLabel}>{t.awarded}</span>
                    <span className={styles.totalValue} style={{ opacity: totalIn > 0.02 ? 1 : 0 }}>
                      {money(shownTotal)}
                    </span>
                  </div>
                  <div className={styles.checksBlock}>
                    <span className={styles.footLabel}>{t.checks}</span>
                    <span className={styles.checksValue} style={{ opacity: checksIn > 0.02 ? 1 : 0 }}>
                      {Math.round(CHECKS * checksIn)}
                    </span>
                    <span
                      className={styles.comb}
                      aria-hidden="true"
                      style={{ opacity: checksIn > 0.01 ? 1 : 0 }}
                    >
                      {Array.from({ length: Math.ceil(CHECKS / 10) }, (_, g) => (
                        <span key={g} className={styles.combGroup}>
                          {Array.from({ length: Math.min(10, CHECKS - g * 10) }, (_, j) => {
                            const i = g * 10 + j;
                            return (
                              <i
                                key={i}
                                className={styles.combTick}
                                style={{ opacity: checksIn * CHECKS > i ? 1 : 0.12 }}
                              />
                            );
                          })}
                        </span>
                      ))}
                    </span>
                  </div>
                </div>
              </div>

            </figure>

            <p className={styles.close} style={{ opacity: closeIn, transform: `translateY(${(1 - closeIn) * 12}px)` }}>
              {t.close}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

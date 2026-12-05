"use client";

/**
 * The solver cycle as one board, drawn at time t.
 *
 * Four steps, visibly connected: the request goes in, the suppliers answer on
 * one line, the award fills the plan, and the record carries the same lines.
 * Nothing is replaced between steps, and the table grows a column at a time as
 * the cycle advances instead of showing headings over empty columns.
 *
 * Every figure comes from the plan in the independent check packet
 * (/downloads/hv-solver-independent-check-packet-90e2b612.md, section 5), the
 * 124-record run. The packet carries the eight unit prices and the quantities,
 * so the board multiplies them for each line total and adds the line totals for
 * the awarded total; the all-in is that total plus the packet's delivery. Both
 * sums land on the packet's own figures, 19,770.52 and 20,070.52, which is the
 * check that the arithmetic here is the run's arithmetic and not a new one. The
 * offers carry the packet's unit prices only: the run holds no line total for an
 * offer, so none is shown.
 *
 * The comparison step shows the two awardable offers on the towel line, priced
 * at the tier a quantity of 11 reaches: Supplier A 265.39 and Supplier D
 * 221.16, which is the unit price the packet's plan carries for that line.
 *
 * The board is pure: give it a t in seconds and it draws that frame.
 */

import styles from "./solver-cycle.module.css";

export type Locale = "en" | "ar";

/* One step, and the time it takes to read the numbers on it. The clip is four
   of these, so the cycle runs at the pace the steps need to be read. */
const BEAT = 3.4;

export const CYCLE_DURATION = BEAT * 4;

type Line = {
  id: string;
  name: { en: string; ar: string };
  qty: number;
  unit: number;
  sup: "B" | "D";
};

/* The plan, packet section 5, in the packet's own figures. */
const LINES: Line[] = [
  { id: "towel", name: { en: "Bath towel 600gsm", ar: "فوطة حمام" }, qty: 11, unit: 221.16, sup: "D" },
  { id: "chicken", name: { en: "Chicken breast", ar: "صدور دجاج" }, qty: 43, unit: 208.97, sup: "B" },
  { id: "eggs", name: { en: "Eggs", ar: "بيض" }, qty: 22, unit: 4.65, sup: "B" },
  { id: "oil", name: { en: "Sunflower oil", ar: "زيت عباد الشمس" }, qty: 15, unit: 76.67, sup: "B" },
  { id: "rice", name: { en: "Egyptian rice", ar: "أرز مصري" }, qty: 39, unit: 29.16, sup: "B" },
  { id: "sheet", name: { en: "Bed sheet king", ar: "ملاية سرير" }, qty: 18, unit: 300.96, sup: "B" },
  { id: "soap", name: { en: "Guest soap 30g", ar: "صابون ضيوف" }, qty: 50, unit: 6.64, sup: "B" },
  { id: "tomato", name: { en: "Tomatoes", ar: "طماطم" }, qty: 11, unit: 19.38, sup: "D" },
];

/* The two awardable offers on the towel line at quantity 11. Supplier E also
   quoted that line (215.42 cash) and is suspended in the packet, so it cannot
   be awarded and is not shown as an answer that could win. */
const OFFERS: { sup: string; unit: number }[] = [
  { sup: "A", unit: 265.39 },
  { sup: "D", unit: 221.16 },
];

const round2 = (n: number) => Math.round(n * 100) / 100;
const lineTotal = (l: Line) => round2(l.qty * l.unit);

const AWARDED = round2(LINES.reduce((sum, l) => sum + lineTotal(l), 0));
const DELIVERY = 300; /* packet: delivery */
const ALL_IN = round2(AWARDED + DELIVERY); /* 20,070.52 in the packet */
const SUPPLIERS_ANSWERED = 5; /* packet: five suppliers answered */

const COPY = {
  en: {
    steps: ["Request", "Comparison", "Award", "Record"],
    cols: ["Item", "Qty", "Unit", "Line total", "Supplier"],
    offersHead: ["Supplier", "Unit price"],
    totals: ["Awarded total", "Delivery", "All in"],
    record: "Record",
    meta: `${LINES.length} lines · ${SUPPLIERS_ANSWERED} suppliers answered`,
    alt: "The solver cycle: the request going in, the comparison across suppliers, the award, and the record it leaves.",
  },
  ar: {
    steps: ["الطلب", "المقارنة", "الترسية", "السجل"],
    cols: ["الصنف", "الكمية", "الوحدة", "إجمالي البند", "المورد"],
    offersHead: ["المورد", "سعر الوحدة"],
    totals: ["إجمالي الترسية", "التوصيل", "الإجمالي شامل التوصيل"],
    record: "السجل",
    meta: `${LINES.length} بنود · ${SUPPLIERS_ANSWERED} موردين أجابوا`,
    alt: "دورة المحرك: الطلب الداخل، والمقارنة بين الموردين، والترسية، والسجل الذي تتركه.",
  },
} as const;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const ease = (x: number) => 1 - Math.pow(1 - x, 3);
/* The supplier letters in Arabic, so an Arabic board is not carrying Latin
   letters in its own column. */
const SUP_AR: Record<string, string> = { A: "أ", B: "ب", C: "ج", D: "د", E: "ه" };

const money = (v: number) =>
  `EGP ${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* Beat boundaries: the rail, the counter and the beats all read from these. */
const BEATS = [0, BEAT, BEAT * 2, BEAT * 3, CYCLE_DURATION];

/* The card follows the step on screen, and the stage behind it is the tallest
   step held invisibly, so the card can grow and settle without the page below it
   ever moving. */
export function SolverCycleBoard({
  locale = "en",
  t = 0,
  compact = false,
}: {
  locale?: Locale;
  t?: number;
  compact?: boolean;
}) {
  return (
    <div className={styles.root} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <div className={styles.stage}>
        <div className={styles.ghost} aria-hidden="true">
          <CycleBoard locale={locale} t={CYCLE_DURATION} compact={compact} />
        </div>
        <div className={styles.live}>
          <CycleBoard locale={locale} t={t} compact={compact} />
        </div>
      </div>
    </div>
  );
}

function CycleBoard({
  locale,
  t,
  compact,
}: {
  locale: Locale;
  t: number;
  compact: boolean;
}) {
  const c = COPY[locale];
  const sup = (letter: string) => (locale === "ar" ? (SUP_AR[letter] ?? letter) : letter);
  const time = Math.max(0, Math.min(CYCLE_DURATION, t));

  const step = time < BEATS[1] ? 0 : time < BEATS[2] ? 1 : time < BEATS[3] ? 2 : 3;
  const stepFill = seg(time, BEATS[step], BEATS[step + 1]);

  /* Everything below is written in beats, so the rhythm holds at any pace. */
  const rowIn = LINES.map((_, i) =>
    ease(seg(time, BEAT * (0.06 + i * 0.046), BEAT * (0.23 + i * 0.046))),
  );
  const offersOpen = ease(seg(time, BEAT * 0.98, BEAT * 1.14));
  const offerIn = OFFERS.map((_, i) =>
    ease(seg(time, BEAT * (1.15 + i * 0.135), BEAT * (1.29 + i * 0.135))),
  );
  const winMark = ease(seg(time, BEAT * 1.62, BEAT * 1.77));
  const unitK = ease(seg(time, BEAT * 1.92, BEAT * 2.1));
  const totalK = ease(seg(time, BEAT * 1.97, BEAT * 2.15));
  const supK = ease(seg(time, BEAT * 2.25, BEAT * 2.38));
  const deliveryIn = ease(seg(time, BEAT * 2.69, BEAT * 2.81));
  const allInIn = ease(seg(time, BEAT * 2.77, BEAT * 2.88));
  const recordIn = ease(seg(time, BEAT * 3.02, BEAT * 3.19));
  const metaIn = ease(seg(time, BEAT * 3.42, BEAT * 3.58));
  const panelDim = 1 - 0.45 * ease(seg(time, BEAT * 3.04, BEAT * 3.23));

  const col = compact
    ? { qty: 34, unit: 0, total: 88, sup: 54, gap: 8, offerUnit: 96 }
    : { qty: 54, unit: 116, total: 126, sup: 62, gap: 18, offerUnit: 128 };

  const grid = `minmax(0, 1fr) ${col.qty}px ${unitK * col.unit}px ${totalK * col.total}px ${supK * col.sup}px`;
  const offerGrid = `minmax(0, 1.25fr) ${col.offerUnit}px`;

  return (
    <div className={styles.card}>
        <header className={styles.head}>
          <ol className={styles.rail}>
            {c.steps.map((label, i) => (
              <li
                key={label}
                className={styles.railItem}
                data-active={i === step ? "true" : "false"}
                data-done={i < step ? "true" : "false"}
              >
                <span className={styles.railNum}>
                  <bdi>{String(i + 1).padStart(2, "0")}</bdi>
                </span>
                <span className={styles.railLabel}>{label}</span>
                <i className={styles.railBar} aria-hidden="true">
                  <b style={{ transform: `scaleX(${i === step ? stepFill : i < step ? 1 : 0})` }} />
                </i>
              </li>
            ))}
          </ol>
          <span className={styles.counter}>
            <bdi>{`0${step + 1} / 04`}</bdi>
          </span>
        </header>

        <div className={styles.thead} style={{ gridTemplateColumns: grid, columnGap: col.gap }}>
          <span className={styles.cItem}>{c.cols[0]}</span>
          <span className={styles.cQty}>{c.cols[1]}</span>
          <span className={styles.cUnit}>{c.cols[2]}</span>
          <span className={styles.cTotal}>{c.cols[3]}</span>
          <span className={styles.cSup}>{c.cols[4]}</span>
        </div>

        <div className={styles.rows}>
          {LINES.map((line, i) => (
            <div key={line.id}>
              <div
                className={styles.row}
                style={{
                  gridTemplateColumns: grid,
                  columnGap: col.gap,
                  opacity: rowIn[i],
                  transform: `translateY(${(1 - rowIn[i]) * 8}px)`,
                }}
              >
                <span className={styles.cItem}>{line.name[locale]}</span>
                <span className={styles.cQty}>{line.qty}</span>
                <span className={styles.cUnit} style={{ opacity: unitK }}>
                  <bdi>{money(line.unit)}</bdi>
                </span>
                <span className={`${styles.cTotal} ${styles.strong}`} style={{ opacity: totalK }}>
                  <bdi>{money(lineTotal(line))}</bdi>
                </span>
                <span className={styles.cSup} style={{ opacity: supK }}>
                  {sup(line.sup)}
                </span>
              </div>

              {i === 0 && (
                <div className={styles.slot} style={{ maxHeight: offersOpen >= 1 ? "none" : `${offersOpen * 200}px` }}>
                  <div
                    className={styles.offers}
                    style={{
                      opacity: offersOpen * panelDim,
                      transform: `translateY(${(1 - offersOpen) * -6}px)`,
                    }}
                  >
                    <div className={styles.offerHead} style={{ gridTemplateColumns: offerGrid, columnGap: col.gap }}>
                      <span className={styles.oSup}>{c.offersHead[0]}</span>
                      <span className={styles.oUnit}>{c.offersHead[1]}</span>
                    </div>
                    {OFFERS.map((offer, j) => (
                      <div
                        className={styles.offerRow}
                        key={offer.sup}
                        data-won={offer.sup === LINES[0].sup && winMark > 0.5 ? "true" : "false"}
                        style={{
                          gridTemplateColumns: offerGrid,
                          columnGap: col.gap,
                          opacity: offerIn[j],
                          transform: `translateX(${(1 - offerIn[j]) * (locale === "ar" ? 10 : -10)}px)`,
                        }}
                      >
                        <span className={styles.oSup}>
                          {locale === "ar" ? `المورد ${sup(offer.sup)}` : `Supplier ${offer.sup}`}
                        </span>
                        <span className={`${styles.oUnit} ${styles.strong}`}>
                          <bdi>{money(offer.unit)}</bdi>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div
          className={styles.footSlot}
          style={{ maxHeight: totalK >= 1 ? "none" : `${totalK * 260}px` }}
        >
          <div className={styles.footRule} aria-hidden="true" style={{ opacity: totalK }} />

          <footer className={styles.foot} style={{ opacity: totalK }}>
          <div className={styles.totals} data-record={recordIn > 0.6 ? "true" : "false"}>
            <div className={styles.totalLine}>
              <span className={styles.footLabel}>{c.totals[0]}</span>
              <span className={styles.totalValue} style={{ opacity: totalK }}>
                <bdi>{money(AWARDED)}</bdi>
              </span>
            </div>
            <div className={styles.totalLine}>
              <span className={styles.footLabel}>{c.totals[1]}</span>
              <span className={styles.totalValue} style={{ opacity: deliveryIn }}>
                <bdi>{money(DELIVERY)}</bdi>
              </span>
            </div>
            <div className={`${styles.totalLine} ${styles.totalAll}`}>
              <span className={styles.footLabel}>{c.totals[2]}</span>
              <span className={styles.totalValue} style={{ opacity: allInIn }}>
                <bdi>{money(ALL_IN)}</bdi>
              </span>
            </div>
          </div>

          <div className={styles.record} style={{ opacity: recordIn }}>
            <span className={styles.footLabel}>{c.record}</span>
            <span className={styles.meta} style={{ opacity: metaIn }}>
              {c.meta}
            </span>
          </div>
          </footer>
        </div>
      </div>
  );
}

export default SolverCycleBoard;

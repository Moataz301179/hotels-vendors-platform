"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import { SOLVER_DEMO_RUN } from "./solver-demo-run";
import {
  SOLVER_DEMO_COMPETITION,
  RECORD_BREAKDOWN,
  RECORD_TOTAL,
} from "./solver-demo-competition";
import styles from "./solver-surface.module.css";

// The section is a tabbed surface, not one long column. Six stages, the solver's
// own six names in the solver's own order, all six labels always on the surface so
// the arc is readable at a glance while one stage is open. Each panel carries only
// that stage's records.
//
// The strip and the action bar are outside the panel, so neither one moves when the
// stage changes: the bar is sticky to the foot of the viewport while the section is
// in view, which is what stops the page jumping under the reader's thumb.
//
// Motion is on the transform only, never on opacity, so a panel is legible at every
// frame of its entry and a reader with reduced motion set sees it still.
const SPRING = { type: "spring", stiffness: 240, damping: 30 } as const;
const PANEL_RISE = 10;

const TAB_IDS = ["reads", "bounds", "compares", "decides", "proves", "returns"] as const;

// The hero's own plate, the same asset the hero band paints with. One constant so
// there is one place to point at whatever path the homepage build settles on.
const GROUND_IMAGE = "/images/hero/hero-colour2-2880x1800.png";
// The plate the Reads panel carries. One of the same five, pointed at from here so
// there is one place to change it.
const READS_IMAGE = "/images/hero/buffet.jpg";
type TabId = (typeof TAB_IDS)[number];

// The run itself carries the budget caps, the item rows, the suppliers and the plan.
// Three bounds live in the same run's input records rather than in the run output:
// every supplier allows 200 units per period, minimum order value is EGP 500 or
// EGP 1,500 (one supplier sets none), and four of the five suppliers are approved.
const SUPPLIER_CAPACITY_PER_PERIOD = 200;
const MIN_ORDER_EGP = [500, 1500];
const APPROVED_SUPPLIERS = 4;

const SUPPLIER_LETTERS_EN = ["A", "B", "C", "D", "E"];
const SUPPLIER_LETTERS_AR = ["أ", "ب", "ج", "د", "هـ"];

const money = (value: string | number) =>
  Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const unitFor = (sku: string, ar: boolean) => {
  if (sku.endsWith("-KG")) return ar ? "كجم" : "kg";
  if (sku.endsWith("-L")) return ar ? "لتر" : "L";
  return "";
};

export function SolverSurface() {
  const { isArabic: ar } = useLanguage();
  const [active, setActive] = useState<TabId>("reads");
  const [panelLock, setPanelLock] = useState<number | undefined>(undefined);
  const still = useReducedMotion();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelsRef = useRef<HTMLDivElement | null>(null);

  const run = SOLVER_DEMO_RUN;
  const periods = run.request[0].demand.length;

  const supplierLetter = (ref: string) => {
    const i = run.suppliers.findIndex((s) => s.supplierRef === ref);
    const letters = ar ? SUPPLIER_LETTERS_AR : SUPPLIER_LETTERS_EN;
    return letters[i] ?? String(i + 1);
  };
  const supplierName = (ref: string) => (ar ? `المورد ${supplierLetter(ref)}` : `Supplier ${supplierLetter(ref)}`);

  // One delivery fee per supplier for the ordering period, as the offers carry it.
  const feeBySupplier = new Map<string, number>();
  for (const item of SOLVER_DEMO_COMPETITION) {
    for (const offer of item.offers) {
      if (!feeBySupplier.has(offer.supplier)) feeBySupplier.set(offer.supplier, offer.deliveryFee);
    }
  }

  const awardedBySku = new Map<string, number>();
  const unitsBySupplier = new Map<string, number>();
  for (const line of run.allocation) {
    awardedBySku.set(line.sku, (awardedBySku.get(line.sku) ?? 0) + line.qty);
    unitsBySupplier.set(line.supplier_ref, (unitsBySupplier.get(line.supplier_ref) ?? 0) + line.qty);
  }

  const awardedSuppliers = [...unitsBySupplier.keys()];
  const deliveryTotal = awardedSuppliers.reduce((sum, ref) => sum + (feeBySupplier.get(ref) ?? 0), 0);
  // Lines is the sum of the eight rows on the card, not the run's recorded
  // nominal spend. On this run the two agree to the piastre, and deriving it
  // from the rows means the column above always adds up to the figure below.
  const linesTotal = run.allocation.reduce((sum, line) => sum + Math.round(Number(line.line_total_egp) * 100), 0) / 100;
  const allInTotal = linesTotal + deliveryTotal;

  const atPar = run.request.filter((row) => row.opening + (awardedBySku.get(row.sku) ?? 0) === row.demandTotal + row.parMin).length;
  const inStorage = run.request.filter((row) => row.opening + (awardedBySku.get(row.sku) ?? 0) <= row.storageMax).length;
  const withinCapacity = awardedSuppliers.filter((ref) => (unitsBySupplier.get(ref) ?? 0) <= SUPPLIER_CAPACITY_PER_PERIOD).length;
  const spendByCategory = new Map<string, number>();
  for (const line of run.allocation) {
    const category = line.sku.startsWith("HK-") ? "HOUSEKEEPING" : "FNB";
    spendByCategory.set(category, (spendByCategory.get(category) ?? 0) + Number(line.line_total_egp));
  }
  const budgetsHeld = run.budgets.filter((b) => (spendByCategory.get(b.category) ?? 0) <= Number(b.capEgp)).length;

  const copy = ar
    ? {
        kicker: "المحرّك",
        title: "المحرّك يقرأ كل شيء، ثم يعيد خطة واحدة.",
        lede: "يقرأ الطلب والمخزون والموازنات وكل عرض مورد، ويسعّر كل صنف عند الشريحة التي تبلغها كميته، ثم يعيد خطة واحدة.",
        steps: [
          { n: "01", name: "يقرأ", say: "كل سجل يدخله، قبل أن يقرّر أي شيء." },
          { n: "02", name: "يحدّ", say: "الحدود التي لا يتجاوزها، أيًّا كان ما يقوله السعر." },
          { n: "03", name: "يقارن", say: "كل عرض لكل صنف، بالسعر الذي تبلغه الكمية فعلًا." },
          { n: "04", name: "يقرّر", say: "مورد واحد لكل بند، والكمية التي تُغلق الصنف عند حدّه الأدنى." },
          { n: "05", name: "يُثبت", say: "حساب يمكن للمشتري أن يتحقق منه دون أن يثق به." },
          { n: "06", name: "يعيد", say: "خطة واحدة، ثمانية بنود، وكل رقم فيها يعود إلى ما قرأه أعلاه." },
        ],
        counts: [
          { value: run.request.reduce((sum, row) => sum + row.demand.length, 0), label: "الطلب" },
          { value: run.request.length, label: "المخزون" },
          { value: run.offerCount, label: "العروض" },
          { value: run.tierCount, label: "شرائح الأسعار" },
          { value: run.suppliers.length, label: "الموردون" },
          { value: run.budgets.length, label: "الموازنات" },
        ],
        total: (sum: number) => `${RECORD_TOTAL} سجلًا في الإجمالي: ${sum} أعلاه، إضافة إلى ${restRecords("ar")}.`,
        bounds: [
          { label: "الحد الأدنى لكل صنف", value: `${atPar} من ${run.request.length}` },
          { label: "سقف التخزين", value: `${inStorage} من ${run.request.length}` },
          { label: "الموازنة", value: run.budgets.map((b) => `${b.category === "FNB" ? "أغذية" : "مستلزمات"} ${money(b.capEgp)}`).join(" · ") },
          { label: "طاقة المورد", value: `${SUPPLIER_CAPACITY_PER_PERIOD} لكل فترة` },
          { label: "أدنى قيمة طلب", value: MIN_ORDER_EGP.map((v) => money(v)).join(" · ") },
          { label: "الموردون المعتمدون فقط", value: `${APPROVED_SUPPLIERS} من ${run.suppliers.length}` },
        ],
        comparesNote: "سعر الوحدة عند الشريحة التي تبلغها الكمية المُرساة لكل عرض؛ الرقم الفاتح هو المُرسى.",
        provesHead: "الرصيد + المُرسى = الطلب + الحد الأدنى",
        checks: [
          `أصناف عند حدّها الأدنى ${atPar} من ${run.request.length}`,
          `داخل سعة التخزين ${inStorage} من ${run.request.length}`,
          `الموازنات تحت السقف ${budgetsHeld} من ${run.budgets.length}`,
          `موردون داخل طاقتهم ${withinCapacity} من ${awardedSuppliers.length}`,
        ],
        planTitle: "الخطة",
        planMeta: `${run.allocation.length} بنود · ${periods} فترات`,
        tableItem: "الصنف",
        tableSupplier: "المورد",
        tableQty: "الكمية",
        tableUnit: "سعر الوحدة",
        tableLine: "إجمالي البند",
        totalsLines: "البنود",
        totalsDelivery: "التوصيل، مرة لكل مورد",
        totalsAllIn: "الإجمالي",
        close: "لا يُطلب شيء من هذه الخطة قبل أن يوافق الفندق عليه، بندًا بندًا.",
        cta: "أنشئ حسابك",
        note: "الموردون بالحروف لا بالأسماء: العرض مُخفى حتى تُرسي الفندق.",
      }
    : {
        kicker: "The solver",
        title: "The solver reads everything, then returns one plan.",
        lede: "It reads demand, stock, budgets and every supplier offer, prices each item at the tier its quantity reaches, and returns one plan.",
        steps: [
          { n: "01", name: "Reads", say: "Every record it takes in, before it decides anything." },
          { n: "02", name: "Bounds", say: "The limits it cannot cross, whatever the price says." },
          { n: "03", name: "Compares", say: "Every offer for every item, at the price the quantity actually reaches." },
          { n: "04", name: "Decides", say: "One supplier per line, and the quantity that closes the item at par." },
          { n: "05", name: "Proves", say: "The arithmetic a buyer can check without trusting it." },
          { n: "06", name: "Returns", say: "One plan, eight lines, every number traceable to the reads above." },
        ],
        counts: [
          { value: run.request.reduce((sum, row) => sum + row.demand.length, 0), label: "Demand" },
          { value: run.request.length, label: "Stock" },
          { value: run.offerCount, label: "Offers" },
          { value: run.tierCount, label: "Price tiers" },
          { value: run.suppliers.length, label: "Suppliers" },
          { value: run.budgets.length, label: "Budgets" },
        ],
        total: (sum: number) => `${RECORD_TOTAL} records in all. The ${sum} above, plus ${restRecords("en")}.`,
        bounds: [
          { label: "Par floor per item", value: `${atPar} of ${run.request.length}` },
          { label: "Storage maximum", value: `${inStorage} of ${run.request.length}` },
          { label: "Budget", value: run.budgets.map((b) => `${b.category === "FNB" ? "FNB" : "HK"} ${money(b.capEgp)}`).join(" · ") },
          { label: "Supplier capacity", value: `${SUPPLIER_CAPACITY_PER_PERIOD} per period` },
          { label: "Minimum order", value: MIN_ORDER_EGP.map((v) => money(v)).join(" · ") },
          { label: "Approved suppliers only", value: `${APPROVED_SUPPLIERS} of ${run.suppliers.length}` },
        ],
        comparesNote: "Unit price at the tier each offer reaches for the awarded quantity; the bright figure is the awarded one.",
        provesHead: "Opening + awarded = demand + par",
        checks: [
          `Items at par ${atPar} of ${run.request.length}`,
          `Within storage ${inStorage} of ${run.request.length}`,
          `Budgets under cap ${budgetsHeld} of ${run.budgets.length}`,
          `Suppliers within capacity ${withinCapacity} of ${awardedSuppliers.length}`,
        ],
        planTitle: "The plan",
        planMeta: `${run.allocation.length} LINES · ${periods} PERIODS`,
        tableItem: "Item",
        tableSupplier: "Supplier",
        tableQty: "Qty",
        tableUnit: "Unit",
        tableLine: "Line",
        totalsLines: "Lines",
        totalsDelivery: "Delivery, once per supplier",
        totalsAllIn: "All in",
        close: "Nothing in this plan is ordered until the hotel approves it, line by line.",
        cta: "Create your account",
        note: "Suppliers are lettered, not named: a quote stays masked until the hotel awards it.",
      };

  const panels: Array<{ id: TabId; n: string; name: string; say: string; body: React.ReactNode }> = [
    {
      id: "reads",
      n: copy.steps[0].n,
      name: copy.steps[0].name,
      say: copy.steps[0].say,
      body: (
        <>
          <div className={styles.svRead}>
            <div className={styles.svReadImg} aria-hidden="true" />
            <div className={styles.svReadFig}>
              <span className={styles.svReadNum}>{copy.counts[0].value}</span>
              <span className={styles.svReadLabel}>{copy.counts[0].label}</span>
            </div>
          </div>
          <p className={styles.svTotal}>{copy.total(copy.counts.reduce((sum, c) => sum + c.value, 0))}</p>
        </>
      ),
    },
    {
      id: "bounds",
      n: copy.steps[1].n,
      name: copy.steps[1].name,
      say: copy.steps[1].say,
      body: (
        <div className={styles.svLimits}>
          {[
            { label: copy.bounds[0].label, value: `${atPar} / ${run.request.length}`, frac: atPar / run.request.length },
            { label: copy.bounds[1].label, value: `${inStorage} / ${run.request.length}`, frac: inStorage / run.request.length },
            { label: copy.bounds[2].label, value: run.budgets.map((b) => money(b.capEgp)).join(" · "), frac: budgetsHeld / run.budgets.length },
            { label: copy.bounds[3].label, value: `${withinCapacity} / ${awardedSuppliers.length}`, frac: withinCapacity / awardedSuppliers.length },
            { label: copy.bounds[5].label, value: `${APPROVED_SUPPLIERS} / ${run.suppliers.length}`, frac: APPROVED_SUPPLIERS / run.suppliers.length },
          ].map((limit) => (
            <div className={styles.svLimit} key={limit.label}>
              <span className={styles.svLimitLabel}>{limit.label}</span>
              <span className={styles.svLimitVal} dir="ltr">{limit.value}</span>
              <span className={styles.svLimitTrack}>
                <span className={styles.svLimitFill} style={{ inlineSize: `${Math.round(limit.frac * 100)}%` }} />
              </span>
            </div>
          ))}
          <div className={styles.svLimit}>
            <span className={styles.svLimitLabel}>{copy.bounds[4].label}</span>
            <span className={styles.svLimitVal} dir="ltr">{MIN_ORDER_EGP.map((v) => money(v)).join(" · ")}</span>
            <span className={styles.svLimitTrack}>
              <span className={styles.svLimitTick} style={{ insetInlineStart: "25%" }} />
              <span className={styles.svLimitTick} style={{ insetInlineStart: "75%" }} />
            </span>
          </div>
        </div>
      ),
    },
    {
      id: "compares",
      n: copy.steps[2].n,
      name: copy.steps[2].name,
      say: copy.steps[2].say,
      body: (
        <>
          <div className={styles.svCmp}>
            {SOLVER_DEMO_COMPETITION.map((item) => (
              <div className={styles.svCmpRow} key={item.sku}>
                <div className={styles.svCmpHead}>
                  <strong>{ar ? item.nameAr : item.nameEn}</strong>
                  <span dir="ltr">{item.qty}{unitFor(item.sku, ar) ? ` ${unitFor(item.sku, ar)}` : ""}</span>
                </div>
                <div className={styles.svOffers}>
                  {item.offers.map((offer) => (
                    <span
                      className={`${styles.svOffer} ${offer.won ? styles.svOfferWin : ""}`}
                      key={`${item.sku}-${offer.supplier}`}
                    >
                      <span className={styles.svOfferWho}>{supplierLetter(offer.supplier)}</span>
                      <span className={styles.svOfferPx} dir="ltr">{offer.unit === null ? "—" : money(offer.unit)}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className={styles.svFoot}>{copy.comparesNote}</p>
        </>
      ),
    },
    {
      id: "decides",
      n: copy.steps[3].n,
      name: copy.steps[3].name,
      say: copy.steps[3].say,
      body: (
        <div className={styles.svBand}>
          {run.allocation.map((line, index) => (
            <div className={styles.svCol} key={line.sku}>
              <span className={styles.svColQty} dir="ltr">{line.qty}</span>
              <div
                className={styles.svBar}
                style={{
                  blockSize: `${Math.round(16 + 84 * (line.qty / Math.max(...run.allocation.map((l) => l.qty))))}%`,
                  backgroundPosition: `${(index * 19) % 100}% 50%`,
                }}
              >
                <span className={styles.svBarLetter}>{supplierLetter(line.supplier_ref)}</span>
              </div>
              <span className={styles.svColName}>{ar ? line.nameAr : line.nameEn}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: "proves",
      n: copy.steps[4].n,
      name: copy.steps[4].name,
      say: copy.steps[4].say,
      body: (
        <>
          <table className={styles.svTable}>
            <thead>
              <tr>
                <th>{copy.tableItem}</th>
                <th>{copy.provesHead}</th>
              </tr>
            </thead>
            <tbody>
              {run.request.map((row) => {
                const qty = awardedBySku.get(row.sku) ?? 0;
                return (
                  <tr key={row.sku}>
                    <td>{ar ? row.nameAr : row.nameEn}</td>
                    <td className={styles.svMono}>
                      <span dir="ltr">
                        {row.opening} + {qty} = {row.demandTotal} + {row.parMin} = {row.demandTotal + row.parMin}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className={styles.svChecks}>
            {copy.checks.map((check) => (
              <span className={styles.svCheck} key={check}>{check}</span>
            ))}
          </div>
        </>
      ),
    },
    {
      id: "returns",
      n: copy.steps[5].n,
      name: copy.steps[5].name,
      say: copy.steps[5].say,
      body: (
        <>
          <div className={styles.svPlan}>
            <div className={styles.svPlanTop}>
              <span className={styles.svPlanTitle}>{copy.planTitle}</span>
              <span className={styles.svPlanMeta}>{copy.planMeta}</span>
            </div>
            <div className={styles.svPlanBody}>
              <table className={styles.svTable}>
                <thead>
                  <tr>
                    <th>{copy.tableItem}</th>
                    <th>{copy.tableSupplier}</th>
                    <th>{copy.tableQty}</th>
                    <th>{copy.tableUnit}</th>
                    <th>{copy.tableLine}</th>
                  </tr>
                </thead>
                <tbody>
                  {run.allocation.map((line) => (
                    <tr key={line.sku}>
                      <td>
                        {ar ? line.nameAr : line.nameEn}
                        <span className={styles.svSupInline}>· {supplierLetter(line.supplier_ref)}</span>
                      </td>
                      <td>{supplierLetter(line.supplier_ref)}</td>
                      <td className={styles.svMono}>{line.qty}</td>
                      <td className={styles.svMono}>{money(line.unit_price_egp)}</td>
                      <td className={styles.svMono}>{money(line.line_total_egp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className={styles.svTotals}>
                <span className={styles.svK}>{copy.totalsLines}</span>
                <span className={styles.svV}>{money(linesTotal)}</span>
                <span className={styles.svK}>{copy.totalsDelivery}</span>
                <span className={styles.svV}>{money(deliveryTotal)}</span>
                <span className={`${styles.svK} ${styles.svGrand}`}>{copy.totalsAllIn}</span>
                <span className={`${styles.svV} ${styles.svGrand}`}>{money(allInTotal)}</span>
              </div>
            </div>
          </div>
          <p className={styles.svFoot}>{copy.note}</p>
        </>
      ),
    },
  ];

  const onTabKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const i = TAB_IDS.indexOf(active);
    const forward = ar ? "ArrowLeft" : "ArrowRight";
    const back = ar ? "ArrowRight" : "ArrowLeft";
    let next = -1;
    if (event.key === forward) next = (i + 1) % TAB_IDS.length;
    else if (event.key === back) next = (i - 1 + TAB_IDS.length) % TAB_IDS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TAB_IDS.length - 1;
    if (next < 0) return;
    event.preventDefault();
    setActive(TAB_IDS[next]);
    tabRefs.current[next]?.focus();
  };

  // The panel canvas is the height of the tallest stage, measured with the six in
  // the document, so switching stage cannot change the page height. A constant
  // section height is what keeps the action bar in one place: the bar is sticky to
  // the foot of the viewport, and with the height fixed it never has cause to
  // release. Hidden panels are shown for the measure and put straight back inside
  // the same synchronous block, so nothing paints in between.
  useEffect(() => {
    const host = panelsRef.current;
    if (!host) return;
    const measure = () => {
      const all = Array.from(host.querySelectorAll<HTMLElement>("[role=tabpanel]"));
      const restore = all.map((panel) => panel.hidden);
      for (const panel of all) panel.hidden = false;
      void host.offsetHeight;
      const tallest = all.reduce((max, panel) => Math.max(max, panel.offsetHeight), 0);
      all.forEach((panel, index) => {
        panel.hidden = restore[index];
      });
      if (tallest > 0) setPanelLock(tallest);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [ar]);

  return (
    <section
      className={styles.svSection}
      data-lang={ar ? "ar" : "en"}
      aria-labelledby="solver-surface-title"
      style={
        {
          ...(panelLock ? { ["--sv-panel-lock"]: `${panelLock}px` } : {}),
          ["--sv-ground-image"]: `url("${GROUND_IMAGE}")`,
          ["--sv-read-image"]: `url("${READS_IMAGE}")`,
          ["--sv-block-image"]: `url("${GROUND_IMAGE}")`,
        } as React.CSSProperties
      }
    >
      <div className={styles.svGround} aria-hidden="true" />
      <div className={styles.svShell}>
        <div className={styles.svHead}>
          <div className={styles.svRule} aria-hidden="true" />
          <p className={styles.svKicker}>{copy.kicker}</p>
          <h2 id="solver-surface-title" className={styles.svTitle}>{copy.title}</h2>
          <p className={styles.svLede}>{copy.lede}</p>
        </div>

        <div
          className={styles.svTabs}
          role="tablist"
          aria-labelledby="solver-surface-title"
          onKeyDown={onTabKey}
        >
          {panels.map((panel, i) => (
            <button
              key={panel.id}
              type="button"
              role="tab"
              id={`sv-tab-${panel.id}`}
              aria-selected={active === panel.id}
              aria-controls={`sv-panel-${panel.id}`}
              tabIndex={active === panel.id ? 0 : -1}
              className={styles.svTab}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              onClick={() => setActive(panel.id)}
            >
              <span className={styles.svTabN}>{panel.n}</span>
              <span className={styles.svTabName}>{panel.name}</span>
            </button>
          ))}
        </div>

        <div className={styles.svPanels} ref={panelsRef}>
          {panels.map((panel) => {
            const content = (
              <>
                <p className={styles.svSay}>{panel.say}</p>
                {panel.body}
              </>
            );
            return (
              <div
                key={panel.id}
                role="tabpanel"
                id={`sv-panel-${panel.id}`}
                aria-labelledby={`sv-tab-${panel.id}`}
                hidden={active !== panel.id}
                className={styles.svPanel}
              >
                {still ? (
                  <div className={styles.svPanelInner}>{content}</div>
                ) : (
                  <motion.div
                    className={styles.svPanelInner}
                    key={active === panel.id ? panel.id : `${panel.id}-rest`}
                    initial={{ y: active === panel.id ? PANEL_RISE : 0 }}
                    animate={{ y: 0 }}
                    transition={SPRING}
                  >
                    {content}
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.svCtaBar}>
        <div className={styles.svCtaBarInner}>
          <p className={styles.svClose}>{copy.close}</p>
          <Link href="/register" className={styles.svCta}>{copy.cta} <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
  );
}

// The record types the six counts above do not already cover, written out so the
// total on the surface is the run's own 124 and nothing has to be taken on trust.
const REST_RECORD_LABELS: Record<string, { en: string; ar: string }> = {
  sku: { en: "item records", ar: "سجلات أصناف" },
  approval: { en: "approvals", ar: "موافقات" },
  supplier_score: { en: "supplier scores", ar: "تقييمات موردين" },
  funder: { en: "funder record", ar: "سجل ممول" },
  horizon: { en: "horizon", ar: "أفق زمني" },
  hotel: { en: "hotel record", ar: "سجل فندق" },
};

function restRecords(lang: "en" | "ar") {
  const covered = ["demand", "offer", "offer_tier", "inventory", "supplier", "budget"];
  return RECORD_BREAKDOWN.filter((row) => !covered.includes(row.type))
    .map((row) => `${row.count} ${REST_RECORD_LABELS[row.type]?.[lang] ?? row.type}`)
    .join(lang === "ar" ? "، " : ", ");
}

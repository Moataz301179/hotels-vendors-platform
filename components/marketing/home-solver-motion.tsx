"use client";

/**
 * The solver, operable.
 *
 * One requirement goes to every supplier on the same list. The visitor changes
 * the requirement here: quantity per line, the budget, and the minimum quantity
 * per line. The plan recomputes from the recorded engine run behind this page
 * (solver-demo-run): awarded unit prices and suppliers per line, stock minimums
 * from the recorded request, budget checked against the plan total.
 * Nothing is claimed beyond what the inputs produce: no savings figure, no
 * live-engine claim, no status label.
 */

import { useRef, useState, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { CinemaPlate } from "./cinema-plate";

import { SOLVER_DEMO_RUN } from "./solver-demo-run";
// The published certificate, read at build time so the figures on the page and
// the figures a visitor can fetch are the same numbers, never hand-copied.
import solverProof from "../../public/proof/solver-demo-run.json";
import styles from "./home-solver-motion.module.css";

type Locale = "en" | "ar";

const COPY = {
  en: {
    title: "The plan comes back inside your budget, your stock and your delivery date.",
    line: "One requirement goes to every supplier on the same list. The solver returns one plan that meets the budget, the stock minimum and the delivery window.",
    beats: ["The requirement", "Every supplier quote", "One plan"],
    stages: ["Requirement", "Stock data", "Supplier quotes", "Checks", "Awarded plan"],
    stagesLabel: "Solver stages",
    annotations: [
      "You send one list: every line, its quantity and its delivery date.",
      "The solver reads what you already hold, line by line, against each stock minimum.",
      "Every approved supplier prices the same list, line by line.",
      "Each quoted line is checked against your stock minimum, the budget and the delivery window.",
      "One plan comes back: every line covered, inside budget, ready for approval.",
    ],
    stageTitlesAnn: "Stage announcement",
    play: "Play",
    pause: "Pause",
    step: "Step forward",
    finalAnnounce: (total: string, within: boolean) =>
      within
        ? `Awarded plan total ${total} Egyptian pounds. Within budget.`
        : `Awarded plan total ${total} Egyptian pounds. Over budget.`,
    stageTitles: ["The requirement", "Stock and par levels", "Supplier quotes", "Checks", "Awarded plan"],
    opening: "Opening stock",
    linesCount: (count: number) => `${count} lines in the plan.`,
    beatLines: [
      "Each line with its quantity and delivery date.",
      "Every approved supplier quotes on the same list.",
      "Every line meets the stock minimum and the budget, and all checks pass.",
    ],
    cols: ["Requested item", "Quantity", "Unit quoted", "Line total", "Supplier", "Stock minimum"],
    budget: "Budget (EGP)",
    floor: "Minimum quantity per line",
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    planTotal: "Plan total",
    withinBudget: "Within budget",
    overBudget: (amount: string) => `Over budget by EGP ${amount}`,
    meetsMin: "Meets the stock minimum",
    belowMin: "Below the stock minimum",
    allMeet: "Every line meets the stock minimum.",
    someBelow: (count: number) => `${count} ${count === 1 ? "line" : "lines"} below the stock minimum.`,
    reset: "Reset",
    createAccount: "Create account",
    capUnder: (amount: string) => `${amount} EGP under the budget cap`,
    capOver: (amount: string) => `${amount} EGP over the budget cap`,
    meetsSummary: (meets: number, total: number) => `${meets} of ${total} lines above the stock minimum`,
    planSummary: (suppliers: number) => `One plan across ${suppliers} awarded suppliers`,
    revealBtn: "Show what the solver did",
    hideBtn: "Hide solver result",
    revealHint: "The numbers below are this table's own totals, not separate claims.",
    revealCap: (amount: string, budget: string) => `Plan total is ${amount} EGP, leaving ${amount} EGP of the ${budget} EGP budget unused`,
    revealMin: (meets: number, total: number) => `${meets} of the ${total} lines in this plan clear their stock minimum`,
    revealSup: (suppliers: number) => `This plan awards across ${suppliers} supplier${suppliers === 1 ? "" : "s"} instead of every qualified one`,
    presetsLabel: "Request presets",
    presets: [
      {
        label: "Weekly F&B restock",
        note: "Food and beverage at the recorded quantities, linen topped up to its stock minimum.",
      },
      {
        label: "Housekeeping linen order",
        note: "Linen at the recorded quantities, food topped up to its stock minimum.",
      },
      {
        label: "Banquet surge",
        note: "Food and beverage increased by half for a banquet; linen unchanged.",
      },
    ],
    presetNote: "A preset changes quantities only. Unit prices and supplier awards stay the recorded engine run.",
    provenanceLabel: "How the plan is produced",
    provenanceText:
      "The engine is given a bounded pool and nothing else: products, demand per period, opening stock, par minimums, storage ceilings, every supplier offer and tier, and the budget. It returns the cheapest plan that satisfies all of them — proved optimal, not estimated. The certificate recomputes the objective independently, so the result can be checked rather than trusted.",
    provenancePool: "The pool this run was given",
    factRecords: "records admitted",
    factOffers: "supplier offers",
    factTiers: "price tiers",
    factChecks: "constraints checked",
    factGap: "optimality gap",
    provenanceLink: "Read the certificate",
  },
  ar: {
    title: "تعود الخطة ضمن ميزانيتك ومخزونك وموعد تسليمك.",
    line: "يصل متطلب واحد إلى كل مورد على القائمة نفسها. ويعيد المحرك خطة واحدة تستوفي الميزانية والحد الأدنى للمخزون ونافذة التسليم.",
    beats: ["المتطلب", "عرض كل مورد", "خطة واحدة"],
    stages: ["المتطلب", "بيانات المخزون", "عروض الموردين", "الفحوص", "الخطة المعتمدة"],
    stagesLabel: "مراحل المحرك",
    annotations: [
      "ترسل قائمة واحدة: كل بند وكميته وموعد تسليمه.",
      "يقرأ المحرك ما لديك الآن، بنداً ببند، مقابل الحد الأدنى للمخزون لكل بند.",
      "كل مورد معتمد يسعّر القائمة نفسها، بنداً ببند.",
      "يُفحص كل بند معروض مقابل الحد الأدنى للمخزون والميزانية ونافذة التسليم.",
      "تعود خطة واحدة: كل البنود مغطاة، ضمن الميزانية، جاهزة للاعتماد.",
    ],
    stageTitlesAnn: "إعلان المرحلة",
    play: "تشغيل",
    pause: "إيقاف مؤقت",
    step: "خطوة إلى الأمام",
    finalAnnounce: (total: string, within: boolean) =>
      within
        ? `إجمالي الخطة المعتمدة ${total} جنيه. ضمن الميزانية.`
        : `إجمالي الخطة المعتمدة ${total} جنيه. تجاوز الميزانية.`,
    stageTitles: ["المتطلب", "المخزون وحدود المخزون", "عروض الموردين", "الفحوص", "الخطة المعتمدة"],
    opening: "المخزون الافتتاحي",
    linesCount: (count: number) => `${count} بنود في الخطة.`,
    beatLines: [
      "كل بند بكميته وموعد تسليمه.",
      "كل مورد معتمد يعرض على القائمة نفسها.",
      "كل بند يستوفي الحد الأدنى للمخزون والميزانية، وتنجح كل الفحوص.",
    ],
    cols: ["البند المطلوب", "الكمية", "سعر الوحدة المعروض", "إجمالي البند", "المورد", "الحد الأدنى للمخزون"],
    budget: "الميزانية (جنيه)",
    floor: "الحد الأدنى للكمية لكل بند",
    decrease: "إنقاص الكمية",
    increase: "زيادة الكمية",
    planTotal: "إجمالي الخطة",
    withinBudget: "ضمن الميزانية",
    overBudget: (amount: string) => `تجاوز الميزانية بمبلغ ${amount} جنيه`,
    meetsMin: "يستوفي الحد الأدنى للمخزون",
    belowMin: "دون الحد الأدنى للمخزون",
    allMeet: "كل البنود تستوفي الحد الأدنى للمخزون.",
    someBelow: (count: number) => `${count} من البنود دون الحد الأدنى للمخزون.`,
    reset: "إعادة تعيين",
    createAccount: "إنشاء حساب",
    capUnder: (amount: string) => `${amount} جنيه أقل من سقف الميزانية`,
    capOver: (amount: string) => `${amount} جنيه أعلى من سقف الميزانية`,
    meetsSummary: (meets: number, total: number) => `${meets} من ${total} بنود فوق الحد الأدنى للمخزون`,
    planSummary: (suppliers: number) => `خطة واحدة عبر ${suppliers} من الموردين المُرسّى عليهم`,
    revealBtn: "اعرض ما فعله المحرك",
    hideBtn: "إخفاء نتيجة المحرك",
    revealHint: "الأرقام أدناه هي إجماليات هذا الجدول نفسه، لا ادعاءات منفصلة.",
    revealCap: (amount: string, budget: string) => `إجمالي الخطة هو ${amount} جنيه، ولا يزال ${amount} جنيه من ميزانية ${budget} جنيه غير مستخدم`,
    revealMin: (meets: number, total: number) => `${meets} من ${total} بنود في هذه الخطة تجاوزت حدها الأدنى للمخزون`,
    revealSup: (suppliers: number) => `تُرسّى هذه الخطة عبر ${suppliers} من الموردين بدلاً من كل مورد مؤهل`,
    presetsLabel: "إعدادات مسبقة للطلب",
    presets: [
      {
        label: "تعبئة أسبوعية للأغذية والمشروبات",
        note: "الأغذية والمشروبات بالكميات المسجّلة، والبياضات إلى الحد الأدنى للمخزون.",
      },
      {
        label: "طلب بياضات التدبير المنزلي",
        note: "البياضات بالكميات المسجّلة، والأغذية إلى الحد الأدنى للمخزون.",
      },
      {
        label: "ذروة حفل كبير",
        note: "الأغذية والمشروبات بزيادة النصف لحفل كبير، والبياضات دون تغيير.",
      },
    ],
    presetNote: "الإعداد المسبق يغيّر الكميات فقط. أسعار الوحدات وترسيات الموردين من التشغيل المسجّل.",
    provenanceLabel: "كيف تُنتج الخطة",
    provenanceText:
      "تُعطى الأداة مجموعة محدودة لا أكثر: الأصناف، والطلب لكل فترة، والمخزون الافتتاحي، والحد الأدنى للمخزون، وسقف التخزين، وكل عروض الموردين وشرائح الأسعار، والميزانية. وتعيد أرخص خطة تستوفي كل ذلك — مُثبتة الأمثلية لا مُقدّرة. تعيد الشهادة حساب الهدف بشكل مستقل، فيمكن التحقق من النتيجة بدل الثقة بها.",
    provenancePool: "المجموعة التي أُعطيت لهذا التشغيل",
    factRecords: "سجلًا مقبولًا",
    factOffers: "عرض مورد",
    factTiers: "شريحة سعرية",
    factChecks: "قيدًا مفحوصًا",
    factGap: "فجوة الأمثلية",
    provenanceLink: "اطّلع على الشهادة",
  },
} as const;

const LINES = SOLVER_DEMO_RUN.allocation.map((line) => {
  const request = SOLVER_DEMO_RUN.request.find((item) => item.sku === line.sku);
  return {
    sku: line.sku,
    nameEn: line.nameEn,
    nameAr: request?.nameAr ?? line.nameEn,
    qty0: line.qty,
    unit: Number(line.unit_price_egp),
    supplier: String.fromCharCode(65 + Number(line.supplier_ref.slice(-1))),
    parMin: request?.parMin ?? 1,
    opening: request?.opening ?? 0,
  };
});

const DEFAULT_BUDGET = Number(SOLVER_DEMO_RUN.objectiveEgp);
const DEFAULT_FLOOR = 1;

const initialQuantities = () =>
  Object.fromEntries(LINES.map((line) => [line.sku, line.qty0]));

const isFood = (sku: string) => sku.startsWith("FNB-");

type PresetId = "weekly" | "linen" | "banquet";

/* A preset rebuilds the request from the same recorded run: a line is its
   recorded quantity, its stock minimum, or the recorded quantity plus half.
   Prices, suppliers and awards are never touched, so no preset can invent a
   quote the engine did not make. */
const PRESET_QUANTITIES: Record<PresetId, Record<string, number>> = {
  weekly: Object.fromEntries(
    LINES.map((line) => [line.sku, isFood(line.sku) ? line.qty0 : line.parMin]),
  ),
  linen: Object.fromEntries(
    LINES.map((line) => [line.sku, isFood(line.sku) ? line.parMin : line.qty0]),
  ),
  banquet: Object.fromEntries(
    LINES.map((line) => [
      line.sku,
      isFood(line.sku) ? Math.round(line.qty0 * 1.5) : line.qty0,
    ]),
  ),
};

const PRESET_IDS: PresetId[] = ["weekly", "linen", "banquet"];

const money = (value: number) =>
  value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function HomeSolverMotion({
  locale = "en",
}: {
  locale?: Locale;
  progress?: number;
}) {
  const t = COPY[locale];
  const reduce = useReducedMotion();
  const [quantities, setQuantities] = useState<Record<string, number>>(initialQuantities);
  const [budget, setBudget] = useState(String(DEFAULT_BUDGET));
  const [floor, setFloor] = useState(DEFAULT_FLOOR);
  const [stage, setStage] = useState(0);

  const budgetValue = Number(budget) || 0;
  const rows = LINES.map((line) => {
    const qty = quantities[line.sku] ?? line.qty0;
    const minimum = Math.max(line.parMin, floor);
    return { ...line, qty, minimum, total: qty * line.unit, meets: qty >= minimum };
  });
  const planTotal = rows.reduce((sum, row) => sum + row.total, 0);
  const overBy = planTotal - budgetValue;
  const belowCount = rows.filter((row) => !row.meets).length;
  const activePreset = PRESET_IDS.find((id) =>
    LINES.every(
      (line) =>
        (quantities[line.sku] ?? line.qty0) === PRESET_QUANTITIES[id][line.sku],
    ),
  );

  const setQty = (sku: string, value: number) =>
    setQuantities((current) => ({
      ...current,
      [sku]: Number.isFinite(value) ? Math.max(0, Math.min(999, Math.trunc(value))) : 0,
    }));

  const [playing, setPlaying] = useState(false);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    if (!playing) return;
    if (stage >= 4) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStage((current) => Math.min(4, current + 1)), 2100);
    return () => window.clearTimeout(id);
  }, [playing, stage]);

  const togglePlay = () => {
    if (!playing && stage >= 4) setStage(0);
    setPlaying((current) => !current);
  };
  const stepForward = () => {
    setPlaying(false);
    setStage((current) => Math.min(4, current + 1));
  };
  const handleStage = (index: number) => {
    setPlaying(false);
    setStage(index);
  };

  const [displayedTotal, setDisplayedTotal] = useState(planTotal);
  const landedRef = useRef(false);

  /* The one authored moment: on landing on the awarded stage, the total counts
     once from the pre-award objective to the awarded figure, 320ms ease-out.
     Reduced motion shows the final figure at once. Nothing else animates. */
  useEffect(() => {
    if (stage !== 4) {
      landedRef.current = false;
      setDisplayedTotal(planTotal);
      setAnnounce("");
      return;
    }
    if (landedRef.current) {
      setDisplayedTotal(planTotal);
      setAnnounce(t.finalAnnounce(money(planTotal), planTotal <= budgetValue));
      return;
    }
    landedRef.current = true;
    const target = planTotal;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayedTotal(target);
      setAnnounce(t.finalAnnounce(money(target), target <= budgetValue));
      return;
    }
    const from = Number(SOLVER_DEMO_RUN.objectiveEgp);
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1200);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayedTotal(from + (target - from) * eased);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setAnnounce(t.finalAnnounce(money(target), target <= budgetValue));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, planTotal]);

  const reset = () => {
    setQuantities(initialQuantities());
    setBudget(String(DEFAULT_BUDGET));
    setFloor(DEFAULT_FLOOR);
    setStage(0);
  };

  const underCap = DEFAULT_BUDGET - planTotal;
  const meetsCount = rows.filter((row) => row.meets).length;
  const awardedSuppliers = new Set(rows.map((row) => row.supplier)).size;
  const [revealSummary, setRevealSummary] = useState(false);

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-labelledby="solver-motion-title"
    >
      <div className={styles.shell}>
        <div className={styles.revealBand}>
          <button
            type="button"
            className={styles.revealBtn}
            aria-expanded={revealSummary}
            onClick={() => setRevealSummary((v) => !v)}
          >
            {revealSummary ? t.hideBtn : t.revealBtn}
          </button>
          {revealSummary ? (
            <div className={styles.summaryReveal} aria-label={t.stagesLabel}>
              <p className={styles.revealHintRow}>{t.revealHint}</p>
              <span>{t.revealCap(money(underCap), money(DEFAULT_BUDGET))}</span>
              <span>{t.revealMin(meetsCount, rows.length)}</span>
              <span>{t.revealSup(awardedSuppliers)}</span>
            </div>
          ) : null}
        </div>
        <div className={styles.headBlock}>
          <h2 id="solver-motion-title" className={styles.title}>
            {t.title}
          </h2>
          <p className={styles.line}>{t.line}</p>
        </div>
        <div className={styles.copy}>
          <p className={styles.annotationLive} aria-live="polite" aria-atomic="true">
            {t.annotations[stage]}
          </p>
          <ol className={styles.annotationsAll}>
            {t.annotations.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
          <CinemaPlate src="/solver-decision.jpg" sizes="(max-width: 900px) 100vw, 420px" className={styles.plate} />
        </div>

        <div className={styles.board} data-stage={stage}>
          <div className={styles.stageTitleWrap}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.h3
                key={stage}
                className={styles.stageTitle}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: reduce ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                {t.stageTitles[stage]}
              </motion.h3>
            </AnimatePresence>
          </div>
          <div className={styles.stages} role="group" aria-label={t.stagesLabel}>
            {t.stages.map((label, index) => (
              <button key={label} type="button" className={styles.stageBtn} aria-pressed={stage === index} data-on={stage === index ? "1" : "0"} onClick={() => handleStage(index)}>
                {index < stage ? "✓ " : ""}{label}
              </button>
            ))}
          </div>
          <div className={styles.controls}>
            <button type="button" className={styles.transportBtn} onClick={togglePlay} aria-pressed={playing}>
              {playing ? t.pause : t.play}
            </button>
            <button type="button" className={styles.transportBtn} onClick={stepForward} disabled={stage >= 4}>
              {t.step}
            </button>
            <label className={styles.field}>
              <span>{t.budget}</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="100"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
              />
            </label>
            <label className={styles.field}>
              <span>{t.floor}</span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={floor}
                onChange={(event) =>
                  setFloor(Math.max(0, Math.min(999, Number(event.target.value) || 0)))
                }
              />
            </label>
            <button type="button" className={styles.reset} onClick={reset}>
              {t.reset}
            </button>
          </div>

          <div className={styles.presets} role="group" aria-label={t.presetsLabel}>
            {PRESET_IDS.map((id, index) => (
              <button
                key={id}
                type="button"
                className={styles.presetBtn}
                aria-pressed={activePreset === id}
                data-on={activePreset === id ? "1" : "0"}
                title={t.presets[index].note}
                onClick={() => setQuantities({ ...PRESET_QUANTITIES[id] })}
              >
                {t.presets[index].label}
              </button>
            ))}
          </div>
          <p className={styles.presetNote}>{t.presetNote}</p>

          <div className={styles.headRow} aria-hidden="true">
            <span>{t.cols[0]}</span>
            <span>{t.cols[1]}</span>
            <span>{t.cols[2]}</span>
            <span>{t.cols[3]}</span>
            <span>{t.cols[4]}</span>
            <span>{t.cols[5]}</span>
          </div>

          <div className={styles.rows} key={stage}>
            {rows.map((row) => {
              const name = locale === "ar" ? row.nameAr : row.nameEn;
              return (
                <div className={styles.row} key={row.sku}>
                  <span className={styles.cellItem}>{name}<span className={styles.cellOpening}>{t.opening} {row.opening} · {t.cols[5]} {row.parMin}</span></span>
                  <span className={styles.stepper}>
                    <button
                      type="button"
                      aria-label={`${t.decrease} ${name}`}
                      onClick={() => setQty(row.sku, row.qty - 1)}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="999"
                      aria-label={`${t.cols[1]} ${name}`}
                      value={row.qty}
                      onChange={(event) => setQty(row.sku, Number(event.target.value))}
                    />
                    <button
                      type="button"
                      aria-label={`${t.increase} ${name}`}
                      onClick={() => setQty(row.sku, row.qty + 1)}
                    >
                      +
                    </button>
                  </span>
                  <span className={styles.cellUnit}>{money(row.unit)}</span>
                  <span className={styles.cellTotal}>{money(row.total)}</span>
                  <span className={styles.cellSupplier}>
                    <span className={styles.supplierLabel}>{t.cols[4]}</span>{" "}
                    {row.supplier}
                  </span>
                  <span className={styles.cellStatus} data-ok={row.meets ? "1" : "0"}>
                    <span aria-hidden="true">{row.meets ? "✓" : "✕"}</span>{" "}
                    {row.meets ? t.meetsMin : t.belowMin}
                  </span>
                </div>
              );
            })}
          </div>

          <div className={styles.foot}>
            <div className={styles.totalBlock}>
              <span className={styles.footLabel}>{t.planTotal}</span>
              <span className={styles.totalValue} aria-hidden="true">{money(displayedTotal)}</span>
            </div>
            <div className={styles.statusBlock} aria-live="polite">
              <p data-ok={overBy <= 0 ? "1" : "0"}>
                {overBy <= 0 ? t.withinBudget : t.overBudget(money(overBy))}
              </p>
              <p data-ok={belowCount === 0 ? "1" : "0"}>
                {belowCount === 0 ? t.allMeet : t.someBelow(belowCount)}
              </p>
              <p>{t.linesCount(rows.length)}</p>
            </div>
            <Link className={styles.create} href="/register?type=hotel">
              {t.createAccount}
            </Link>
          </div>

          {/* Credibility, not decoration: the figure above is only meaningful if
              a reader can check where it came from. The certificate is served
              as a public JSON file so it can be fetched and inspected. */}
          <div className={styles.provenance}>
            <span className={styles.provenanceLabel}>{t.provenanceLabel}</span>
            <p>{t.provenanceText}</p>
            <div className={styles.provenanceFacts} aria-label={t.provenancePool}>
              <span><strong>{solverProof.counts.input}</strong> {t.factRecords}</span>
              <span><strong>{solverProof.offerCount}</strong> {t.factOffers}</span>
              <span><strong>{solverProof.tierCount}</strong> {t.factTiers}</span>
              <span><strong>{solverProof.checks}</strong> {t.factChecks}</span>
              <span><strong>{solverProof.certificate.gap}</strong> {t.factGap}</span>
            </div>
            <a className="hv-inline-link" href="/proof/solver-demo-run.json" target="_blank" rel="noreferrer">
              {t.provenanceLink} →
            </a>
          </div>
          <span className={styles.srOnly} aria-live="polite">{announce}</span>
        </div>
      </div>
    </section>
  );
}

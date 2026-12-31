"use client";

/**
 * Section 6 of the homepage: the five advantage panels.
 *
 * Rebuilt to the copy lane's 07:40 rewrite. One idea per panel, carried by the
 * visual rather than by a table: the delivered total decides the offer, the
 * delta against the contract decides the price, three documents decide the
 * payment, three checks decide the ETA, three attachments decide the funding.
 *
 * Numbers are the copy lane's own. Nothing is added to them.
 *
 * Panel 06 is not in this file yet. It is the export screen: one approved
 * order leaving as a single file with cost code, department, supplier, VAT
 * split and ETA UUID, CSV and XLSX. The export is a build item on the VPS
 * lane; panel 06 is built to that build's real field list once it lands, so
 * nothing here claims a screen before the field list exists.
 *
 * To add it: push a sixth screen onto `screens` and a sixth entry onto
 * `panels`. The section takes as many as it is given.
 *
 * Locale is a prop so the Arabic page is a real RTL layout, not a runtime flip.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

import { CinemaPlate } from "./cinema-plate";
import { EditorialReveal } from "./motion-primitives";
import styles from "./home-advantage-panels.module.css";

type GovernanceDemoProps = {
  titleParts: string[];
  partSteps: number[];
  cellSteps: number[];
  stepLabels: string[];
  stepDurations: number[];
  locale: Locale;
  children: (revealedCells: number) => ReactNode;
};

/* The headline and the four proof cards arrive one piece at a time, in step
   with the control they describe. Reduced motion and JS-off see the complete
   block immediately; the animated run is strictly an enhancement. */
function GovernanceDemo({
  titleParts,
  partSteps,
  cellSteps,
  stepLabels,
  stepDurations,
  locale,
  children,
}: GovernanceDemoProps) {
  const maxStep = partSteps.length;
  const reduce = useReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const inView = useInView(host, { amount: 0.12 });
  const [step, setStep] = useState(maxStep);
  const [playing, setPlaying] = useState(true);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (reduce) return;
    setStep(0);
    setPlaying(true);
    setTouched(false);
  }, [reduce]);

  useEffect(() => {
    if (reduce || !inView || !playing || touched || step >= maxStep) return;
    const id = window.setTimeout(
      () => setStep((s) => Math.min(maxStep, s + 1)),
      stepDurations[Math.min(step, stepDurations.length - 1)],
    );
    return () => window.clearTimeout(id);
  }, [reduce, inView, playing, touched, step, maxStep, stepDurations]);

  const revealedCells = reduce ? cellSteps.length : cellSteps.filter((s) => s <= step).length;
  const status = locale === "ar"
    ? `الخطوة ${Math.min(step + 1, stepLabels.length)} من ${stepLabels.length}: ${stepLabels[Math.min(step, stepLabels.length - 1)]}`
    : `Step ${Math.min(step + 1, stepLabels.length)} of ${stepLabels.length}: ${stepLabels[Math.min(step, stepLabels.length - 1)]}`;
  const replayLabel = locale === "ar" ? "إعادة العرض" : "Replay demo";
  const pauseLabel = locale === "ar" ? "إيقاف مؤقت" : "Pause";
  const resumeLabel = locale === "ar" ? "استئناف" : "Resume";

  return (
    <div className={styles.demo} ref={host}>
      <div className={styles.demoHeader}>
        <h2 className={styles.gridTitle}>
          {titleParts.map((part, i) => (
            <motion.span
              key={part}
              className={styles.titlePart}
              data-on={reduce || step >= partSteps[i] ? "1" : "0"}
              initial={false}
              animate={reduce ? undefined : {
                opacity: step >= partSteps[i] ? 1 : 0.16,
                y: step >= partSteps[i] ? 0 : 10,
              }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              {part}
            </motion.span>
          ))}
        </h2>
        <div className={styles.demoControls} role="group" aria-label={locale === "ar" ? "خطوات العرض" : "Demo steps"}>
          {stepLabels.map((label, i) => (
            <button
              type="button"
              key={label}
              className={styles.demoStepBtn}
              data-on={step >= i ? "1" : "0"}
              aria-pressed={step === i}
              onClick={() => { setTouched(true); setPlaying(false); setStep(i); }}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className={styles.demoStepBtn}
            onClick={() => { setTouched(false); setPlaying(true); setStep(0); }}
          >
            {replayLabel}
          </button>
          <button
            type="button"
            className={styles.demoStepBtn}
            aria-pressed={!playing}
            onClick={() => { setTouched(true); setPlaying((v) => !v); }}
          >
            {playing ? pauseLabel : resumeLabel}
          </button>
        </div>
      </div>
      <motion.div
        className={styles.demoRail}
        aria-hidden="true"
        initial={false}
        animate={{ scaleX: reduce ? 1 : (step + 1) / (maxStep + 1) }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      />
      <p className={styles.demoStatus} aria-live="polite">{reduce ? "" : status}</p>
      <div className={styles.govGrid}>{children(revealedCells)}</div>
    </div>
  );
}

type Locale = "en" | "ar";

function Check() {
  return (
    <svg className={styles.check} width="13" height="13" viewBox="0 0 13 13" aria-hidden="true" focusable="false">
      <path d="M2 7.2 5 10l6-6.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

type Panel = {
  number: string;
  h3: string;
  line: string;
};

const COPY = {
  en: {
    panels: [
      {
        number: "01",
        h3: "Same list to every supplier, so the prices compare.",
        line: "One requirement goes to every supplier, and every offer prices it, so no supplier quotes a different specification.",
      },
      {
        number: "02",
        h3: "The price is checked before you approve it.",
        line: "Each line is shown against the contract rate and the last price paid, before it goes to an approver.",
      },
      {
        number: "03",
        h3: "You pay only for what arrived.",
        line: "Each invoice line is checked against your order and the goods receipt. Anything short is held from payment until it is resolved.",
      },
      {
        number: "04",
        h3: "The receipt and the ETA invoice are matched before you pay.",
        line: "The invoice UUID and both tax numbers are compared with the record, and any mismatch is resolved before settlement.",
      },
      {
        number: "05",
        h3: "A funder pays against that record, so your cash stays in the hotel.",
        line: "The order, the receipt and the e-invoice are attached to the request, so the funder decides on the documents.",
      },
    ] as Panel[],

    offers: {
      requirement: [
        "Canned tomatoes 24×400g",
        "Tuna in oil 1.88kg",
        "Canola oil 5L",
        "Mayonnaise 3kg",
        "Bouillon cubes",
      ],
      columns: { goods: "Goods", delivery: "Delivery", delivered: "Delivered" },
      awarded: "Awarded",
      rows: [
        { supplier: "Supplier A", goods: "10,620.00", delivery: "120.00", delivered: "10,740.00", state: "awarded" },
        { supplier: "Supplier B", goods: "10,480.00", delivery: "340.00", delivered: "10,820.00", state: "lowest" },
        { supplier: "Supplier C", goods: "10,750.00", delivery: "260.00", delivered: "11,010.00", state: "plain" },
      ],
      lowestLabel: "Lowest goods line, lost on delivery",
    },

    cost: {
      item: "Heinz Classic Mayonnaise 3kg",
      meta: "6 jars · EGP per jar",
      contract: { label: "Contract rate", value: "375.00" },
      quoted: { label: "Quoted", value: "387.00" },
      delta: "+ EGP 72.00",
      deltaLabel: "12.00 a jar on 6 jars, flagged before approval",
    },

    matching: {
      documents: ["INV-2481", "PO-2481", "GRN-0412"],
      columns: ["Invoice", "Order", "Receipt"],
      rows: [
        { item: "Canned tomatoes 24×400g", qty: ["5", "5", "5"], state: "released", note: "Released" },
        { item: "Tuna in oil 1.88kg", qty: ["14", "12", "12"], state: "held", note: "2 cans held" },
        { item: "Mayonnaise 3kg", qty: ["6", "6", "6"], state: "released", note: "Released" },
      ],
      foot: "EGP 370.00 of this invoice is held until the two cans are resolved.",
      explain: "Ordered, received, then invoiced. On every line, the three quantities must agree before that line is released for payment.",
      summary: "Released: tomatoes and mayonnaise. Held: tuna, two cans short.",
      toggle: { label: "Shortage state", held: "Held", resolved: "Resolved" },
      releasedNote: "Released",
      footResolved:
        "Nothing is held. The credit note brings the invoice back to the receipt, and the line is released.",
      summaryResolved: "Released: all three lines. Nothing held.",
    },

    eta: {
      invoice: "INV-2481",
      supplier: "Nile Linen Co.",
      buyer: "Hurghada Resort",
      checks: ["UUID matched", "Supplier tax number matched", "Buyer tax number matched"],
      cleared: "Cleared for settlement",
      toggle: { label: "Comparison state", matched: "Matched", mismatch: "Mismatch" },
      mismatchChecks: ["UUID matched", "Supplier tax number matched", "Buyer tax number does not match"],
      mismatchState: "Held until the buyer tax number is corrected.",
    },

    funding: {
      invoice: "INV-2481",
      amount: "10,990.00",
      attached: ["Order", "Receipt", "E-invoice"],
      attachedLabel: "attached",
      unit: "EGP",
      decision: "Decision with the funder",
    },
  },
  /* The copy lane's Arabic, verbatim. Long "·" lines are laid out into the
     same slots as the English: the separator the copy uses between label and
     value is the layout's own column break, so nothing is reworded. */
  ar: {
    panels: [
      {
        number: "01",
        h3: "كل مورد يسعّر المتطلب نفسه.",
        line: "يُرسل متطلب واحد إلى كل الموردين، ويسعّره كل عرض، فلا يقدّم أي مورد مواصفة مختلفة.",
      },
      {
        number: "02",
        h3: "يُفحص السعر قبل أن تعتمده.",
        line: "يُعرض كل بند مقابل سعر العقد وآخر سعر مدفوع، قبل أن يصل إلى المعتمد.",
      },
      {
        number: "03",
        h3: "تدفع مقابل ما وصل.",
        line: "تُقارن الفاتورة بأمر الشراء ومحضر الاستلام، بنداً ببند، قبل الإفراج عنها.",
      },
      {
        number: "04",
        h3: "تُفحص الفاتورة مقابل ETA قبل السداد.",
        line: "يُقارن رقم الفاتورة UUID والرقمان الضريبيان بالسجل، ويُحل أي اختلاف قبل التسوية.",
      },
      {
        number: "05",
        h3: "يرى الممول المستندات المرتبطة بالفاتورة.",
        line: "تُرفق أوامر الشراء والاستلام والفاتورة الإلكترونية بالطلب، فيقرر الممول على المستندات.",
      },
    ],

    offers: {
      requirement: [
        "طماطم معلبة 24×400 جم",
        "تونة في الزيت 1.88 كجم",
        "زيت كانولا 5 لتر",
        "مايونيز 3 كجم",
        "مكعبات مرقة",
      ],
      columns: { goods: "بضاعة", delivery: "توصيل", delivered: "شامل التوصيل" },
      awarded: "مرسى",
      rows: [
        { supplier: "المورد أ", goods: "10,620.00", delivery: "120.00", delivered: "10,740.00", state: "awarded" },
        { supplier: "المورد ب", goods: "10,480.00", delivery: "340.00", delivered: "10,820.00", state: "lowest" },
        { supplier: "المورد ج", goods: "10,750.00", delivery: "260.00", delivered: "11,010.00", state: "plain" },
      ],
      lowestLabel: "الأرخص في البضاعة، وخسر بالتوصيل",
    },

    cost: {
      item: "مايونيز هاينز كلاسيك 3 كجم",
      meta: "6 برطمانات · جنيه للبرطمان",
      contract: { label: "سعر العقد", value: "375.00" },
      quoted: { label: "المعروض", value: "387.00" },
      delta: "72.00 جنيهاً",
      deltaLabel: "12.00 جنيهاً للبرطمان على 6 برطمانات · يُبلَّغ قبل الاعتماد",
    },

    matching: {
      documents: ["INV-2481 مقابل PO-2481 وGRN-0412"],
      columns: ["مفوتر", "مطلوب", "مستلم"],
      rows: [
        { item: "طماطم معلبة 24×400 جم", qty: ["5", "5", "5"], state: "released", note: "مُفرج عنها" },
        { item: "تونة في الزيت 1.88 كجم", qty: ["14", "12", "12"], state: "held", note: "علبتان محتجزتان" },
        { item: "مايونيز 3 كجم", qty: ["6", "6", "6"], state: "released", note: "مُفرج عنها" },
      ],
      foot: "يبقى 370.00 جنيهاً من هذه الفاتورة محتجزاً حتى تُسوّى العلبتان.",
      explain: "طلب، ثم استلام، ثم فاتورة. يجب أن تتطابق الكميات الثلاث في كل بند قبل إفراج الدفع عن ذلك البند.",
      summary: "أُفرج عن الطماطم والمايونيز. وحُجزت التونة: علبتان ناقصتان.",
      toggle: { label: "حالة النقص", held: "محتجز", resolved: "مُسوّى" },
      releasedNote: "مُفرج عنها",
      footResolved: "لا شيء محتجز. يُعيد إشعار الدائن الفاتورة إلى المحضر، ويُفرج عن البند.",
      summaryResolved: "أُفرج عن البنود الثلاثة. لا شيء محتجز.",
    },

    eta: {
      invoice: "INV-2481",
      supplier: "شركة النيل للبياضات",
      buyer: "منتجع الغردقة",
      checks: ["رقم UUID مطابق في ETA", "الرقم الضريبي للمورد مطابق", "الرقم الضريبي للمشتري مطابق"],
      cleared: "مفرج عنها للتسوية",
      toggle: { label: "حالة المطابقة", matched: "مطابق", mismatch: "غير مطابق" },
      mismatchChecks: ["رقم UUID مطابق في ETA", "الرقم الضريبي للمورد مطابق", "الرقم الضريبي للمشتري غير مطابق"],
      mismatchState: "محتجز حتى يُصحَّح الرقم الضريبي للمشتري.",
    },

    funding: {
      invoice: "طلب تمويل · INV-2481",
      amount: "10,990.00",
      attached: [
        "أمر الشراء PO-2481 مرفق",
        "محضر الاستلام GRN-0412 مرفق",
        "الفاتورة الإلكترونية INV-2481 مرفقة",
      ],
      attachedLabel: "",
      unit: "جنيهاً",
      decision: "القرار عند الممول",
    },
  },
};

type Copy = typeof COPY.en;

function OffersScreen({ t }: { t: Copy["offers"] }) {
  return (
    <div className={styles.card}>
      <header className={styles.cardHead}>
        <div className={styles.docSet} aria-hidden="true">
          {t.requirement.map((item) => (
            <span className={styles.doc} key={item}>
              {item}
            </span>
          ))}
        </div>
      </header>
      <div className={styles.offerHead} aria-hidden="true">
        <span />
        <span>{t.columns.goods}</span>
        <span>{t.columns.delivery}</span>
        <span>{t.columns.delivered}</span>
      </div>
      <div className={styles.offerStack}>
        {t.rows.map((row) => (
          <div className={styles.offerRow} key={row.supplier} data-state={row.state}>
            <div className={styles.offerWho}>
              <span className={styles.offerName}>{row.supplier}</span>
              {row.state === "awarded" ? <span className={styles.offerState}>{t.awarded}</span> : null}
              {row.state === "lowest" ? <span className={styles.offerState}>{t.lowestLabel}</span> : null}
            </div>
            <span className={styles.offerGoods}>
              <i className={styles.mLabel}>{t.columns.goods}</i>
              {row.goods}
            </span>
            <span className={styles.offerDelivery}>
              <i className={styles.mLabel}>{t.columns.delivery}</i>
              {row.delivery}
            </span>
            <span className={styles.offerMoney}>
              <i className={styles.mLabel}>{t.columns.delivered}</i>
              <b>{row.delivered}</b>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CostScreen({ t }: { t: Copy["cost"] }) {
  return (
    <div className={styles.card}>
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{t.item}</span>
        <span className={styles.cardMeta}>{t.meta}</span>
      </header>
      <div className={styles.costRows}>
        <div className={styles.costRow}>
          <span className={styles.costLabel}>{t.contract.label}</span>
          <span className={styles.costValue}>{t.contract.value}</span>
        </div>
        <div className={styles.costRow} data-tone="flag">
          <span className={styles.costLabel}>{t.quoted.label}</span>
          <span className={styles.costValue}>{t.quoted.value}</span>
        </div>
      </div>
      <div className={styles.delta}>
        <b>{t.delta}</b>
        <span>{t.deltaLabel}</span>
      </div>
    </div>
  );
}

/* Mixed-direction line: isolate each Latin/number run so an Arabic conjunction
   written directly against an id ("\u0648GRN-0412") keeps a visible gap instead of
   fusing into one token. The copy string itself is untouched. */
const LATIN_RUN = /([A-Za-z0-9][A-Za-z0-9._/-]*)/g;

/* The mismatch mark. Glyph and weight carry the state, never colour alone. */
function Cross() {
  return (
    <svg className={styles.check} width="13" height="13" viewBox="0 0 13 13" aria-hidden="true" focusable="false">
      <path d="M3 3l7 7M10 3l-7 7" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function DocLabel({ text }: { text: string }) {
  return (
    <>
      {text.split(LATIN_RUN).map((part, index) =>
        index % 2 === 1 ? (
          <bdi className={styles.docLatin} key={index}>
            {part}
          </bdi>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

function MatchingScreen({ t }: { t: Copy["matching"] }) {
  const [resolved, setResolved] = useState(false);
  /* Resolving a short line is a credit note, not a new delivery: the invoice
     comes back to the quantity that was ordered and received, and the held
     amount goes to nothing. No figure is invented here — the resolved column
     is the order column that is already on the panel. */
  const rows = t.rows.map((row) =>
    resolved && row.state === "held"
      ? { ...row, qty: [row.qty[1], row.qty[1], row.qty[1]], state: "released", note: t.releasedNote }
      : row,
  );
  return (
    <div className={styles.card + " " + styles.matchCard} data-resolved={resolved ? "1" : "0"}>
      <header className={styles.cardHead}>
        <div className={styles.docSet} aria-hidden="true">
          {t.documents.map((doc) => (
            <span className={styles.doc} key={doc}>
              <DocLabel text={doc} />
            </span>
          ))}
        </div>
      </header>
      <p className={styles.cardExplain}>{t.explain}</p>
      <div className={styles.panelToggle} role="group" aria-label={t.toggle.label}>
        <button
          type="button"
          className={styles.toggleBtn}
          aria-pressed={!resolved}
          data-on={!resolved ? "1" : "0"}
          onClick={() => setResolved(false)}
        >
          {t.toggle.held}
        </button>
        <button
          type="button"
          className={styles.toggleBtn}
          aria-pressed={resolved}
          data-on={resolved ? "1" : "0"}
          onClick={() => setResolved(true)}
        >
          {t.toggle.resolved}
        </button>
      </div>
      <div className={styles.matchHead} aria-hidden="true">
        <span />
        {t.columns.map((column) => (
          <span key={column}>{column}</span>
        ))}
        <span />
      </div>
      {rows.map((row) => (
        <div className={styles.matchRow} key={row.item} data-state={row.state}>
          <span className={styles.matchItem}>{row.item}</span>
          {row.qty.map((q, index) => (
            <span
              className={styles.matchQty}
              key={`${row.item}-${index}`}
              data-mismatch={row.state === "held" && index === 0 ? "true" : undefined}
            >
              {q}
            </span>
          ))}
          <span className={styles.matchState}>{row.note}</span>
        </div>
      ))}
      <div className={styles.cardSummary} aria-live="polite">
        {resolved ? t.summaryResolved : t.summary}
      </div>
      <div className={styles.cardFoot} aria-live="polite">
        {resolved ? t.footResolved : t.foot}
      </div>
    </div>
  );
}

function EtaScreen({ t }: { t: Copy["eta"] }) {
  const [mismatch, setMismatch] = useState(false);
  /* The buyer tax number is the comparison that fails: the invoice UUID and the
     supplier number still agree with the record, so the mismatch is one field,
     not a broken document. No identifier is printed here — the panel names the
     three fields it compares and shows which one does not hold. */
  const checks = mismatch ? t.mismatchChecks : t.checks;
  return (
    <div className={styles.card} data-mismatch={mismatch ? "1" : "0"}>
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{t.invoice}</span>
        <span className={styles.cardMeta}>
          {t.supplier} · {t.buyer}
        </span>
      </header>
      <div className={styles.panelToggle} role="group" aria-label={t.toggle.label}>
        <button
          type="button"
          className={styles.toggleBtn}
          aria-pressed={!mismatch}
          data-on={!mismatch ? "1" : "0"}
          onClick={() => setMismatch(false)}
        >
          {t.toggle.matched}
        </button>
        <button
          type="button"
          className={styles.toggleBtn}
          aria-pressed={mismatch}
          data-on={mismatch ? "1" : "0"}
          onClick={() => setMismatch(true)}
        >
          {t.toggle.mismatch}
        </button>
      </div>
      <div className={styles.checkList}>
        {checks.map((check, index) => {
          const fails = mismatch && index === checks.length - 1;
          return (
            <div className={styles.checkRow} key={check} data-fail={fails ? "true" : "false"}>
              <span className={styles.checkMark}>{fails ? <Cross /> : <Check />}</span>
              <span>{check}</span>
            </div>
          );
        })}
      </div>
      <div className={styles.cardState} data-fail={mismatch ? "true" : "false"} aria-live="polite">
        {mismatch ? t.mismatchState : t.cleared}
      </div>
    </div>
  );
}

function FundingScreen({ t }: { t: Copy["funding"] }) {
  return (
    <div className={styles.card}>
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{t.invoice}</span>
        <span className={styles.cardMeta}>{t.unit}</span>
      </header>
      <div className={styles.fundingAmount}>{t.amount}</div>
      <div className={styles.attachRow}>
        {t.attached.map((doc) => (
          <span className={styles.attach} key={doc}>
            <Check />
            {doc}
          </span>
        ))}
        {t.attachedLabel ? <span className={styles.attachLabel}>{t.attachedLabel}</span> : null}
      </div>
      <div className={styles.cardState}>{t.decision}</div>
    </div>
  );
}

/* The deck alternates ground as it moves down the page. On each slide the card
   that carries the point sits on the opposite ground to the slide. */
const TONES = ["dark", "paper", "dark", "paper", "dark"] as const;

export function HomeAdvantagePanels({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const screens = [
    <OffersScreen key="offers" t={t.offers} />,
    <CostScreen key="cost" t={t.cost} />,
    <MatchingScreen key="matching" t={t.matching} />,
    <EtaScreen key="eta" t={t.eta} />,
  ];
  const titleParts = locale === "ar"
    ? ["ضوابط مدمجة", "لهامش الربح", "والاستلام", "والضرائب."]
    : ["Built-in", "margin,", "receiving,", "and tax controls."];
  const partSteps = [0, 1, 3, 4];
  const cellSteps = [1, 2, 3, 4];
  const stepLabels = locale === "ar"
    ? ["المدمج", "الهامش", "الاستلام", "الضرائب"]
    : ["Built-in", "Margin", "Receiving", "Tax"];
  const stepDurations = [650, 1500, 1500, 1500, 1900];
  const fundingTitle = locale === "ar" ? "يمول الممول مقابل ذلك السجل، فيبقى نقدك داخل الفندق." : "A funder pays against that record, so your cash stays in the hotel.";
  const hotelBenefit = locale === "ar"
    ? "للفنادق: يُسرَّع الدفع من التمويل ويبقى نقدك التشغيلي داخل الفندق."
    : "Hotels: payment is funded against the verified record, so operating cash stays in the hotel.";
  const supplierBenefit = locale === "ar"
    ? "للموردين: مسار تسوية عبر ممول مرخّص مقابل سجل موثّق، بدل انتظار شروط دفع طويلة."
    : "Suppliers: reach a licensed funder's payout path against a verified record, instead of waiting out long payment terms.";
  const fundingCta = locale === "ar" ? "إنشاء حساب" : "Create account";
  const fundingNote = locale === "ar"
    ? "قرار التمويل يبقى للممول."
    : "Funding decisions rest with the funder.";

  return (
    <section className={styles.root} data-section="five-cards" dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className={styles.deckShell}>
        <GovernanceDemo
          titleParts={titleParts}
          partSteps={partSteps}
          cellSteps={cellSteps}
          stepLabels={stepLabels}
          stepDurations={stepDurations}
          locale={locale}
        >
          {(revealedCount) =>
            t.panels.slice(0, 4).map((panel, index) => (
              <motion.article
                className={styles.govCell}
                key={panel.number}
                initial={false}
                animate={{ opacity: revealedCount > index ? 1 : 0, y: revealedCount > index ? 0 : 20 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                aria-hidden={revealedCount <= index ? true : undefined}
              >
                <p className={styles.govKicker}>{panel.number}</p>
                <h3 className={styles.govTitle}>{panel.h3}</h3>
                <p className={styles.line}>{panel.line}</p>
                {index === 0 ? (
                  <div className={styles.plateRow}>
                    <CinemaPlate src="/buffet-line.jpg" sizes="(max-width: 900px) 92vw, 736px" className={styles.plate} objectPosition="50% 42%" />
                  </div>
                ) : null}
                <div className={styles.stage}>{screens[index]}</div>
                {index === 1 ? (
                  <p className={styles.protectedCallout}>
                    {locale === "ar"
                      ? "محمي قبل الدفع: 442.00 جنيه — انحراف المايونيز 72.00 جنيه + احتجاز التونة 370.00 جنيه."
                      : "Protected before payment: EGP 442.00 — mayonnaise variance EGP 72.00 + tuna hold EGP 370.00."}
                  </p>
                ) : null}
              </motion.article>
            ))
          }
        </GovernanceDemo>
        <EditorialReveal className={styles.fundingShowcase} aria-label="INV-2481">
          <div className={styles.fundingCopy}>
            <p className={styles.govKicker}>05</p>
            <h3 className={styles.govTitle}>{fundingTitle}</h3>
            <p className={styles.fundingBenefit}>{hotelBenefit}</p>
            <p className={styles.fundingBenefit}>{supplierBenefit}</p>
            <p className={styles.fundingNote}>{fundingNote}</p>
            <a className={styles.fundingCta} href="/register?type=hotel">{fundingCta}</a>
          </div>
          <div className={styles.stage}>{<FundingScreen t={t.funding} />}</div>
        </EditorialReveal>
      </div>
    </section>
  );
}
export default HomeAdvantagePanels;

"use client";

import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-slide-carousel.module.css";

type Slide = {
  id: string;
  titleEn: string;
  titleAr: string;
  dev?: boolean;
  sample?: boolean;
  visual: (ar: boolean) => ReactNode;
};

function DevBadge({ ar }: { ar: boolean }) {
  return <span className={styles.devBadge}>{ar ? "قيد التطوير" : "In development"}</span>;
}

type SolverOption = {
  id: string;
  arName: string;
  img: string;
  alt: string;
  unit: number;
  total: number;
  lead: number;
  delivery: string;
  short: number;
};

type SolverItem = {
  id: string;
  label: string;
  arRequest: string;
  quantity: string;
  options: readonly SolverOption[];
};

type PresetId = "cost" | "delivery" | "balanced";

const SOLVER_ITEMS: readonly SolverItem[] = [
  {
    id: "towels",
    label: "100 hotel bath towels",
    arRequest: "الطلب: 100 منشفة حمام فندقية",
    quantity: "100 towels",
    options: [
      { id: "A", arName: "العرض أ", img: "/catalog-approved/p003.webp", alt: "Folded white cotton towels", unit: 96, total: 9600, lead: 5, delivery: "Thu", short: 2 },
      { id: "B", arName: "العرض ب", img: "/catalog-approved/p025.webp", alt: "Towels Opal", unit: 99, total: 9900, lead: 4, delivery: "Wed", short: 0 },
      { id: "C", arName: "العرض ج", img: "/catalog-approved/p008.webp", alt: "Guest Towel 100% Cotton", unit: 104, total: 10400, lead: 2, delivery: "Mon", short: 1 },
    ],
  },
  {
    id: "oil",
    label: "Refined sunflower oil 4x5L",
    arRequest: "الطلب: زيت عباد الشمس المكرر 4×5 لتر",
    quantity: "40 cartons",
    options: [
      { id: "A", arName: "العرض أ", img: "/catalog-approved/p015.webp", alt: "Sunflower oil cartons", unit: 268, total: 10720, lead: 6, delivery: "Mon", short: 1 },
      { id: "B", arName: "العرض ب", img: "/catalog-approved/p025.webp", alt: "Cooking oil packaging", unit: 274, total: 10960, lead: 4, delivery: "Thu", short: 0 },
      { id: "C", arName: "العرض ج", img: "/catalog-approved/p008.webp", alt: "Bulk edible oil", unit: 281, total: 11240, lead: 2, delivery: "Tue", short: 2 },
    ],
  },
  {
    id: "rice",
    label: "Basmati rice 25kg",
    arRequest: "الطلب: أرز بسمتي 25 كجم",
    quantity: "60 bags",
    options: [
      { id: "A", arName: "العرض أ", img: "/catalog-approved/p037.webp", alt: "Basmati rice bags", unit: 612, total: 36720, lead: 5, delivery: "Wed", short: 0 },
      { id: "B", arName: "العرض ب", img: "/catalog-approved/p046.webp", alt: "Rice packaging", unit: 598, total: 35880, lead: 10, delivery: "Sat", short: 1 },
      { id: "C", arName: "العرض ج", img: "/catalog-approved/p003.webp", alt: "Rice sack reference", unit: 625, total: 37500, lead: 3, delivery: "Mon", short: 1 },
    ],
  },
];

const PRESETS: readonly { id: PresetId; label: string }[] = [
  { id: "cost", label: "Lowest Total Cost" },
  { id: "delivery", label: "Earliest Delivery" },
  { id: "balanced", label: "Balanced / Variance Check" },
];

const money = (value: number) => `EGP ${value.toLocaleString("en-US")}`;

function winnerFor(item: SolverItem, preset: PresetId): SolverOption {
  const options = [...item.options];
  if (preset === "cost") {
    return options.sort((a, b) => a.total - b.total || a.lead - b.lead)[0];
  }
  if (preset === "delivery") {
    return options.sort((a, b) => a.lead - b.lead || a.total - b.total)[0];
  }
  return options.sort(
    (a, b) =>
      a.total + a.lead * 150 + a.short * 400 - (b.total + b.lead * 150 + b.short * 400),
  )[0];
}

function tradeOff(item: SolverItem, preset: PresetId, winner: SolverOption) {
  const byCost = [...item.options].sort((a, b) => a.total - b.total);
  const byLead = [...item.options].sort((a, b) => a.lead - b.lead);
  const cheapest = byCost[0];
  const earliest = byLead[0];
  const extra = winner.total - cheapest.total;
  const later = winner.lead - earliest.lead;

  if (preset === "cost") {
    return `${winner.id} is ${money(byCost[1].total - cheapest.total)} below the next option, but lands ${later} day${later === 1 ? "" : "s"} after the earliest sample delivery. The receiving check holds any short line before the invoice is released.`;
  }
  if (preset === "delivery") {
    const timing = later === 0 ? "on the same day as" : `${Math.abs(later)} day${later === 1 ? "" : "s"} earlier than`;
    return `${winner.id} arrives on ${winner.delivery}, ${timing} the lowest-total option, at ${money(extra)} more. Dock evidence still has to match the PO before settlement.`;
  }
  const costNote = extra === 0 ? "at the lowest total" : `at ${money(extra)} above the lowest total`;
  return `${winner.id} carries the fewest sample short lines (${winner.short}) ${costNote}. PO, GRN and invoice stay linked so the variance is visible before approval to pay.`;
}

/* 1. Quote comparison: an in-slide solver, scoped to the panel and animated on toggle. */
function OffersVisual(ar: boolean) {
  const [itemId, setItemId] = useState<string>(SOLVER_ITEMS[0].id);
  const [preset, setPreset] = useState<PresetId>("cost");
  const reduced = useReducedMotion();
  const item = SOLVER_ITEMS.find((entry) => entry.id === itemId) ?? SOLVER_ITEMS[0];
  const winner = winnerFor(item, preset);
  const motionProps = reduced
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0 } }
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -6 },
        transition: { duration: 0.28, ease: "easeOut" as const },
      };

  return (
    <div className={styles.panel}>
      <p className={styles.panelLine}>Solver · {ar ? item.arRequest : `Request: ${item.label}`}</p>

      <div className={styles.solverBar}>
        <div className={styles.solverGroup}>
          <span className={styles.solverLabel}>{ar ? "الصنف" : "Item"}</span>
          <div className={styles.solverTabs}>
            {SOLVER_ITEMS.map((entry) => (
              <button
                type="button"
                key={entry.id}
                className={styles.solverTab}
                aria-pressed={entry.id === item.id}
                onClick={() => setItemId(entry.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.solverGroup}>
          <span className={styles.solverLabel}>{ar ? "الأولوية" : "Priority"}</span>
          <div className={styles.solverTabs}>
            {PRESETS.map((entry) => (
              <button
                type="button"
                key={entry.id}
                className={styles.solverTab}
                aria-pressed={preset === entry.id}
                onClick={() => setPreset(entry.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.offerRow}>
        {item.options.map((option) => (
          <div
            key={option.id}
            className={`${styles.card} ${option.id === winner.id ? styles.cardBest : ""}`}
          >
            {option.id === winner.id ? (
              <motion.span layout={!reduced} className={styles.bestTag}>
                {ar ? "أفضل إجمالي" : "Recommended"}
              </motion.span>
            ) : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={option.img} alt={option.alt} loading="lazy" />
            <b>{ar ? option.arName : `Sample option ${option.id}`}</b>
            <div className={styles.metaRow}><span>{ar ? "سعر القطعة" : "Unit price"}</span><span>{money(option.unit)}</span></div>
            <div className={styles.metaRow}><span>{ar ? "التسليم" : "Delivery"}</span><span>{option.delivery} · {option.lead}d</span></div>
            <div className={styles.metaRow}><span>{ar ? "فروق الاستلام" : "Sample short lines"}</span><span>{option.short}</span></div>
            <div className={`${styles.metaRow} ${styles.metaTotal}`}><span>{ar ? "الإجمالي" : "Total"}</span><span>{money(option.total)}</span></div>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={`${item.id}-${preset}`} className={styles.solverResult} {...motionProps}>
          <div className={styles.solverBreak}>
            <div><small>{ar ? "الكمية" : "Quantity"}</small><b>{item.quantity}</b></div>
            <div><small>{ar ? "حساب الوحدة" : "Unit breakdown"}</small><b>{money(winner.unit)} × {item.quantity.split(" ")[0]}</b></div>
            <div><small>{ar ? "الإجمالي المختار" : "Selected total"}</small><b>{money(winner.total)}</b></div>
          </div>
          <p className={styles.solverTrade}>{ar ? item.arRequest : tradeOff(item, preset, winner)}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* 2. Approval: unapproved spend stays out of the order record. */
function PhoneVisual(ar: boolean) {
  const props = [
    { n: "Hurghada Resort", v: "EGP 84,320", on: true },
    { n: "Sharm Bay Hotel", v: "EGP 41,900", on: false },
    { n: "Cairo Nile Suites", v: "EGP 27,150", on: false },
  ];
  return (
    <div className={styles.phoneStage}>
      <div className={styles.panel}>
        <p className={styles.panelLine}>{ar ? "كل الفنادق · بانتظار الاعتماد" : "All hotels · unapproved spend held"}</p>
        {props.map((p) => (
          <div key={p.n} className={`${styles.card} ${styles.rowCard} ${p.on ? styles.cardBest : ""}`}>
            <span dir="ltr">{p.n}</span>
            <b dir="ltr">{p.v}</b>
          </div>
        ))}
      </div>
      <div className={styles.phone}>
        <div className={styles.phoneNotch} />
        <div className={styles.phoneScreen}>
          <div className={styles.phoneHead}><span className={styles.phoneLogo}>V</span><span>HOVIN</span></div>
          <p className={styles.phoneKicker}>{ar ? "بانتظار اعتمادك" : "Waiting for your approval"}</p>
          <b className={styles.phonePo}>PO-2481</b>
          <p className={styles.phoneSub} dir="ltr">Hurghada Resort · Nile Linen Co.</p>
          <p className={styles.phoneValue}>EGP 84,320</p>
          <p className={styles.phoneLines}>{ar ? "صنفان · التسليم الخميس" : "2 lines · delivery Thursday · no spend released"}</p>
          <span className={styles.phoneApprove}>{ar ? "اعتماد الطلب" : "Approve order"}</span>
          <span className={styles.phoneBack}>{ar ? "إرجاع" : "Send back"}</span>
        </div>
      </div>
    </div>
  );
}

/* 3. Sample original invoice: one matched line, one quantity/variance line. */
function InvoiceVisual(ar: boolean) {
  const chain = ar ? ["الطلب PO-2481", "الاستلام GRN-0412", "الفاتورة INV-2481"] : ["Order PO-2481", "Receipt GRN-0412", "Invoice INV-2481"];
  return (
    <div className={styles.panel}>
      <div className={styles.chain}>
        {chain.map((c, i) => (
          <span key={c} className={styles.chainStep}><i>✓</i>{c}{i < 2 ? <em aria-hidden="true">→</em> : null}</span>
        ))}
      </div>
      <div className={`${styles.card} ${styles.invoice}`}>
        <div className={styles.invoiceHead}>
          <b>Sample original invoice · Illustrative data</b>
          <span className={styles.etaPill}>ETA FIELDS</span>
        </div>
        <p className={styles.invoiceMeta} dir="ltr">INV-2481 · PO-2481 · GRN-0412</p>
        <p className={styles.invoiceMeta} dir="ltr">Nile Linen Co. → Hurghada Resort · VAT 14%</p>
        <div className={styles.metaRow}><span>{ar ? "منشفة حمام 70×140 (200)" : "Bath towel 70×140 · 200 × EGP\u00A0168"}</span><span>EGP&nbsp;33,600</span></div>
        <p className={styles.lineMatch}>✓ {ar ? "مطابق للطلب والاستلام" : "Matched to PO + GRN"}</p>
        <div className={styles.metaRow}><span>{ar ? "طقم ملاية 300TC (135)" : "Bed linen set 300TC · 135 × EGP\u00A0299"}</span><span>EGP&nbsp;40,365</span></div>
        <p className={styles.lineVariance}>! {ar ? "الاستلام 133 · ناقص 2 · للمراجعة" : "GRN received 133 · Short 2 · held for review"}</p>
        <div className={styles.metaRow}><span>{ar ? "الإجمالي قبل الضريبة" : "Subtotal"}</span><span>EGP 73,965</span></div>
        <div className={styles.metaRow}><span>{ar ? "ضريبة القيمة المضافة 14%" : "VAT 14% (illustrative)"}</span><span>EGP 10,355</span></div>
        <div className={`${styles.metaRow} ${styles.metaTotal}`}><span>{ar ? "الإجمالي شامل الضريبة" : "Total incl. VAT"}</span><span>EGP 84,320</span></div>
        <p className={styles.invoiceNote}>{ar ? "راجع الفرق قبل التسوية" : "Variance review: EGP 598 net (2 × EGP 299) held until receiving is checked; the three records stay linked."}</p>
      </div>
      <div className={styles.exportRow}><span>{ar ? "مراجعة الفرق قبل التسوية" : "Release after variance review"}</span><DevBadge ar={ar} /></div>
    </div>
  );
}

/* 4. Financing framing: planning inputs only, no offer or commitment. */
function CreditVisual(ar: boolean) {
  const chips = ar
    ? ["شركة خصم الفواتير", "شريك تمويل", "ممول موسمي"]
    : ["Planning only", "No approval implied", "No partner commitment"];
  return (
    <div className={styles.panel}>
      <div className={`${styles.card} ${styles.credit}`}>
        <small>Illustrative Calculator</small>
        <b dir="ltr">Sample cash-flow view</b>
        <div className={styles.meter}><i style={{ width: "62%" }} /></div>
        <div className={styles.metaRow}><span>{ar ? "رمز UUID" : "Sample purchase"}</span><span dir="ltr">EGP 84,320</span></div>
        <div className={styles.metaRow}><span>{ar ? "الاعتماد" : "Planning input"}</span><span>{ar ? "لمشترياتك أو مبيعاتك" : "14% illustrative rate"}</span></div>
        <div className={styles.metaRow}><span>{ar ? "حتى 10 مليون جنيه" : "Outcome"}</span><span>{ar ? "لمشترياتك أو مبيعاتك" : "Not a financing offer"}</span></div>
      </div>
      <p className={styles.estimateNote}>Calculations use illustrative inputs and user-entered assumptions for planning only. They do not represent a credit approval, financing offer, partner commitment, or guaranteed payout timeline.</p>
      <div className={styles.chipRow}>
        {chips.map((p) => <span key={p} className={styles.chip}>{p}</span>)}
      </div>
    </div>
  );
}

/* 5. Reorder drafts remain with the buyer. */
function StockVisual(ar: boolean) {
  const rows = [
    { img: "/catalog-approved/p015.webp", en: "Sunflower oil 5L", ar: "زيت عباد الشمس 5 لتر", stock: 6, par: 12, draft: 12 },
    { img: "/catalog-approved/p037.webp", en: "Paper tissues", ar: "مناديل ورقية", stock: 20, par: 30, draft: 40 },
    { img: "/catalog-approved/p046.webp", en: "Laundry chemical 20L", ar: "منظف غسيل 20 لتر", stock: 2, par: 8, draft: 8 },
  ];
  return (
    <div className={styles.panel}>
      {rows.map((r) => (
        <div key={r.en} className={`${styles.card} ${styles.stockRow}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={r.img} alt="" loading="lazy" />
          <div className={styles.stockInfo}>
            <b>{ar ? r.ar : r.en}</b>
            <div className={styles.meter}><i style={{ width: `${Math.round((r.stock / r.par) * 100)}%` }} /></div>
            <small>{ar ? `المخزون ${r.stock} · الحد ${r.par}` : `Stock ${r.stock} · Par ${r.par}`}</small>
          </div>
          <span className={styles.draftPill}>{ar ? `مسودة طلب ${r.draft}` : `Draft order ${r.draft}`}</span>
        </div>
      ))}
      <p className={styles.panelLine}>{ar ? "كل مسودة تنتظر اعتمادك" : "Every draft waits for your approval"}</p>
    </div>
  );
}

/* 6. Spend comparison without a savings promise. */
function SavingsVisual(ar: boolean) {
  const bars = [
    { l: ar ? "عروض سابقة" : "Ordered", h: 100 },
    { l: ar ? "الأفضل عبر HV" : "Received", h: 92 },
  ];
  return (
    <div className={`${styles.panel} ${styles.savings}`}>
      <div className={`${styles.card} ${styles.chart}`}>
        <small>{ar ? "تكلفة التوريد هذا الربع" : "Sample receiving check"}</small>
        <b>{ar ? "أقل بنسبة 8%" : "8 lines checked"}</b>
        <div className={styles.bars}>
          {bars.map((b) => (
            <div key={b.l} className={styles.barCol}><i style={{ height: `${b.h}%` }} /><span>{b.l}</span></div>
          ))}
        </div>
      </div>
      <div className={`${styles.card} ${styles.flags}`}>
        <small>{ar ? "هدر مُعلَّم" : "Differences flagged"}</small>
        <b>{ar ? "3 أصناف" : "3 lines"}</b>
        <ul>
          <li>{ar ? "فروق استلام" : "Receiving short 2"}</li>
          <li>{ar ? "فاقد مخازن" : "Store count variance"}</li>
          <li>{ar ? "لكل عقار" : "Per property, sample"}</li>
        </ul>
      </div>
    </div>
  );
}

/* 7. ERP/accounting remains scope review, not a live connection. */
function ConnectVisual(ar: boolean) {
  const nodes = [
    ["SAP", ar ? "نظام ERP" : "Scope review"],
    ["Odoo", ar ? "نظام ERP" : "Scope review"],
    [ar ? "الحسابات" : "Accounting", ar ? "الحسابات المستحقة" : "Scope review"],
    ["API", ar ? "واجهة مفتوحة" : "Scope review"],
  ];
  return (
    <div className={`${styles.panel} ${styles.connect}`}>
      <p className={styles.panelLine}>{ar ? "نظامان مستهدفان · تسليم محاسبي واحد · عرض توضيحي" : "2 connector targets · 1 accounting handoff · sample only"}</p>
      <div className={styles.hub}>HV</div>
      <div className={styles.nodes}>
        {nodes.map(([n, s]) => (
          <div key={n} className={`${styles.card} ${styles.node}`}><b>{n}</b><small>{s}</small></div>
        ))}
      </div>
    </div>
  );
}

const SLIDES: readonly Slide[] = [
  { id: "compare", sample: true, titleEn: "Compare the full total before spend is approved.", titleAr: "قارن أسعار جميع الموردين في مكان واحد.", visual: OffersVisual },
  { id: "approve", titleEn: "Stop unapproved spend before the order is issued.", titleAr: "اعتمد أي طلب بضغطة واحدة.", visual: PhoneVisual },
  { id: "invoice", sample: true, titleEn: "Keep PO, GRN and invoice records aligned.", titleAr: "من الطلب إلى الفاتورة، كل شيء في مكان واحد.", visual: InvoiceVisual },
  { id: "credit", dev: true, titleEn: "Illustrative cash-flow planning, not a financing offer.", titleAr: "قدّم على خط الائتمان الخاص بك برمز UUID عبر شبكتنا، حتى 10 مليون جنيه، معتمد مسبقًا لمشترياتك أو مبيعاتك.", visual: CreditVisual },
  { id: "stock", sample: true, dev: true, titleEn: "Reorder drafts stay with the buyer for approval.", titleAr: "لن ينفد مخزونك أبدًا.", visual: StockVisual },
  { id: "savings", sample: true, dev: true, titleEn: "Compare sample receiving differences, not savings promises.", titleAr: "توفير التكاليف قبل الإنفاق.", visual: SavingsVisual },
  { id: "connect", dev: true, titleEn: "ERP and accounting connections remain in scope review, not live.", titleAr: "اربط نظام ERP والمحاسبة لديك.", visual: ConnectVisual },
];

/* One shared slide-up motion for every slide: slide i enters from below over its own scroll segment. */
function SlideLayer({ slide, index, total, progress, ar, still }: { slide: Slide; index: number; total: number; progress: MotionValue<number>; ar: boolean; still: boolean }) {
  const seg = 1 / (total - 1);
  const y = useTransform(progress, [Math.max(0, (index - 1) * seg), Math.max(seg * 0.001, index * seg)], index === 0 ? ["0%", "0%"] : ["100%", "0%"], { clamp: true });
  return (
    <motion.article
      className={styles.slide}
      style={still ? { zIndex: index + 1 } : { y, zIndex: index + 1 }}
      aria-label={ar ? slide.titleAr : slide.titleEn}
    >
      <div className={styles.inner}>
        <div className={styles.slideHead}>
          <h3>{ar ? slide.titleAr : slide.titleEn}</h3>
          {slide.dev ? <DevBadge ar={ar} /> : null}
        </div>
        {slide.sample ? <span className={styles.sampleTag}>{ar ? "بيانات توضيحية · ليست شاشة مباشرة" : "Sample data · not a live screen"}</span> : null}
        <div className={styles.visual}>{slide.visual(ar)}</div>
      </div>
    </motion.article>
  );
}

export function HomeSlideCarousel() {
  const { isArabic: ar } = useLanguage();
  const trackRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const N = SLIDES.length;
  const still = !!reduced;

  return (
    <section className={styles.section} aria-label={ar ? "ماذا تفعل المنصة" : "What the platform does"}>
      <div ref={trackRef} className={styles.track} style={still ? undefined : { height: `${N * 100}vh` }}>
        <div className={still ? styles.stickyStill : styles.sticky}>
          {SLIDES.map((s, i) => (
            <SlideLayer key={s.id} slide={s} index={i} total={N} progress={scrollYProgress} ar={ar} still={still} />
          ))}
        </div>
      </div>
    </section>
  );
}

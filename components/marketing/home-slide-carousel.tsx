"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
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

/* 1. Compare every supplier's price in one view */
function OffersVisual(ar: boolean) {
  const offers = [
    { img: "/catalog-approved/p003.webp", alt: "Folded white cotton towels", name: ar ? "العرض أ" : "Offer A", unit: "EGP 96", del: ar ? "الخميس" : "Thu", total: "EGP 9,600", best: true },
    { img: "/catalog-approved/p025.webp", alt: "Towels Opal", name: ar ? "العرض ب" : "Offer B", unit: "EGP 99", del: ar ? "السبت" : "Sat", total: "EGP 9,900", best: false },
    { img: "/catalog-approved/p008.webp", alt: "Guest Towel 100% Cotton", name: ar ? "العرض ج" : "Offer C", unit: "EGP 104", del: ar ? "الأحد" : "Sun", total: "EGP 10,400", best: false },
  ];
  return (
    <div className={styles.panel}>
      <p className={styles.panelLine}>{ar ? "الطلب: 100 منشفة حمام فندقية" : "Request: 100 hotel bath towels"}</p>
      <div className={styles.offerRow}>
        {offers.map((o) => (
          <div key={o.name} className={`${styles.card} ${o.best ? styles.cardBest : ""}`}>
            {o.best ? <span className={styles.bestTag}>{ar ? "أفضل إجمالي" : "Best total"}</span> : null}
            <img src={o.img} alt={o.alt} loading="lazy" />
            <b>{o.name}</b>
            <div className={styles.metaRow}><span>{ar ? "سعر القطعة" : "Unit price"}</span><span>{o.unit}</span></div>
            <div className={styles.metaRow}><span>{ar ? "التسليم" : "Delivery"}</span><span>{o.del}</span></div>
            <div className={`${styles.metaRow} ${styles.metaTotal}`}><span>{ar ? "الإجمالي" : "Total"}</span><span>{o.total}</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 2. Approve any order with one tap */
function PhoneVisual(ar: boolean) {
  const props = [
    { n: "Hurghada Resort", v: "EGP 84,320", on: true },
    { n: "Sharm Bay Hotel", v: "EGP 41,900", on: false },
    { n: "Cairo Nile Suites", v: "EGP 27,150", on: false },
  ];
  return (
    <div className={styles.phoneStage}>
      <div className={styles.panel}>
        <p className={styles.panelLine}>{ar ? "كل الفنادق · بانتظار الاعتماد" : "All hotels · waiting for approval"}</p>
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
          <p className={styles.phoneLines}>{ar ? "صنفان · التسليم الخميس" : "2 lines · delivery Thursday"}</p>
          <span className={styles.phoneApprove}>{ar ? "اعتماد الطلب" : "Approve order"}</span>
          <span className={styles.phoneBack}>{ar ? "إرجاع" : "Send back"}</span>
        </div>
      </div>
    </div>
  );
}

/* 3. From order to invoice, all in one place */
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
        <div className={styles.invoiceHead}><b>{ar ? "فاتورة إلكترونية" : "E-invoice"}</b><span className={styles.etaPill}>ETA</span></div>
        <p className={styles.invoiceMeta} dir="ltr">INV-2481 · Nile Linen Co. → Hurghada Resort</p>
        <div className={styles.metaRow}><span>{ar ? "منشفة حمام 70×140 (200)" : "Bath towel 70x140 (200)"}</span><span>EGP 33,600</span></div>
        <div className={styles.metaRow}><span>{ar ? "طقم ملاية 300TC (120)" : "Bed linen set 300TC (120)"}</span><span>EGP 40,365</span></div>
        <div className={styles.metaRow}><span>{ar ? "الإجمالي قبل الضريبة" : "Subtotal"}</span><span>EGP 73,965</span></div>
        <div className={styles.metaRow}><span>{ar ? "ضريبة القيمة المضافة 14%" : "VAT 14%"}</span><span>EGP 10,355</span></div>
        <div className={`${styles.metaRow} ${styles.metaTotal}`}><span>{ar ? "الإجمالي شامل الضريبة" : "Total incl. VAT"}</span><span>EGP 84,320</span></div>
        <div className={styles.matchRow}><span className={styles.okMark}>{ar ? "✓ متطابقة مع الطلب والاستلام" : "✓ Matched to order and receipt"}</span></div>
      </div>
      <div className={styles.exportRow}><span>{ar ? "تصدير إلى الحسابات المستحقة" : "Export to accounts payable"}</span><DevBadge ar={ar} /></div>
    </div>
  );
}

/* 4. Credit line */
function CreditVisual(ar: boolean) {
  const partners = ar ? ["شركة خصم الفواتير", "شريك تمويل", "ممول موسمي"] : ["Factoring company", "Financing partner", "Seasonal funder"];
  return (
    <div className={styles.panel}>
      <div className={`${styles.card} ${styles.credit}`}>
        <small>{ar ? "خط الائتمان" : "Credit line"}</small>
        <b dir="ltr">{ar ? "حتى 10 مليون جنيه" : "Up to EGP 10M"}</b>
        <div className={styles.meter}><i style={{ width: "62%" }} /></div>
        <div className={styles.metaRow}><span>{ar ? "رمز UUID" : "UUID token"}</span><span dir="ltr">••••-••••-7F3A</span></div>
        <div className={styles.metaRow}><span>{ar ? "الاعتماد" : "Approval"}</span><span>{ar ? "لمشترياتك أو مبيعاتك" : "Purchases or sales"}</span></div>
      </div>
      <div className={styles.chipRow}>
        {partners.map((p) => <span key={p} className={styles.chip}>{p}</span>)}
      </div>
    </div>
  );
}

/* 5. Never run out of stock */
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

/* 6. Pre-spend cost savings */
function SavingsVisual(ar: boolean) {
  const bars = [
    { l: ar ? "عروض سابقة" : "Previous offers", h: 100, v: "EGP 100" },
    { l: ar ? "الأفضل عبر HV" : "Best via HV", h: 92, v: "EGP 92" },
  ];
  return (
    <div className={`${styles.panel} ${styles.savings}`}>
      <div className={`${styles.card} ${styles.chart}`}>
        <small>{ar ? "تكلفة التوريد هذا الربع" : "Purchasing cost this quarter"}</small>
        <b>{ar ? "أقل بنسبة 8%" : "8% lower"}</b>
        <div className={styles.bars}>
          {bars.map((b) => (
            <div key={b.l} className={styles.barCol}><i style={{ height: `${b.h}%` }} /><span>{b.l}</span></div>
          ))}
        </div>
      </div>
      <div className={`${styles.card} ${styles.flags}`}>
        <small>{ar ? "هدر مُعلَّم" : "Wastage flagged"}</small>
        <b>{ar ? "3 أصناف" : "3 items"}</b>
        <ul>
          <li>{ar ? "فروق استلام" : "Receiving differences"}</li>
          <li>{ar ? "فاقد مخازن" : "Store losses"}</li>
          <li>{ar ? "لكل عقار" : "Per property"}</li>
        </ul>
      </div>
    </div>
  );
}

/* 7. Connect your ERP and accounting */
function ConnectVisual(ar: boolean) {
  const nodes = [
    ["SAP", ar ? "نظام ERP" : "ERP"],
    ["Odoo", ar ? "نظام ERP" : "ERP"],
    [ar ? "الحسابات" : "Accounting", ar ? "الحسابات المستحقة" : "Payables"],
    ["API", ar ? "واجهة مفتوحة" : "Open API"],
  ];
  return (
    <div className={`${styles.panel} ${styles.connect}`}>
      <div className={styles.hub}>HV</div>
      <div className={styles.nodes}>
        {nodes.map(([n, s]) => (
          <div key={n} className={`${styles.card} ${styles.node}`}><b>{n}</b><small>{s}</small><DevBadge ar={ar} /></div>
        ))}
      </div>
    </div>
  );
}

const SLIDES: readonly Slide[] = [
  { id: "compare", sample: true, titleEn: "Compare every supplier's price in one view.", titleAr: "قارن أسعار جميع الموردين في مكان واحد.", visual: OffersVisual },
  { id: "approve", titleEn: "Approve any order with one tap.", titleAr: "اعتمد أي طلب بضغطة واحدة.", visual: PhoneVisual },
  { id: "invoice", sample: true, titleEn: "From order to invoice, all in one place.", titleAr: "من الطلب إلى الفاتورة، كل شيء في مكان واحد.", visual: InvoiceVisual },
  { id: "credit", dev: true, titleEn: "Apply for your credit line with your UUID token through our network, up to EGP 10M, re-approved for your purchases or your sales.", titleAr: "قدّم على خط الائتمان الخاص بك برمز UUID عبر شبكتنا، حتى 10 مليون جنيه، معتمد مسبقًا لمشترياتك أو مبيعاتك.", visual: CreditVisual },
  { id: "stock", sample: true, dev: true, titleEn: "Never run out of stock.", titleAr: "لن ينفد مخزونك أبدًا.", visual: StockVisual },
  { id: "savings", sample: true, dev: true, titleEn: "Pre-spend cost savings.", titleAr: "توفير التكاليف قبل الإنفاق.", visual: SavingsVisual },
  { id: "connect", dev: true, titleEn: "Connect your ERP and accounting.", titleAr: "اربط نظام ERP والمحاسبة لديك.", visual: ConnectVisual },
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

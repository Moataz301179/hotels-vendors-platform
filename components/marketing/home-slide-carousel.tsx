"use client";

import { useRef, useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import { useOnceFadeUp } from "./use-once-fade-up";
import styles from "./home-slide-carousel.module.css";

type Slide = {
  id: string;
  titleEn: string;
  titleAr: string;
  visual: (ar: boolean) => ReactNode;
};

/* 1. Approval: unapproved spend stays out of the order record. */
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

/* 2. Invoice: one matched line, one quantity/variance line. */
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
          <b>{ar ? "فاتورة توضيحية" : "Illustrative invoice"}</b>
          <span className={styles.etaPill}>ETA FIELDS</span>
        </div>
        <p className={styles.invoiceMeta} dir="ltr">INV-2481 · PO-2481 · GRN-0412</p>
        <p className={styles.invoiceMeta} dir="ltr">Nile Linen Co. → Hurghada Resort · VAT 14%</p>
        <div className={styles.metaRow}><span>{ar ? "منشفة حمام 70×140 (200)" : "Bath towel 70×140 · 200 × EGP\u00A0168"}</span><span>EGP&nbsp;33,600</span></div>
        <p className={styles.lineMatch}>✓ {ar ? "مطابق للطلب والاستلام" : "Matched to PO + GRN"}</p>
        <div className={styles.metaRow}><span>{ar ? "طقم ملاية 300TC (135)" : "Bed linen set 300TC · 135 × EGP\u00A0299"}</span><span>EGP&nbsp;40,365</span></div>
        <p className={styles.lineVariance}>! {ar ? "الاستلام 133 · ناقص 2 · للمراجعة" : "GRN received 133 · Short 2 · held for review"}</p>
        <div className={styles.metaRow}><span>{ar ? "الإجمالي قبل الضريبة" : "Subtotal"}</span><span>EGP 73,965</span></div>
        <div className={styles.metaRow}><span>{ar ? "ضريبة القيمة المضافة 14%" : "VAT 14%"}</span><span>EGP 10,355</span></div>
        <div className={`${styles.metaRow} ${styles.metaTotal}`}><span>{ar ? "الإجمالي شامل الضريبة" : "Total incl. VAT"}</span><span>EGP 84,320</span></div>
        <p className={styles.invoiceNote}>{ar ? "راجع الفرق قبل التسوية" : "Variance review: EGP 598 net (2 × EGP 299) held until receiving is checked; the three records stay linked."}</p>
      </div>
      <div className={styles.exportRow}><span>{ar ? "مراجعة الفرق قبل التسوية" : "Release after variance review"}</span></div>
    </div>
  );
}

const SLIDES: readonly Slide[] = [
  { id: "approve", titleEn: "Stop unapproved spend before the order is issued.", titleAr: "اعتمد أي طلب بضغطة واحدة.", visual: PhoneVisual },
  { id: "invoice", titleEn: "Keep PO, GRN and invoice records aligned.", titleAr: "من الطلب إلى الفاتورة، كل شيء في مكان واحد.", visual: InvoiceVisual },
];

function SlideLayer({
  slide,
  index,
  total,
  progress,
  ar,
  still,
  active,
}: {
  slide: Slide;
  index: number;
  total: number;
  progress: MotionValue<number>;
  ar: boolean;
  still: boolean;
  active: boolean;
}) {
  const seg = 1 / (total - 1);
  const y = useTransform(
    progress,
    [Math.max(0, (index - 1) * seg), Math.max(seg * 0.001, index * seg)],
    index === 0 ? ["0%", "0%"] : ["100%", "0%"],
    { clamp: true },
  );
  return (
    <motion.article
      className={styles.slide}
      style={still ? { zIndex: index + 1 } : { y, zIndex: index + 1 }}
      aria-label={ar ? slide.titleAr : slide.titleEn}
      aria-hidden={!still && !active ? true : undefined}
    >
      <div className={styles.inner}>
        <div className={styles.slideHead}>
          <h3>{ar ? slide.titleAr : slide.titleEn}</h3>
        </div>
        <div className={styles.visual}>{slide.visual(ar)}</div>
      </div>
    </motion.article>
  );
}

export function HomeSlideCarousel() {
  const { isArabic: ar } = useLanguage();
  const trackRef = useRef<HTMLDivElement>(null);
  const revealRef = useOnceFadeUp<HTMLDivElement>();
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const N = SLIDES.length;
  const still = !!reduced;
  const [active, setActive] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const next = Math.min(N - 1, Math.max(0, Math.round(p * (N - 1))));
    setActive((prev) => (prev === next ? prev : next));
  });

  return (
    <section className={styles.section} aria-label={ar ? "ماذا تفعل المنصة" : "What the platform does"}>
      <div ref={trackRef} className={styles.track} style={still ? undefined : { height: `${N * 100}vh` }}>
        <div ref={revealRef} className={still ? styles.stickyStill : styles.sticky}>
          {SLIDES.map((s, i) => (
            <SlideLayer key={s.id} slide={s} index={i} total={N} progress={scrollYProgress} ar={ar} still={still} active={i === active} />
          ))}
        </div>
      </div>
    </section>
  );
}

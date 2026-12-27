"use client";

/**
 * What it costs you now.
 *
 * An explanatory lead-in followed by the four leakage points as a scroll-driven
 * flip deck: the section is tall, the inner stage is sticky, and scroll progress
 * selects one card at a time. On narrow screens and under reduced motion the
 * four cards render as a calm static grid (no scroll-jacking, no hidden copy).
 * No everything-at-once four-box wall.
 */

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import styles from "./home-cost-now.module.css";
import { EditorialReveal } from "./motion-primitives";

type Locale = "en" | "ar";
type Line = { tag: string; line: string; cost: string };

const COPY: Record<Locale, { title: string; intro: string; lines: Line[] }> = {
  en: {
    title: "What it costs you now.",
    intro:
      "Four places where hotel purchasing leaks margin before an order is placed. Scroll through each one; every leak is something a buyer can verify from their own desk today.",
    lines: [
      {
        tag: "For hotel CFOs",
        line: "The first quote is accepted because no comparable price is on the table.",
        cost: "Late-payment price padding builds into the next quote.",
      },
      {
        tag: "For receiving & finance",
        line: "Quantities are invoiced that never arrived.",
        cost: "You pay for unreceived dock shortages.",
      },
      {
        tag: "For procurement teams",
        line: "Requests and offers sit buried in chat threads.",
        cost: "WhatsApp audit blind spots: no comparable record to defend the award.",
      },
      {
        tag: "For suppliers & treasury",
        line: "Cash stays held until the invoice is paid.",
        cost: "90-day receivable lockup starves working capital.",
      },
    ],
  },
  ar: {
    title: "ما يكلفك الآن.",
    intro:
      "أربعة مواضع يتسرّب منها الهامش في مشتريات الفندق قبل إرسال الطلب. مرّر عبر كل موضع؛ كل تسريب يمكن للمشتري التحقق منه من مكتبه اليوم.",
    lines: [
      {
        tag: "للمديرين الماليين في الفنادق",
        line: "يُقبل أول عرض سعر لأن لا سعر قابلاً للمقارنة على الطاولة.",
        cost: "هامش السعر المتأخر في الدفع يُبنى في العرض التالي.",
      },
      {
        tag: "للاستلام والمالية",
        line: "تُفوتر كميات لم تصل أبداً.",
        cost: "تدفع مقابل نقص في الرصيف لم تستلمه.",
      },
      {
        tag: "لفرق المشتريات",
        line: "تظل الطلبات والعروض مدفونة في سلاسل المحادثات.",
        cost: "نقاط عمى تدقيقية في واتساب: لا سجل قابل للمقارنة للدفاع عن الترسية.",
      },
      {
        tag: "للموردين والخزينة",
        line: "يبقى النقد محتجَزاً حتى تُدفع الفاتورة.",
        cost: "حبس الذمم لمدة 90 يومًا يستنزف رأس المال العامل.",
      },
    ],
  },
};

function SlideContent({ item, index, total }: { item: Line; index: number; total: number }) {
  return (
    <div className={styles.slideCard}>
      <div className={styles.slideTop}>
        <span className={styles.num} aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className={styles.count}>
          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>
      </div>
      <p className={styles.tag}>{item.tag}</p>
      <p className={styles.line}>{item.line}</p>
      <p className={styles.cost}>{item.cost}</p>
    </div>
  );
}

export function HomeCostNow({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const reduce = useReducedMotion();
  const [compact, setCompact] = useState(false);
  const [active, setActive] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const deck = !compact && !reduce;
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (!deck) return;
    const next = Math.min(t.lines.length - 1, Math.max(0, Math.floor(value * t.lines.length)));
    setActive(next);
  });

  const current = t.lines[active];

  return (
    <section
      ref={sectionRef}
      className={`${styles.root} ${deck ? styles.deck : ""}`}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-labelledby="home-cost-now-title"
    >
      <div className={deck ? styles.sticky : undefined}>
        <div className={`${styles.shell} ${deck ? styles.shellDeck : ""}`}>
          <EditorialReveal className={styles.copy}>
            <h2 id="home-cost-now-title" className={styles.title}>
              {t.title}
            </h2>
            <p className={styles.intro}>{t.intro}</p>
            {deck ? (
              <div className={styles.progress} aria-hidden="true">
                {t.lines.map((item, index) => (
                  <span key={item.tag} data-on={index === active ? "1" : "0"} />
                ))}
              </div>
            ) : null}
          </EditorialReveal>

          {deck ? (
            <div className={styles.stage} aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.article
                  key={active}
                  className={styles.slide}
                  initial={{ opacity: 0, rotateY: 72, y: 14 }}
                  animate={{ opacity: 1, rotateY: 0, y: 0 }}
                  exit={{ opacity: 0, rotateY: -72, y: -14 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                >
                  <SlideContent item={current} index={active} total={t.lines.length} />
                </motion.article>
              </AnimatePresence>
            </div>
          ) : (
            <ol className={styles.rows}>
              {t.lines.map((item, index) => (
                <li key={item.line} className={styles.row}>
                  <SlideContent item={item} index={index} total={t.lines.length} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}

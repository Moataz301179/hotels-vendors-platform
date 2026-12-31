"use client";

/**
 * What it costs you now.
 *
 * Owner direction 2026-12-31: the scroll-jacked flip deck is rejected. The
 * section is now a single charcoal band with a ledger of the four leakage
 * points — each row a dense, image-free but fully-typeset entry that rises in
 * as one unit, with the cost line carrying the accent. No sticky stage, no
 * hidden copy, no viewport-height section.
 */

import { motion, useReducedMotion } from "framer-motion";
import styles from "./home-cost-now.module.css";

type Locale = "en" | "ar";
type Line = { tag: string; line: string; cost: string };

const COPY: Record<Locale, { title: string; intro: string; lines: Line[] }> = {
  en: {
    title: "What it costs you now.",
    intro:
      "Four places where hotel purchasing leaks margin before an order is placed. Every leak is something a buyer can verify from their own desk today.",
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
      "أربعة مواضع يتسرّب منها الهامش في مشتريات الفندق قبل إرسال الطلب. كل تسريب يمكن للمشتري التحقق منه من مكتبه اليوم.",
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

export function HomeCostNow({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const reduce = useReducedMotion();

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-labelledby="home-cost-now-title"
    >
      <div className={styles.shell}>
        <EditorialHead reduce={reduce}>
          <h2 id="home-cost-now-title" className={styles.title}>
            {t.title}
          </h2>
          <p className={styles.intro}>{t.intro}</p>
        </EditorialHead>

        <ol className={styles.ledger}>
          {t.lines.map((item, index) => (
            <motion.li
              key={item.line}
              className={styles.entry}
              initial={reduce ? false : { opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { duration: 0.55, delay: 0.07 * index, ease: [0.16, 1, 0.3, 1] }
              }
            >
              <div className={styles.entryBody}>
                <div className={styles.entryHead}>
                  <span className={styles.num} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className={styles.tag}>{item.tag}</p>
                </div>
                <p className={styles.line}>{item.line}</p>
                <p className={styles.cost}>
                  <span className={styles.costMark} aria-hidden="true">
                    ↧
                  </span>
                  {item.cost}
                </p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function EditorialHead({
  children,
  reduce,
}: {
  children: React.ReactNode;
  reduce: boolean | null;
}) {
  return (
    <motion.div
      className={styles.head}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={reduce ? { duration: 0 } : { duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

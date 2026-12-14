"use client";

/**
 * Block B: what it costs you now. The leakage stated as mechanism, no figures:
 * every line is something a hotel buyer can verify from their own desk today.
 * Numbered hairline rows, the theme's list treatment.
 */

import styles from "./home-cost-now.module.css";
import { ScrollHeading } from "./scroll-heading";

type Locale = "en" | "ar";

const COPY: Record<Locale, { title: string; lines: { tag: string; line: string; cost: string }[] }> = {
  en: {
    title: "What it costs you now.",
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
  return (
    <section className={styles.root} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale} aria-labelledby="home-cost-now-title">
      <div className={styles.shell}>
        <h2 id="home-cost-now-title" className={styles.title}>
          {t.title}
        </h2>
        <ol className={styles.rows}>
          {t.lines.map((item, index) => (
            <li key={item.line} className={styles.row}>
              <span className={styles.num} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className={styles.tag}>{item.tag}</p>
              <p className={styles.line}>{item.line}</p>
              <p className={styles.cost}>{item.cost}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

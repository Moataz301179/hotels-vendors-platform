"use client";

/**
 * Block B: what it costs you now. The leakage stated as mechanism, no figures:
 * every line is something a hotel buyer can verify from their own desk today.
 * Numbered hairline rows, the theme's list treatment.
 */

import styles from "./home-cost-now.module.css";

type Locale = "en" | "ar";

const COPY: Record<Locale, { title: string; lines: string[] }> = {
  en: {
    title: "What it costs you now.",
    lines: [
      "The first quote is accepted because no comparable price is on the table.",
      "Quantities are invoiced that never arrived.",
      "Requests and offers sit buried in chat threads.",
      "Cash stays held until the invoice is paid.",
    ],
  },
  ar: {
    title: "ما يكلفك الآن.",
    lines: [
      "يُقبل أول عرض سعر لأن لا سعر قابلاً للمقارنة على الطاولة.",
      "تُفوتر كميات لم تصل أبداً.",
      "تظل الطلبات والعروض مدفونة في سلاسل المحادثات.",
      "يبقى النقد محتجَزاً حتى تُدفع الفاتورة.",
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
          {t.lines.map((line, index) => (
            <li key={line} className={styles.row}>
              <span className={styles.num} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className={styles.line}>{line}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

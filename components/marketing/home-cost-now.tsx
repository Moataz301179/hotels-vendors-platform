"use client";

/**
 * What it costs you now.
 *
 * The four leakage points rendered as a calm ledger list (owner
 * premium-hospitality direction, 2026-12-26). The earlier scroll-driven 3D
 * flip deck made this section 2,400px tall and read like a product demo; a
 * five-star back office shows the four leaks the way a controller reads
 * them: one quiet table, numbered rows, no scroll-choreography, nothing
 * hidden behind interaction. Copy is unchanged; only the presentation
 * becomes still.
 */

import styles from "./home-cost-now.module.css";
import { EditorialReveal } from "./motion-primitives";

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

function Row({ item, index }: { item: Line; index: number }) {
  return (
    <li className={styles.row}>
      <span className={styles.num} aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className={styles.rowBody}>
        <p className={styles.tag}>{item.tag}</p>
        <p className={styles.line}>{item.line}</p>
        <p className={styles.cost}>{item.cost}</p>
      </div>
    </li>
  );
}

export function HomeCostNow({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-labelledby="home-cost-now-title"
    >
      <div className={styles.shell}>
        <EditorialReveal className={styles.copy}>
          <h2 id="home-cost-now-title" className={styles.title}>
            {t.title}
          </h2>
          <p className={styles.intro}>{t.intro}</p>
        </EditorialReveal>

        <ol className={styles.rows}>
          {t.lines.map((item, index) => (
            <Row key={item.tag} item={item} index={index} />
          ))}
        </ol>
      </div>
    </section>
  );
}

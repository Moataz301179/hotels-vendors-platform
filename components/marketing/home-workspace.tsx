"use client";

/**
 * Section 2 of the reordered deck: the workspace.
 *
 * One screen of open items, and every item carries the figure it is open for.
 * The order is the basket's order, so this screen and the proof panels below it
 * tell one story: the invoice waiting for approval, the tuna line whose invoice
 * claims 14 cans against 12 received and holds 370.00, the mayonnaise line 12.00
 * a jar over its contract rate, the purchase order and its delivery date, and
 * the funding request that follows from the held amount.
 *
 * No empty box, no invented count, and no label standing where a number should
 * be. No status chip: the row's label is the state, and the figure is the proof.
 *
 * The photo slot takes a real photograph of an employee at the laptop when one
 * lands. Until then there is no placeholder and no stock image.
 */

import styles from "./home-workspace.module.css";

type Locale = "en" | "ar";

const COPY = {
  en: {
    title: "Every open item on one screen.",
    line: "Approvals, deliveries and invoices to match appear in one list, ordered by urgency.",
    rows: [
      { label: "Pending approvals", subject: "INV-2481", detail: "", figure: "10,990.00" },
      { label: "Unmatched invoices", subject: "Tuna in oil 1.88kg", detail: "invoiced 14 · received 12", figure: "370.00" },
      { label: "Cost against contract", subject: "Mayonnaise 3kg", detail: "387.00 / 375.00", figure: "72.00" },
      { label: "Deliveries today", subject: "PO-2481", detail: "delivery date", figure: "11/03" },
      { label: "Funding requests", subject: "INV-2481", detail: "held", figure: "370.00" },
    ],
    unit: "EGP",
  },
  ar: {
    title: "كل بند مفتوح على شاشة واحدة.",
    line: "الاعتمادات والتسليمات والفواتير التي تحتاج مطابقة تظهر في قائمة واحدة مرتبة حسب الأولوية.",
    rows: [
      { label: "اعتمادات معلقة", subject: "INV-2481", detail: "", figure: "10,990.00" },
      { label: "فواتير غير مطابقة", subject: "تونة في الزيت 1.88 كجم", detail: "مفوتر 14 · مستلم 12", figure: "370.00" },
      { label: "التكلفة مقابل العقد", subject: "مايونيز 3 كجم", detail: "387.00 / 375.00", figure: "72.00" },
      { label: "تسليمات اليوم", subject: "PO-2481", detail: "موعد التسليم", figure: "11/03" },
      { label: "طلبات تمويل", subject: "INV-2481", detail: "محتجز", figure: "370.00" },
    ],
    unit: "جنيهاً",
  },
};

export function HomeWorkspace({
  locale = "en",
  photo,
}: {
  locale?: Locale;
  photo?: { src: string; alt: string };
}) {
  const t = COPY[locale];

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-labelledby="workspace-title"
      data-photo={photo ? "true" : "false"}
    >
      <div className={styles.shell}>
        <div className={styles.copy}>
          <h2 id="workspace-title" className={styles.title}>
            {t.title}
          </h2>
          <p className={styles.line}>{t.line}</p>
        </div>

        <div className={styles.stage}>
          {photo ? (
            <figure className={styles.photo}>
              <img src={photo.src} alt={photo.alt} />
            </figure>
          ) : null}

          <div className={styles.dash}>
            <ol className={styles.list}>
              {t.rows.map((row) => (
                <li className={styles.row} key={row.label}>
                  <span className={styles.lead}>
                    <span className={styles.label}>{row.label}</span>
                    <span className={styles.subject}>{row.subject}</span>
                  </span>
                  <span className={styles.detail}>
                    {/[\u0600-\u06FF]/.test(row.detail) ? row.detail : <bdi dir="ltr">{row.detail}</bdi>}
                  </span>
                  <span className={styles.figure}>
                    {row.figure}
                    {row.figure.includes(".") ? <i className={styles.unit}>{t.unit}</i> : null}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

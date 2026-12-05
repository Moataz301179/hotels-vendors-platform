"use client";

/**
 * Section 1 of the reordered deck: the integration.
 *
 * The hotel keeps its own systems; three documents leave this one place as a
 * single record for accounting. The card in the copy is one sentence with four
 * beats in it, laid out into four slots here rather than run as prose: the
 * three document ids, the record, its four fields, the one file out. The words
 * are the copy lane's, unedited.
 *
 * No vendor name, no logo, no connector state.
 */

import styles from "./home-integration.module.css";

type Locale = "en" | "ar";

const COPY = {
  en: {
    title: "Keep the systems you already use.",
    line: "Your accounting system stays as it is. Purchase orders, receipts and invoices leave HotelsVendors as one file, with the cost code and tax fields already completed, so nothing is entered twice.",
    record: "What accounting receives",
    ids: ["PO-2481", "GRN-0412", "INV-2481"],
    fields: [
      { label: "Cost code", value: "FB-4100" },
      { label: "Department", value: "Food and beverage" },
      { label: "Supplier", value: "Supplier A" },
      { label: "Tax number", value: "226-146-•••" },
    ],
    out: "One file, no re-keying",
  },
  ar: {
    title: "احتفظ بالأنظمة التي تستخدمها.",
    line: "يبقى نظام المحاسبة كما هو. وتخرج أوامر الشراء ومحاضر الاستلام والفواتير من HotelsVendors في ملف واحد، ورمز التكلفة والبيانات الضريبية مكتملة فيه، فلا يُدخل شيء مرتين.",
    record: "ما تستلمه المحاسبة",
    ids: ["PO-2481", "GRN-0412", "INV-2481"],
    fields: [
      { label: "رمز التكلفة", value: "FB-4100" },
      { label: "القسم", value: "الأغذية والمشروبات" },
      { label: "المورد", value: "المورد أ" },
      { label: "الرقم الضريبي", value: "226-146-•••" },
    ],
    out: "ملف واحد، دون إدخال مكرر",
  },
};

/* Three sources dropping onto one bus that feeds one record. Symmetric, so it
   needs no mirroring for RTL. */
function Bus() {
  return (
    <svg className={styles.bus} viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M16.6 0v13M50 0v13M83.4 0v13" />
      <path d="M16.6 13h66.8" />
      <path d="M50 13v17" />
    </svg>
  );
}

function FileMark() {
  return (
    <svg className={styles.fileMark} viewBox="0 0 14 16" aria-hidden="true" focusable="false">
      <path d="M1 1h8l4 4v10H1z" />
      <path d="M9 1v4h4" />
    </svg>
  );
}

export function HomeIntegration({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-labelledby="integration-title"
    >
      <div className={styles.shell}>
        <div className={styles.copy}>
          <h2 id="integration-title" className={styles.title}>
            {t.title}
          </h2>
          <p className={styles.line}>{t.line}</p>
        </div>

        <div className={styles.stage}>
          <div className={styles.sources}>
            {t.ids.map((id) => (
              <span className={styles.chip} key={id}>
                {id}
              </span>
            ))}
          </div>

          <Bus />

          <div className={styles.record}>
            <p className={styles.recordHead}>{t.record}</p>
            <ul className={styles.fields}>
              {t.fields.map((field) => (
                <li className={styles.field} key={field.label}>
                  <span className={styles.fieldLabel}>{field.label}</span>
                  <span className={styles.fieldValue}>
                    {/[\u0600-\u06FF]/.test(field.value) ? field.value : <bdi dir="ltr">{field.value}</bdi>}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.out}>
            <FileMark />
            <span>{t.out}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

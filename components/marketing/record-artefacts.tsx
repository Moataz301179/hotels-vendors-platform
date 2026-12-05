"use client";

/**
 * The artefacts the proof panel shows in its five states, built as documents
 * rather than photographs: the offer, the price check, the delivery match and
 * the funding request. Same register as the tax invoice sheet: our mark, real
 * field labels, the structure a real record carries, and every field empty.
 * No figures are invented here, so nothing is written in them.
 */

import type { ReactNode } from "react";
import styles from "./record-artefacts.module.css";

export type Locale = "en" | "ar";
export type ArtefactKind = "offer" | "priceCheck" | "deliveryMatch" | "funding";

const COPY = {
  en: {
    offer: {
      title: "Supplier offer",
      kind: "Quotation · offer",
      refs: ["Offer reference", "Issued", "Valid until", "Supplier"],
      cols: ["Item", "Quantity", "Unit price", "Line total"],
      rows: 4,
      foot: ["Terms", "Delivery", "Notes"],
    },
    priceCheck: {
      title: "Price check",
      kind: "Contract against quote",
      refs: ["Item", "Contract", "Checked"],
      left: "Contract rate",
      right: "Quoted rate",
      delta: "Difference",
      basis: "Basis",
      cols: ["Unit", "Quantity", "Rate", "Line total"],
      rows: 3,
      foot: ["Approved by", "Notes"],
    },
    deliveryMatch: {
      title: "Delivery match",
      kind: "Order · receipt · invoice",
      refs: ["Order", "Receipt", "Invoice", "Matched"],
      cols: ["Item", "Ordered", "Received", "Variance"],
      rows: 4,
      foot: ["Held", "Reason", "Released by"],
    },
    funding: {
      title: "Funding request",
      kind: "Request for settlement",
      refs: ["Request reference", "Invoice", "Submitted", "Funder"],
      cols: ["Supporting document", "Reference", "Attached"],
      rows: 3,
      foot: ["Amount requested", "Decision", "Decided by"],
    },
  },
  ar: {
    offer: {
      title: "عرض المورد",
      kind: "عرض سعر",
      refs: ["مرجع العرض", "تاريخ الإصدار", "ساري حتى", "المورد"],
      cols: ["الصنف", "الكمية", "سعر الوحدة", "إجمالي البند"],
      rows: 4,
      foot: ["الشروط", "التوصيل", "ملاحظات"],
    },
    priceCheck: {
      title: "فحص السعر",
      kind: "العقد مقابل العرض",
      refs: ["الصنف", "العقد", "تاريخ الفحص"],
      left: "سعر العقد",
      right: "السعر المعروض",
      delta: "الفرق",
      basis: "الأساس",
      cols: ["الوحدة", "الكمية", "السعر", "إجمالي البند"],
      rows: 3,
      foot: ["اعتماد", "ملاحظات"],
    },
    deliveryMatch: {
      title: "مطابقة التسليم",
      kind: "أمر الشراء · محضر الاستلام · الفاتورة",
      refs: ["أمر الشراء", "محضر الاستلام", "الفاتورة", "المطابقة"],
      cols: ["الصنف", "المطلوب", "المستلم", "الفرق"],
      rows: 4,
      foot: ["المحتجز", "السبب", "الإفراج"],
    },
    funding: {
      title: "طلب تمويل",
      kind: "طلب سداد",
      refs: ["مرجع الطلب", "الفاتورة", "تاريخ التقديم", "الممول"],
      cols: ["المستند الداعم", "المرجع", "مرفق"],
      rows: 3,
      foot: ["المبلغ المطلوب", "القرار", "صاحب القرار"],
    },
  },
};

type Copy = (typeof COPY)["en"];
type Artefact = Copy["offer"] & Partial<{ left: string; right: string; delta: string; basis: string }>;

function Field({ label }: { label: string }) {
  return (
    <div className={styles.field}>
      <span className={styles.label}>{label}</span>
      <span className={styles.blank} />
    </div>
  );
}

function Rows({ cols, rows }: { cols: string[]; rows: number }) {
  return (
    <div className={styles.table}>
      <div className={styles.tableHead}>
        {cols.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      {Array.from({ length: rows }, (_, n) => (
        <div className={styles.tableRow} key={n}>
          {cols.map((c) => (
            <span className={styles.blank} key={c} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function RecordArtefact({
  kind,
  locale = "en",
  logo,
}: {
  kind: ArtefactKind;
  locale?: Locale;
  logo?: string;
}): ReactNode {
  const a = COPY[locale][kind] as Artefact;
  const isPrice = kind === "priceCheck";

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      data-kind={kind}
      aria-label={a.title}
    >
      <article className={styles.sheet}>
        <header className={styles.head}>
          <span className={styles.title}>{a.title}</span>
          <span className={styles.kind}>{a.kind}</span>
        </header>

        <div className={styles.masthead}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.mark} src={logo} alt="" />
          ) : (
            <span className={styles.markBlank} />
          )}
          <div className={styles.refs}>
            {a.refs.map((r) => (
              <Field label={r} key={r} />
            ))}
          </div>
        </div>

        {isPrice ? (
          <div className={styles.pair}>
            <div className={styles.pairCol}>
              <span className={styles.blockTitle}>{a.left ?? ""}</span>
              <span className={styles.blank} />
            </div>
            <div className={styles.pairCol}>
              <span className={styles.blockTitle}>{a.right ?? ""}</span>
              <span className={styles.blank} />
            </div>
            <div className={styles.pairCol} data-delta="true">
              <span className={styles.blockTitle}>{a.delta ?? ""}</span>
              <span className={styles.blank} />
              <span className={styles.label}>{a.basis ?? ""}</span>
              <span className={styles.blank} />
            </div>
          </div>
        ) : null}

        <Rows cols={a.cols} rows={a.rows} />

        <footer className={styles.foot}>
          {a.foot.map((f) => (
            <Field label={f} key={f} />
          ))}
        </footer>
      </article>
    </section>
  );
}

export default RecordArtefact;

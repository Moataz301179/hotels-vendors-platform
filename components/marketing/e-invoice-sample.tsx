"use client";

/**
 * The unified HotelsVendors tax invoice, as a document rather than a picture.
 *
 * Field labels and structure only: issuer and receiver blocks, the tax
 * registration numbers, the invoice and UUID references, the line rows, the
 * tax breakdown, the totals and the signature and QR blocks. Every field is
 * empty on purpose. No amounts, no quantities, no figures.
 */

import type { ReactNode } from "react";
import styles from "./e-invoice-sample.module.css";

export type Locale = "en" | "ar";

const COPY = {
  en: {
    docTitle: "Tax invoice",
    docKind: "Unified e-invoice · ETA",
    issuer: "Issuer",
    receiver: "Receiver",
    name: "Name",
    address: "Address",
    taxNumber: "Tax registration number",
    invoiceNo: "Invoice number",
    uuid: "UUID",
    issued: "Issue date",
    docType: "Invoice type",
    lines: "Lines",
    item: "Item",
    quantity: "Quantity",
    unitPrice: "Unit price",
    lineTotal: "Line total",
    taxBreakdown: "Tax breakdown",
    taxRate: "Rate",
    taxBase: "Base",
    taxAmount: "Tax",
    subtotal: "Subtotal",
    taxTotal: "Tax total",
    total: "Total",
    signature: "Signature",
    qr: "QR",
    page: "Page",
  },
  ar: {
    docTitle: "فاتورة ضريبية",
    docKind: "فاتورة إلكترونية موحدة · ETA",
    issuer: "المُصدر",
    receiver: "المستلم",
    name: "الاسم",
    address: "العنوان",
    taxNumber: "الرقم الضريبي",
    invoiceNo: "رقم الفاتورة",
    uuid: "معرّف UUID",
    issued: "تاريخ الإصدار",
    docType: "نوع الفاتورة",
    lines: "البنود",
    item: "الصنف",
    quantity: "الكمية",
    unitPrice: "سعر الوحدة",
    lineTotal: "إجمالي البند",
    taxBreakdown: "تفصيل الضريبة",
    taxRate: "النسبة",
    taxBase: "الأساس",
    taxAmount: "الضريبة",
    subtotal: "الإجمالي قبل الضريبة",
    taxTotal: "إجمالي الضريبة",
    total: "الإجمالي",
    signature: "التوقيع",
    qr: "رمز الاستجابة",
    page: "صفحة",
  },
};

type Copy = (typeof COPY)["en"];

function Field({ label }: { label: string }) {
  return (
    <div className={styles.field}>
      <span className={styles.label}>{label}</span>
      <span className={styles.blank} />
    </div>
  );
}

function Block({
  title,
  t,
  logo,
}: {
  title: string;
  t: Copy;
  logo?: string;
}) {
  return (
    <div className={styles.block}>
      <span className={styles.blockTitle}>{title}</span>
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.mark} src={logo} alt="" />
      ) : null}
      <Field label={t.name} />
      <Field label={t.address} />
      <Field label={t.taxNumber} />
    </div>
  );
}

export function EInvoiceSample({
  locale = "en",
  logo,
}: {
  locale?: Locale;
  logo?: string;
}): ReactNode {
  const t = COPY[locale];
  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-label={t.docTitle}
    >
      <article className={styles.sheet}>
        <header className={styles.head}>
          <span className={styles.docTitle}>{t.docTitle}</span>
          <span className={styles.docKind}>{t.docKind}</span>
        </header>

        <div className={styles.blocks}>
          <Block title={t.issuer} t={t} logo={logo} />
          <Block title={t.receiver} t={t} />
        </div>

        <div className={styles.refs}>
          <Field label={t.invoiceNo} />
          <Field label={t.uuid} />
          <Field label={t.issued} />
          <Field label={t.docType} />
        </div>

        <div className={styles.lines}>
          <div className={styles.linesHead}>
            <span>{t.item}</span>
            <span>{t.quantity}</span>
            <span>{t.unitPrice}</span>
            <span>{t.lineTotal}</span>
          </div>
          {[0, 1, 2, 3, 4].map((n) => (
            <div className={styles.lineRow} key={n}>
              <span className={styles.blank} />
              <span className={styles.blank} />
              <span className={styles.blank} />
              <span className={styles.blank} />
            </div>
          ))}
        </div>

        <div className={styles.foot}>
          <div className={styles.taxBlock}>
            <span className={styles.blockTitle}>{t.taxBreakdown}</span>
            <div className={styles.taxHead}>
              <span>{t.taxRate}</span>
              <span>{t.taxBase}</span>
              <span>{t.taxAmount}</span>
            </div>
            {[0, 1].map((n) => (
              <div className={styles.taxRow} key={n}>
                <span className={styles.blank} />
                <span className={styles.blank} />
                <span className={styles.blank} />
              </div>
            ))}
          </div>

          <div className={styles.totals}>
            <div className={styles.totalRow}>
              <span>{t.subtotal}</span>
              <span className={styles.blank} />
            </div>
            <div className={styles.totalRow}>
              <span>{t.taxTotal}</span>
              <span className={styles.blank} />
            </div>
            <div className={styles.totalRow} data-strong="true">
              <span>{t.total}</span>
              <span className={styles.blank} />
            </div>
          </div>
        </div>

        <footer className={styles.sign}>
          <div className={styles.signBlock}>
            <span className={styles.label}>{t.signature}</span>
            <span className={styles.signRule} />
          </div>
          <div className={styles.qr}>
            <span className={styles.qrBox} aria-hidden="true" />
            <span className={styles.label}>{t.qr}</span>
          </div>
        </footer>
      </article>
    </section>
  );
}

export default EInvoiceSample;

"use client";

/**
 * The consolidated proof panel: one class, one frame, one state at a time.
 *
 * The class is the purchase record. Its five states (offer, price check,
 * delivery match, tax invoice, funding request) are frames of the same card,
 * and the step strip inside the card marks which one is on screen. The visual
 * carries the frame edge to edge; the words sit beside it.
 *
 * Field labels and the three check sentences are the copy lane's, verbatim.
 */

import type { CSSProperties, ReactNode } from "react";
import styles from "./home-record-flow.module.css";

export type Locale = "en" | "ar";
export type Media = { src?: string; alt?: string };

/** One photograph or screen per state. Each state takes its own image: a file
    is never reused across states. */
export type MediaMap = Partial<Record<1 | 2 | 3 | 4 | 5, Media>>;

const COPY = {
  en: {
    className: "From quote to payment",
    heading: "The purchase stays on one record.",
    line: "Each offer, price check, delivery match, tax invoice and funding request is recorded here.",
    record: "INV-2481 · Supplier A",
    awarded: "Awarded",
    supplier: "Supplier A",
    delivered: "Delivered total",
    unit: "EGP",
    contract: "Contract rate",
    quoted: "Quoted",
    requestRole: "Invoice",
    deltaNote: "12.00 a jar on 6 jars",
    checkSheet: [
      ["Item", "Heinz Classic Mayonnaise 3kg"],
      ["Supplier", "Nile Linen Co."],
      ["Unit", "3kg jar"],
      ["Contract rate", "375.00 EGP"],
    ],
    quoteSheet: [
      ["Item", "Heinz Classic Mayonnaise 3kg"],
      ["Supplier", "Nile Linen Co."],
      ["Quantity", "6 jars"],
      ["Quoted", "387.00 EGP"],
    ],
    matchSheets: [
      {
        chip: "INV-2481",
        role: "Invoice",
        fields: [
          ["Supplier", "Nile Linen Co."],
          ["Goods", "10,620.00 EGP"],
          ["Delivery", "120.00 EGP"],
          ["Total", "10,990.00 EGP"],
        ],
      },
      {
        chip: "PO-2481",
        role: "Order",
        fields: [
          ["Supplier", "Nile Linen Co."],
          ["Goods", "10,620.00 EGP"],
          ["Delivery", "120.00 EGP"],
          ["Quantity", "5 lines"],
        ],
      },
      {
        chip: "GRN-0412",
        role: "Receipt",
        fields: [
          ["Supplier", "Nile Linen Co."],
          ["Quantity", "5 lines"],
          ["Received", "12 cans of tuna"],
          ["Held", "2 cans"],
        ],
      },
    ],
    heldLabel: "Amount held",
    itemLabel: "Item",
    qtyLabel: "Quantity",
    basket: [
      ["Tomatoes 24×400g", "5", "340.00"],
      ["Tuna in oil 1.88kg", "12", "185.00"],
      ["Canola oil 5L", "6", "185.00"],
      ["Heinz Classic Mayonnaise 3kg", "6", "387.00"],
      ["Knorr Bouillon 6×120", "4", "817.00"],
    ],
    heldFigure: "370.00 EGP",
    taxSheet: [
      ["Invoice", "INV-2481"],
      ["Supplier", "Nile Linen Co."],
      ["Goods", "10,620.00 EGP"],
      ["Delivery", "120.00 EGP"],
    ],
    checks: [
      "The invoice matches the order.",
      "The supplier tax number matches.",
      "The buyer tax number matches.",
    ],
    cleared: "Cleared for settlement",
    requestSheet: [
      ["Invoice", "INV-2481"],
      ["Supplier", "Nile Linen Co."],
      ["Amount requested", "10,990.00 EGP"],
    ],
    fundDocs: [
      ["PO-2481", "Order"],
      ["GRN-0412", "Receipt"],
      ["INV-2481", "Tax invoice"],
    ],
    decisionLabel: "Decision",
    decisionValue: "with the funder",
  },
  ar: {
    className: "من العرض إلى السداد",
    heading: "تبقى عملية الشراء على سجل واحد.",
    line: "يُسجل هنا كل عرض وفحص سعر ومطابقة تسليم وفاتورة إلكترونية وطلب تمويل.",
    record: "INV-2481 · المورد أ",
    awarded: "تمت الترسية",
    supplier: "المورد أ",
    delivered: "الإجمالي شامل التوصيل",
    unit: "جنيه",
    contract: "سعر العقد",
    quoted: "المعروض",
    requestRole: "الفاتورة",
    deltaNote: "12.00 جنيه للبرطمان على 6 برطمانات",
    checkSheet: [
      ["الصنف", "مايونيز هاينز كلاسيك 3 كجم"],
      ["المورد", "شركة النيل للبياضات"],
      ["الوحدة", "برطمان 3 كجم"],
      ["سعر العقد", "375.00 جنيه"],
    ],
    quoteSheet: [
      ["الصنف", "مايونيز هاينز كلاسيك 3 كجم"],
      ["المورد", "شركة النيل للبياضات"],
      ["الكمية", "6 برطمانات"],
      ["المعروض", "387.00 جنيه"],
    ],
    matchSheets: [
      {
        chip: "INV-2481",
        role: "الفاتورة",
        fields: [
          ["المورد", "شركة النيل للبياضات"],
          ["البضاعة", "10,620.00 جنيه"],
          ["التوصيل", "120.00 جنيه"],
          ["الإجمالي", "10,990.00 جنيه"],
        ],
      },
      {
        chip: "PO-2481",
        role: "أمر الشراء",
        fields: [
          ["المورد", "شركة النيل للبياضات"],
          ["البضاعة", "10,620.00 جنيه"],
          ["التوصيل", "120.00 جنيه"],
          ["الكمية", "5 بنود"],
        ],
      },
      {
        chip: "GRN-0412",
        role: "محضر الاستلام",
        fields: [
          ["المورد", "شركة النيل للبياضات"],
          ["الكمية", "5 بنود"],
          ["المستلم", "12 علبة تونة"],
          ["المحتجز", "علبتان"],
        ],
      },
    ],
    heldLabel: "المبلغ المحتجز",
    itemLabel: "الصنف",
    qtyLabel: "الكمية",
    basket: [
      ["Tomatoes 24×400g", "5", "340.00"],
      ["Tuna in oil 1.88kg", "12", "185.00"],
      ["Canola oil 5L", "6", "185.00"],
      ["Heinz Classic Mayonnaise 3kg", "6", "387.00"],
      ["Knorr Bouillon 6×120", "4", "817.00"],
    ],
    heldFigure: "370.00 جنيه",
    taxSheet: [
      ["الفاتورة", "INV-2481"],
      ["المورد", "شركة النيل للبياضات"],
      ["البضاعة", "10,620.00 جنيه"],
      ["التوصيل", "120.00 جنيه"],
    ],
    checks: [
      "الفاتورة مطابقة لأمر الشراء.",
      "الرقم الضريبي للمورد مطابق.",
      "الرقم الضريبي للمشتري مطابق.",
    ],
    cleared: "مفرج عنها للتسوية",
    requestSheet: [
      ["الفاتورة", "INV-2481"],
      ["المورد", "شركة النيل للبياضات"],
      ["المبلغ المطلوب", "10,990.00 جنيه"],
    ],
    fundDocs: [
      ["PO-2481", "أمر الشراء"],
      ["GRN-0412", "محضر الاستلام"],
      ["INV-2481", "الفاتورة الإلكترونية"],
    ],
    decisionLabel: "القرار",
    decisionValue: "لدى الممول",
  },
} as const;

type Copy = (typeof COPY)["en"] | (typeof COPY)["ar"];

function Icon({ i }: { i: number }) {
  return (
    <svg className={styles.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
      {i === 0 ? (
        <>
          <path d="M3 1.5h6l4 4v9H3z" />
          <path d="M9 1.5v4h4" />
          <path d="M5.5 9h5M5.5 11.5h3" />
        </>
      ) : null}
      {i === 1 ? (
        <>
          <path d="M1.5 7.5 7.5 1.5H14.5v7L8.5 14.5z" />
          <circle cx="11.4" cy="4.6" r="1.1" />
        </>
      ) : null}
      {i === 2 ? <path d="M2.5 8.5 6 12l7.5-8" /> : null}
      {i === 3 ? (
        <>
          <path d="M8 1.5v8" />
          <path d="M4.8 6.6 8 9.8l3.2-3.2" />
          <path d="M1.8 13.5h12.4" />
        </>
      ) : null}
    </svg>
  );
}

function Check() {
  return (
    <svg className={styles.tick} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M2.5 8.5 6 12l7.5-8" />
    </svg>
  );
}

/* Five states run across four steps, so the mark travels the line: the
   dot sits at the state's own point and each step lights as it is passed. */
function Strip({ state }: { state: number }) {
  const p = (state - 1) / 4;
  const steps = p * 3;
  const parked = Math.abs(steps - Math.round(steps)) < 0.001;
  return (
    <div className={styles.strip} aria-hidden="true" style={{ "--p": p } as CSSProperties}>
      <span className={styles.stripLine} />
      <span className={styles.stripFill} />
      {[0, 1, 2, 3].map((i) => (
        <span
          className={styles.stripStep}
          key={i}
          data-done={steps >= i - 0.001 ? "true" : "false"}
          data-current={parked && i === Math.round(steps) ? "true" : "false"}
        >
          <Icon i={i} />
        </span>
      ))}
      {parked ? null : <span className={styles.stripDot} />}
    </div>
  );
}

/* The slot a bought photograph or a real screen drops into: a panel in the
   record's own row, the size of a sheet, so the picture reads as an object on
   the desk beside the documents. Empty, the row closes up and nothing moves. */
function MediaPanel({ src, alt }: { src?: string; alt?: string }) {
  if (!src) return null;
  return (
    <figure className={styles.mediaPanel}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.mediaImg} src={src} alt={alt ?? ""} />
    </figure>
  );
}

function Fields({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <dl className={styles.fields}>
      {rows.map(([k, v]) => (
        <div className={styles.fieldRow} key={k}>
          <dt>{k}</dt>
          <dd>
            <bdi>{v}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Visual({ state, t, media }: { state: number; t: Copy; media?: Media }) {
  if (state === 1) {
    return (
      <div
        className={styles.visual}
        data-visual="photo"
        data-media={media?.src ? "true" : "false"}
      >
        {media?.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.photo} src={media.src} alt={media.alt ?? ""} />
        ) : (
          /* with no photograph the offer stands in for it: the basket's own
             lines, so the frame is never an empty field */
          <div className={styles.offerSheet}>
            <div className={styles.offerHead}>
              <span>{t.itemLabel}</span>
              <span>{t.qtyLabel}</span>
              <span>{t.quoted}</span>
            </div>
            {t.basket.map(([item, qty, price]) => (
              <div className={styles.offerRow} key={item}>
                <span className={styles.offerItem}>
                  <bdi>{item}</bdi>
                </span>
                <span>
                  <bdi>{qty}</bdi>
                </span>
                <span>
                  <bdi>{price}</bdi>
                </span>
              </div>
            ))}
          </div>
        )}
        <div className={styles.photoBand}>
          <span className={styles.bandLabel}>{t.awarded}</span>
          <span className={styles.bandName}>{t.supplier}</span>
          <span className={styles.bandFigure}>
            10,740.00<i>{t.unit}</i>
          </span>
          <span className={styles.bandFoot}>{t.delivered}</span>
        </div>
      </div>
    );
  }

  if (state === 2) {
    return (
      <div
        className={styles.visual}
        data-visual="split"
        data-media={media?.src ? "true" : "false"}
      >
        <div className={styles.sheetCol}>
          <span className={styles.sheetRole}>{t.contract}</span>
          <Fields rows={t.checkSheet} />
          <span className={styles.sheetFigure}>
            375.00<i>{t.unit}</i>
          </span>
        </div>
        <div className={styles.deltaCol}>
          <span className={styles.deltaFigure}>
            + 72.00<i>{t.unit}</i>
          </span>
          <span className={styles.deltaNote}>{t.deltaNote}</span>
        </div>
        <div className={styles.sheetCol}>
          <span className={styles.sheetRole}>{t.quoted}</span>
          <Fields rows={t.quoteSheet} />
          <span className={styles.sheetFigure}>
            387.00<i>{t.unit}</i>
          </span>
        </div>
        <MediaPanel src={media?.src} alt={media?.alt} />
      </div>
    );
  }

  if (state === 3) {
    return (
      <div
        className={styles.visual}
        data-visual="docs"
        data-media={media?.src ? "true" : "false"}
      >
        <div className={styles.docCols} data-media={media?.src ? "true" : "false"}>
          {t.matchSheets.map((sheet) => (
            <div className={styles.docCol} key={sheet.chip}>
              <span className={styles.docChip}>
                <bdi>{sheet.chip}</bdi>
              </span>
              <span className={styles.docRole}>{sheet.role}</span>
              <Fields rows={sheet.fields} />
            </div>
          ))}
          <MediaPanel src={media?.src} alt={media?.alt} />
        </div>
        <div className={styles.heldBand}>
          <span className={styles.heldLabel}>{t.heldLabel}</span>
          <span className={styles.heldFigure}>
            <bdi>{t.heldFigure}</bdi>
          </span>
        </div>
      </div>
    );
  }

  if (state === 4) {
    return (
      <div
        className={styles.visual}
        data-visual="invoice"
        data-media={media?.src ? "true" : "false"}
      >
        <div className={styles.invoiceCol}>
          <Fields rows={t.taxSheet} />
          <span className={styles.fundFigure}>
            10,990.00<i>{t.unit}</i>
          </span>
        </div>
        <div className={styles.checkCol}>
          {t.checks.map((check) => (
            <div className={styles.checkRow} key={check}>
              <span className={styles.checkMark}>
                <Check />
              </span>
              <span className={styles.checkText}>{check}</span>
            </div>
          ))}
          <span className={styles.cleared}>{t.cleared}</span>
        </div>
        <MediaPanel src={media?.src} alt={media?.alt} />
      </div>
    );
  }

  return (
    <div
      className={styles.visual}
      data-visual="funding"
      data-media={media?.src ? "true" : "false"}
    >
      <div className={styles.requestCol}>
        <Fields rows={t.requestSheet} />
        <span className={styles.fundFigure}>
          10,990.00<i>{t.unit}</i>
        </span>
      </div>
      <div className={styles.docsCol}>
        {t.fundDocs.map(([chip, role]) => (
          <div className={styles.fundDoc} key={chip}>
            <span className={styles.docChip}>
              <bdi>{chip}</bdi>
            </span>
            <span className={styles.docRole}>{role}</span>
          </div>
        ))}
      </div>
      <MediaPanel src={media?.src} alt={media?.alt} />
      <div className={styles.decisionBand}>
        <span className={styles.decisionLabel}>{t.decisionLabel}</span>
        <span className={styles.decisionValue}>{t.decisionValue}</span>
      </div>
    </div>
  );
}

export function RecordStripGallery({ locale = "en" }: { locale?: Locale }): ReactNode {
  const t = COPY[locale];
  return (
    <section className={styles.root} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <div className={styles.gallery}>
        {[1, 2, 3, 4, 5].map((n) => (
          <div className={styles.galleryRow} key={n}>
            <span className={styles.galleryNum}>{String(n).padStart(2, "0")}</span>
            <div className={styles.galleryStrip}>
              <Strip state={n} />
            </div>
          </div>
        ))}
        <div className={styles.galleryCaption}>{t.className}</div>
      </div>
    </section>
  );
}

const STATES = [1, 2, 3, 4, 5] as const;

export function HomeRecordFlow({
  locale = "en",
  progress = 0,
  staticMode = false,
  media,
}: {
  locale?: Locale;
  /** 0 to 1 across the five states. Renders a fixed state; the shell drives it
      from scroll and passes a value for tests and stills. */
  progress?: number;
  /** Renders the five states stacked at full opacity. The shell's
      reduced-motion branch renders this instead of animating. */
  staticMode?: boolean;
  media?: MediaMap;
}): ReactNode {
  const t = COPY[locale];
  const clamped = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const active = Math.round(clamped * (STATES.length - 1)) + 1;

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      data-static={staticMode ? "true" : "false"}
      aria-label={t.className}
    >
      <div className={styles.stage}>
        {STATES.map((n) => (
          <article
            className={styles.panel}
            key={n}
            data-state={n}
            data-active={n === active ? "true" : "false"}
            aria-hidden={staticMode ? undefined : n !== active}
          >
            <div className={styles.card}>
              <header className={styles.head}>
                <div className={styles.headMain}>
                  <span className={styles.className}>{t.className}</span>
                  <span className={styles.record}>{t.record}</span>
                </div>
                <div className={styles.headText}>
                  <h3 className={styles.heading}>{t.heading}</h3>
                  <p className={styles.line}>{t.line}</p>
                </div>
              </header>
              <Strip state={n} />
              <Visual state={n} t={t} media={media?.[n]} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default HomeRecordFlow;

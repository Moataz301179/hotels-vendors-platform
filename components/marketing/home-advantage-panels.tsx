"use client";

/**
 * Section 6 of the homepage: the five advantage panels.
 *
 * Rebuilt to the copy lane's 07:40 rewrite. One idea per panel, carried by the
 * visual rather than by a table: the delivered total decides the offer, the
 * delta against the contract decides the price, three documents decide the
 * payment, three checks decide the ETA, three attachments decide the funding.
 *
 * Numbers are the copy lane's own. Nothing is added to them.
 *
 * Panel 06 is not in this file yet. It is the export screen: one approved
 * order leaving as a single file with cost code, department, supplier, VAT
 * split and ETA UUID, CSV and XLSX. The export is a build item on the VPS
 * lane; panel 06 is built to that build's real field list once it lands, so
 * nothing here claims a screen before the field list exists.
 *
 * To add it: push a sixth screen onto `screens` and a sixth entry onto
 * `panels`. The section takes as many as it is given.
 *
 * Locale is a prop so the Arabic page is a real RTL layout, not a runtime flip.
 */

import { EditorialReveal, StaggerIndex, StaggerIndexItem } from "./motion-primitives";
import styles from "./home-advantage-panels.module.css";

type Locale = "en" | "ar";

function Check() {
  return (
    <svg className={styles.check} width="13" height="13" viewBox="0 0 13 13" aria-hidden="true" focusable="false">
      <path d="M2 7.2 5 10l6-6.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

type Panel = {
  number: string;
  h3: string;
  line: string;
};

const COPY = {
  en: {
    panels: [
      {
        number: "01",
        h3: "Same list to every supplier, so the prices compare.",
        line: "One requirement goes to every supplier, and every offer prices it, so no supplier quotes a different specification.",
      },
      {
        number: "02",
        h3: "The price is checked before you approve it.",
        line: "Each line is shown against the contract rate and the last price paid, before it goes to an approver.",
      },
      {
        number: "03",
        h3: "You pay only for what arrived.",
        line: "Each invoice line is checked against your order and the goods receipt. Anything short is held from payment until it is resolved.",
      },
      {
        number: "04",
        h3: "The receipt and the ETA invoice are matched before you pay.",
        line: "The invoice UUID and both tax numbers are compared with the record, and any mismatch is resolved before settlement.",
      },
      {
        number: "05",
        h3: "A funder pays against that record, so your cash stays in the hotel.",
        line: "The order, the receipt and the e-invoice are attached to the request, so the funder decides on the documents.",
      },
    ] as Panel[],

    offers: {
      requirement: [
        "Canned tomatoes 24×400g",
        "Tuna in oil 1.88kg",
        "Canola oil 5L",
        "Mayonnaise 3kg",
        "Bouillon cubes",
      ],
      columns: { goods: "Goods", delivery: "Delivery", delivered: "Delivered" },
      awarded: "Awarded",
      rows: [
        { supplier: "Supplier A", goods: "10,620.00", delivery: "120.00", delivered: "10,740.00", state: "awarded" },
        { supplier: "Supplier B", goods: "10,480.00", delivery: "340.00", delivered: "10,820.00", state: "lowest" },
        { supplier: "Supplier C", goods: "10,750.00", delivery: "260.00", delivered: "11,010.00", state: "plain" },
      ],
      lowestLabel: "Lowest goods line, lost on delivery",
    },

    cost: {
      item: "Heinz Classic Mayonnaise 3kg",
      meta: "6 jars · EGP per jar",
      contract: { label: "Contract rate", value: "375.00" },
      quoted: { label: "Quoted", value: "387.00" },
      delta: "+ EGP 72.00",
      deltaLabel: "12.00 a jar on 6 jars, flagged before approval",
    },

    matching: {
      documents: ["INV-2481", "PO-2481", "GRN-0412"],
      columns: ["Invoice", "Order", "Receipt"],
      rows: [
        { item: "Canned tomatoes 24×400g", qty: ["5", "5", "5"], state: "released", note: "Released" },
        { item: "Tuna in oil 1.88kg", qty: ["14", "12", "12"], state: "held", note: "2 cans held" },
        { item: "Mayonnaise 3kg", qty: ["6", "6", "6"], state: "released", note: "Released" },
      ],
      foot: "EGP 370.00 of this invoice is held until the two cans are resolved.",
      explain: "Ordered, received, then invoiced. On every line, the three quantities must agree before that line is released for payment.",
      summary: "Released: tomatoes and mayonnaise. Held: tuna, two cans short.",
      toggle: { label: "Shortage state", held: "Held", resolved: "Resolved" },
      releasedNote: "Released",
      footResolved:
        "Nothing is held. The credit note brings the invoice back to the receipt, and the line is released.",
      summaryResolved: "Released: all three lines. Nothing held.",
    },

    eta: {
      invoice: "INV-2481",
      supplier: "Nile Linen Co.",
      buyer: "Hurghada Resort",
      checks: ["UUID matched", "Supplier tax number matched", "Buyer tax number matched"],
      cleared: "Cleared for settlement",
      toggle: { label: "Comparison state", matched: "Matched", mismatch: "Mismatch" },
      mismatchChecks: ["UUID matched", "Supplier tax number matched", "Buyer tax number does not match"],
      mismatchState: "Held until the buyer tax number is corrected.",
    },

    funding: {
      invoice: "INV-2481",
      amount: "10,990.00",
      attached: ["Order", "Receipt", "E-invoice"],
      attachedLabel: "attached",
      unit: "EGP",
      decision: "Decision with the funder",
    },
  },
  /* The copy lane's Arabic, verbatim. Long "·" lines are laid out into the
     same slots as the English: the separator the copy uses between label and
     value is the layout's own column break, so nothing is reworded. */
  ar: {
    panels: [
      {
        number: "01",
        h3: "كل مورد يسعّر المتطلب نفسه.",
        line: "يُرسل متطلب واحد إلى كل الموردين، ويسعّره كل عرض، فلا يقدّم أي مورد مواصفة مختلفة.",
      },
      {
        number: "02",
        h3: "يُفحص السعر قبل أن تعتمده.",
        line: "يُعرض كل بند مقابل سعر العقد وآخر سعر مدفوع، قبل أن يصل إلى المعتمد.",
      },
      {
        number: "03",
        h3: "تدفع مقابل ما وصل.",
        line: "تُقارن الفاتورة بأمر الشراء ومحضر الاستلام، بنداً ببند، قبل الإفراج عنها.",
      },
      {
        number: "04",
        h3: "تُفحص الفاتورة مقابل ETA قبل السداد.",
        line: "يُقارن رقم الفاتورة UUID والرقمان الضريبيان بالسجل، ويُحل أي اختلاف قبل التسوية.",
      },
      {
        number: "05",
        h3: "يرى الممول المستندات المرتبطة بالفاتورة.",
        line: "تُرفق أوامر الشراء والاستلام والفاتورة الإلكترونية بالطلب، فيقرر الممول على المستندات.",
      },
    ],

    offers: {
      requirement: [
        "طماطم معلبة 24×400 جم",
        "تونة في الزيت 1.88 كجم",
        "زيت كانولا 5 لتر",
        "مايونيز 3 كجم",
        "مكعبات مرقة",
      ],
      columns: { goods: "بضاعة", delivery: "توصيل", delivered: "شامل التوصيل" },
      awarded: "مرسى",
      rows: [
        { supplier: "المورد أ", goods: "10,620.00", delivery: "120.00", delivered: "10,740.00", state: "awarded" },
        { supplier: "المورد ب", goods: "10,480.00", delivery: "340.00", delivered: "10,820.00", state: "lowest" },
        { supplier: "المورد ج", goods: "10,750.00", delivery: "260.00", delivered: "11,010.00", state: "plain" },
      ],
      lowestLabel: "الأرخص في البضاعة، وخسر بالتوصيل",
    },

    cost: {
      item: "مايونيز هاينز كلاسيك 3 كجم",
      meta: "6 برطمانات · جنيه للبرطمان",
      contract: { label: "سعر العقد", value: "375.00" },
      quoted: { label: "المعروض", value: "387.00" },
      delta: "72.00 جنيهاً",
      deltaLabel: "12.00 جنيهاً للبرطمان على 6 برطمانات · يُبلَّغ قبل الاعتماد",
    },

    matching: {
      documents: ["INV-2481 مقابل PO-2481 وGRN-0412"],
      columns: ["مفوتر", "مطلوب", "مستلم"],
      rows: [
        { item: "طماطم معلبة 24×400 جم", qty: ["5", "5", "5"], state: "released", note: "مُفرج عنها" },
        { item: "تونة في الزيت 1.88 كجم", qty: ["14", "12", "12"], state: "held", note: "علبتان محتجزتان" },
        { item: "مايونيز 3 كجم", qty: ["6", "6", "6"], state: "released", note: "مُفرج عنها" },
      ],
      foot: "يبقى 370.00 جنيهاً من هذه الفاتورة محتجزاً حتى تُسوّى العلبتان.",
      explain: "طلب، ثم استلام، ثم فاتورة. يجب أن تتطابق الكميات الثلاث في كل بند قبل إفراج الدفع عن ذلك البند.",
      summary: "أُفرج عن الطماطم والمايونيز. وحُجزت التونة: علبتان ناقصتان.",
      toggle: { label: "حالة النقص", held: "محتجز", resolved: "مُسوّى" },
      releasedNote: "مُفرج عنها",
      footResolved: "لا شيء محتجز. يُعيد إشعار الدائن الفاتورة إلى المحضر، ويُفرج عن البند.",
      summaryResolved: "أُفرج عن البنود الثلاثة. لا شيء محتجز.",
    },

    eta: {
      invoice: "INV-2481",
      supplier: "شركة النيل للبياضات",
      buyer: "منتجع الغردقة",
      checks: ["رقم UUID مطابق في ETA", "الرقم الضريبي للمورد مطابق", "الرقم الضريبي للمشتري مطابق"],
      cleared: "مفرج عنها للتسوية",
      toggle: { label: "حالة المطابقة", matched: "مطابق", mismatch: "غير مطابق" },
      mismatchChecks: ["رقم UUID مطابق في ETA", "الرقم الضريبي للمورد مطابق", "الرقم الضريبي للمشتري غير مطابق"],
      mismatchState: "محتجز حتى يُصحَّح الرقم الضريبي للمشتري.",
    },

    funding: {
      invoice: "طلب تمويل · INV-2481",
      amount: "10,990.00",
      attached: [
        "أمر الشراء PO-2481 مرفق",
        "محضر الاستلام GRN-0412 مرفق",
        "الفاتورة الإلكترونية INV-2481 مرفقة",
      ],
      attachedLabel: "",
      unit: "جنيهاً",
      decision: "القرار عند الممول",
    },
  },
};

type Copy = typeof COPY.en;

/* Mixed-direction line: isolate each Latin/number run so an Arabic conjunction
   written directly against an id ("\u0648GRN-0412") keeps a visible gap instead of
   fusing into one token. The copy string itself is untouched. */


/* The mismatch mark. Glyph and weight carry the state, never colour alone. */
function FundingScreen({ t }: { t: Copy["funding"] }) {
  return (
    <div className={styles.card}>
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{t.invoice}</span>
        <span className={styles.cardMeta}>{t.unit}</span>
      </header>
      <div className={styles.fundingAmount}>{t.amount}</div>
      <div className={styles.attachRow}>
        {t.attached.map((doc) => (
          <span className={styles.attach} key={doc}>
            <Check />
            {doc}
          </span>
        ))}
        {t.attachedLabel ? <span className={styles.attachLabel}>{t.attachedLabel}</span> : null}
      </div>
      <div className={styles.cardState}>{t.decision}</div>
    </div>
  );
}

export function HomeAdvantagePanels({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const gridTitle = locale === "ar" ? "ضوابط مدمجة لهامش الربح والاستلام والضرائب." : "Built-in margin, receiving, and tax controls.";
  const fundingTitle = locale === "ar" ? "يمول الممول مقابل ذلك السجل، فيبقى نقدك داخل الفندق." : "A funder pays against that record, so your cash stays in the hotel.";
  const hotelBenefit = locale === "ar"
    ? "للفنادق: يُسرَّع الدفع من التمويل ويبقى نقدك التشغيلي داخل الفندق."
    : "Hotels: payment is funded against the verified record, so operating cash stays in the hotel.";
  const supplierBenefit = locale === "ar"
    ? "للموردين: تسوية خلال 48 ساعة مقابل سجل موثّق، دون انتظار شروط دفع طويلة."
    : "Suppliers: settle in 48 hours against a verified record, instead of waiting out long payment terms.";
  const fundingCta = locale === "ar" ? "إنشاء حساب" : "Create account";
  const fundingNote = locale === "ar"
    ? "قرار التمويل يبقى للممول."
    : "Funding decisions rest with the funder.";

  return (
    <section className={styles.root} data-section="five-cards" dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className={styles.deckShell}>
        <EditorialReveal><h2 className={styles.gridTitle}>{gridTitle}</h2></EditorialReveal>
        <StaggerIndex className={styles.govGrid}>
          {t.panels.slice(0, 4).map((panel, index) => (
            <StaggerIndexItem className={styles.govCell} key={panel.number} as="article">
              <p className={styles.govKicker}>{panel.number}</p>
              <h3 className={styles.govTitle}>{panel.h3}</h3>
              <p className={styles.line}>{panel.line}</p>
              {index === 1 ? (
                <p className={styles.protectedCallout}>
                  {locale === "ar"
                    ? "محمي قبل الدفع: 442.00 جنيه — انحراف المايونيز 72.00 جنيه + احتجاز التونة 370.00 جنيه."
                    : "Protected before payment: EGP 442.00 — mayonnaise variance EGP 72.00 + tuna hold EGP 370.00."}
                </p>
              ) : null}
            </StaggerIndexItem>
          ))}
        </StaggerIndex>
        <EditorialReveal className={styles.fundingShowcase} aria-label="INV-2481">
          <div className={styles.fundingCopy}>
            <p className={styles.govKicker}>05</p>
            <h3 className={styles.govTitle}>{fundingTitle}</h3>
            <p className={styles.fundingBenefit}>{hotelBenefit}</p>
            <p className={styles.fundingBenefit}>{supplierBenefit}</p>
            <p className={styles.fundingNote}>{fundingNote}</p>
            <a className={styles.fundingCta} href="/register?type=hotel">{fundingCta}</a>
          </div>
          <div className={styles.stage}>{<FundingScreen t={t.funding} />}</div>
        </EditorialReveal>
      </div>
    </section>
  );
}
export default HomeAdvantagePanels;

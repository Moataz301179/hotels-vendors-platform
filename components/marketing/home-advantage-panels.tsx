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
        h3: "Every supplier prices the same requirement.",
        line: "One requirement goes to every supplier, and every offer prices it, so no supplier quotes a different specification.",
      },
      {
        number: "02",
        h3: "The price is checked before you approve it.",
        line: "Each line is shown against the contract rate and the last price paid, before it goes to an approver.",
      },
      {
        number: "03",
        h3: "You pay for what arrived.",
        line: "The invoice is compared with the order and the receipt, line by line, before it is released.",
      },
      {
        number: "04",
        h3: "The invoice is checked against ETA before payment.",
        line: "The invoice UUID and both tax numbers are compared with the record, and any mismatch is resolved before settlement.",
      },
      {
        number: "05",
        h3: "A funder sees the documents behind the invoice.",
        line: "The order, the receipt and the e-invoice are attached to the request, so the funder decides on the documents.",
      },
    ] as Panel[],

    offers: {
      item: "200 bath towels · 70×140",
      awarded: "Awarded",
      rows: [
        { supplier: "Supplier A", total: "19,200", note: "", state: "awarded" },
        { supplier: "Supplier B", total: "19,800", note: "", state: "plain" },
        {
          supplier: "Supplier C",
          total: "20,400",
          note: "18,900 goods + 1,500 delivery",
          state: "cheapest",
        },
      ],
      cheapestLabel: "Lowest goods price, lost on the delivered total",
      deliveredLabel: "delivered",
    },

    cost: {
      item: "Bed linen, king · 120 pieces",
      contract: { label: "Contract rate", value: "33,600", width: 88 },
      quoted: { label: "Quoted", value: "35,880", width: 94 },
      delta: "+ EGP 2,280",
      deltaLabel: "above contract, flagged before approval",
    },

    matching: {
      documents: ["INV-2481", "PO-2481", "GRN-0412"],
      columns: ["Invoice", "Order", "Receipt"],
      rows: [
        { item: "Bath towels", qty: ["200", "200", "200"], state: "released", note: "Released" },
        { item: "Bed linen", qty: ["135", "133", "135"], state: "held", note: "EGP 598 held" },
      ],
      foot: "EGP 598 is held until the missing two units are resolved.",
    },

    eta: {
      invoice: "INV-2481",
      supplier: "Nile Linen Co.",
      buyer: "Hurghada Resort",
      checks: ["UUID matched", "Supplier tax number matched", "Buyer tax number matched"],
      cleared: "Cleared for settlement",
    },

    funding: {
      invoice: "INV-2481",
      amount: "84,320",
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
      item: "200 منشفة حمام · 70×140",
      awarded: "مرسى",
      rows: [
        { supplier: "المورد أ", total: "19,200", note: "", state: "awarded" },
        { supplier: "المورد ب", total: "19,800", note: "", state: "plain" },
        {
          supplier: "المورد ج",
          total: "20,400",
          note: "18,900 جنيه بضاعة + 1,500 جنيه توصيل",
          state: "cheapest",
        },
      ],
      cheapestLabel: "الأرخص في البضاعة، وخسر بالتوصيل",
      deliveredLabel: "جنيه شامل التوصيل",
    },

    cost: {
      item: "شراشف سرير كينغ · 120 قطعة",
      contract: { label: "سعر العقد", value: "33,600", width: 88 },
      quoted: { label: "المعروض", value: "35,880", width: 94 },
      delta: "2,280 جنيهاً",
      deltaLabel: "أعلى من العقد · يُبلَّغ قبل الاعتماد",
    },

    matching: {
      documents: ["INV-2481 مقابل PO-2481 وGRN-0412"],
      columns: ["مطلوب", "مستلم", "مفوتر"],
      rows: [
        { item: "مناشف الحمام", qty: ["200", "200", "200"], state: "released", note: "مُفرج عنها" },
        { item: "شراشف السرير", qty: ["135", "133", "135"], state: "held", note: "598 جنيهاً محتجز" },
      ],
      foot: "يبقى 598 جنيهاً محتجزاً حتى تُسوّى الوحدتان.",
    },

    eta: {
      invoice: "INV-2481",
      supplier: "شركة النيل للبياضات",
      buyer: "منتجع الغردقة",
      checks: ["رقم UUID مطابق في ETA", "الرقم الضريبي للمورد مطابق", "الرقم الضريبي للمشتري مطابق"],
      cleared: "مفرج عنها للتسوية",
    },

    funding: {
      invoice: "طلب تمويل · INV-2481",
      amount: "84,320",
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

function OffersScreen({ t }: { t: Copy["offers"] }) {
  return (
    <div className={styles.card}>
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{t.item}</span>
      </header>
      <div className={styles.offerStack}>
        {t.rows.map((row) => (
          <div className={styles.offerRow} key={row.supplier} data-state={row.state}>
            <div className={styles.offerWho}>
              <span className={styles.offerName}>{row.supplier}</span>
              {row.note ? <span className={styles.offerNote}>{row.note}</span> : null}
            </div>
            <div className={styles.offerMoney}>
              <b>{row.total}</b>
              <span>{t.deliveredLabel}</span>
            </div>
            <span className={styles.offerState}>
              {row.state === "awarded" ? t.awarded : row.state === "cheapest" ? t.cheapestLabel : ""}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CostScreen({ t }: { t: Copy["cost"] }) {
  return (
    <div className={styles.card}>
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{t.item}</span>
      </header>
      <div className={styles.costBody}>
        <div className={styles.barRow}>
          <span className={styles.barLabel}>{t.contract.label}</span>
          <span className={styles.barTrack}>
            <i style={{ width: `${t.contract.width}%` }} />
          </span>
          <span className={styles.barValue}>{t.contract.value}</span>
        </div>
        <div className={styles.barRow} data-tone="flag">
          <span className={styles.barLabel}>{t.quoted.label}</span>
          <span className={styles.barTrack}>
            <i style={{ width: `${t.quoted.width}%` }} />
          </span>
          <span className={styles.barValue}>{t.quoted.value}</span>
        </div>
        <div className={styles.delta}>
          <b>{t.delta}</b>
          <span>{t.deltaLabel}</span>
        </div>
      </div>
    </div>
  );
}

/* Mixed-direction line: isolate each Latin/number run so an Arabic conjunction
   written directly against an id ("\u0648GRN-0412") keeps a visible gap instead of
   fusing into one token. The copy string itself is untouched. */
const LATIN_RUN = /([A-Za-z0-9][A-Za-z0-9._/-]*)/g;

function DocLabel({ text }: { text: string }) {
  return (
    <>
      {text.split(LATIN_RUN).map((part, index) =>
        index % 2 === 1 ? (
          <bdi className={styles.docLatin} key={index}>
            {part}
          </bdi>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

function MatchingScreen({ t }: { t: Copy["matching"] }) {
  return (
    <div className={styles.card}>
      <header className={styles.cardHead}>
        <div className={styles.docSet} aria-hidden="true">
          {t.documents.map((doc) => (
            <span className={styles.doc} key={doc}>
              <DocLabel text={doc} />
            </span>
          ))}
        </div>
      </header>
      <div className={styles.matchHead} aria-hidden="true">
        <span />
        {t.columns.map((column) => (
          <span key={column}>{column}</span>
        ))}
        <span />
      </div>
      {t.rows.map((row) => (
        <div className={styles.matchRow} key={row.item} data-state={row.state}>
          <span className={styles.matchItem}>{row.item}</span>
          {row.qty.map((q, index) => (
            <span className={styles.matchQty} key={`${row.item}-${index}`}>
              {q}
            </span>
          ))}
          <span className={styles.matchState}>{row.note}</span>
        </div>
      ))}
      {t.foot ? <div className={styles.cardFoot}>{t.foot}</div> : null}
    </div>
  );
}

function EtaScreen({ t }: { t: Copy["eta"] }) {
  return (
    <div className={styles.card}>
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{t.invoice}</span>
        <span className={styles.cardMeta}>
          {t.supplier} · {t.buyer}
        </span>
      </header>
      <div className={styles.checkList}>
        {t.checks.map((check) => (
          <div className={styles.checkRow} key={check}>
            <span className={styles.checkMark}>
              <Check />
            </span>
            <span>{check}</span>
          </div>
        ))}
      </div>
      <div className={styles.cardState}>{t.cleared}</div>
    </div>
  );
}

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
  const screens = [
    <OffersScreen key="offers" t={t.offers} />,
    <CostScreen key="cost" t={t.cost} />,
    <MatchingScreen key="matching" t={t.matching} />,
    <EtaScreen key="eta" t={t.eta} />,
    <FundingScreen key="funding" t={t.funding} />,
  ];

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-label={locale === "ar" ? "ما تحمله المنصة" : "What the record covers"}
    >
      {t.panels.map((panel, index) => (
        <article className={styles.panel} key={panel.number}>
          <div className={styles.copy}>
            <span className={styles.number} aria-hidden="true">
              {panel.number}
            </span>
            <h3 className={styles.h3}>{panel.h3}</h3>
            <p className={styles.line}>{panel.line}</p>
          </div>
          <div className={styles.stage}>{screens[index]}</div>
        </article>
      ))}
    </section>
  );
}

export default HomeAdvantagePanels;

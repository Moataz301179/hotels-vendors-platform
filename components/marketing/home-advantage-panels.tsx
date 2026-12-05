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
      requirement: [
        "Canned tomatoes 24×400g",
        "Tuna in oil 1.88kg",
        "Canola oil 5L",
        "Mayonnaise 3kg",
        "Bouillon cubes",
      ],
      columns: { goods: "Goods", delivery: "Delivery", delivered: "Delivered" },
      awarded: "Awarded",
      unit: "EGP",
      rows: [
        { supplier: "Supplier A", goods: "10,620.00", delivery: "120.00", delivered: "10,740.00", state: "awarded" },
        { supplier: "Supplier B", goods: "10,480.00", delivery: "340.00", delivered: "10,820.00", state: "lowest" },
        { supplier: "Supplier C", goods: "10,750.00", delivery: "260.00", delivered: "11,010.00", state: "plain" },
      ],
      lowestLabel: "Lowest goods, lost on delivery",
    },

    cost: {
      item: "Heinz Classic Mayonnaise 3kg",
      meta: "6 jars · EGP per jar",
      unit: "EGP",
      contract: { label: "Contract rate", value: "375.00" },
      quoted: { label: "Quoted", value: "387.00" },
      delta: "+ EGP 72.00",
      deltaLabel: "12.00 a jar on 6 jars, flagged before approval",
    },

    matching: {
      documents: ["INV-2481", "PO-2481", "GRN-0412"],
      columns: ["Invoice", "Order", "Receipt"],
      rows: [
        { item: "Canned tomatoes 24×400g", unit: "case", qty: ["5", "5", "5"], state: "released", note: "Released" },
        { item: "Tuna in oil 1.88kg", unit: "can", qty: ["14", "12", "12"], state: "held", note: "2 cans held" },
        { item: "Mayonnaise 3kg", unit: "jar", qty: ["6", "6", "6"], state: "released", note: "Released" },
      ],
      foot: "EGP 370.00 of this invoice is held until the two cans are resolved.",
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
      unit: "جنيهاً",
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
      unit: "جنيهاً",
      contract: { label: "سعر العقد", value: "375.00" },
      quoted: { label: "المعروض", value: "387.00" },
      delta: "72.00 جنيهاً",
      deltaLabel: "12.00 جنيهاً للبرطمان على 6 برطمانات · يُبلَّغ قبل الاعتماد",
    },

    matching: {
      documents: ["INV-2481 مقابل PO-2481 وGRN-0412"],
      columns: ["مفوتر", "مطلوب", "مستلم"],
      rows: [
        { item: "طماطم معلبة 24×400 جم", unit: "كرتونة", qty: ["5", "5", "5"], state: "released", note: "مُفرج عنها" },
        { item: "تونة في الزيت 1.88 كجم", unit: "علبة", qty: ["14", "12", "12"], state: "held", note: "علبتان محتجزتان" },
        { item: "مايونيز 3 كجم", unit: "برطمان", qty: ["6", "6", "6"], state: "released", note: "مُفرج عنها" },
      ],
      foot: "يبقى 370.00 جنيهاً من هذه الفاتورة محتجزاً حتى تُسوّى العلبتان.",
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

/* The order as one line: requirement, offer, approval, payment. Four steps,
   four marks, and a quiet dot that travels the line so the eye follows the
   order rather than reading four separate boxes. Icons only, because every
   word on these panels is the copy lane's. */
function Flow({ step }: { step: number }) {
  return (
    <div
      className={styles.flow}
      aria-hidden="true"
      style={{ ["--flow-progress" as string]: String(step / 3) } as React.CSSProperties}
    >
      <span className={styles.flowLine} />
      <span className={styles.flowDot} />
      {[0, 1, 2, 3].map((i) => (
        <span
          className={styles.flowStep}
          key={i}
          data-done={i < step ? "true" : "false"}
          data-current={i === step ? "true" : "false"}
        >
          <svg className={styles.flowIcon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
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
        </span>
      ))}
    </div>
  );
}

function OffersScreen({ t, step }: { t: Copy["offers"]; step: number }) {
  return (
    <div className={styles.card}>
      <Flow step={step} />
      <header className={styles.cardHead}>
        <div className={styles.docSet} aria-hidden="true">
          {t.requirement.map((item) => (
            <span className={styles.doc} key={item}>
              {item}
            </span>
          ))}
        </div>
      </header>
      <div className={styles.offerHead} aria-hidden="true">
        <span />
        <span>{t.columns.goods}</span>
        <span>{t.columns.delivery}</span>
        <span>{t.columns.delivered}</span>
      </div>
      <div className={styles.offerStack}>
        {t.rows.map((row) => (
          <div className={styles.offerRow} key={row.supplier} data-state={row.state}>
            <div className={styles.offerWho}>
              <span className={styles.offerName}>{row.supplier}</span>
              {/* an unlabelled row keeps an empty line so all three rows of
                  the table measure the same height */}
              <span className={styles.offerState}>
                {row.state === "awarded" ? t.awarded : null}
                {row.state === "lowest" ? t.lowestLabel : null}
                {row.state === "awarded" || row.state === "lowest" ? null : "\u00a0"}
              </span>
            </div>
            <span className={styles.offerGoods}>
              {row.goods}
              <i className={styles.cellUnit}>{t.unit}</i>
            </span>
            <span className={styles.offerDelivery}>
              {row.delivery}
              <i className={styles.cellUnit}>{t.unit}</i>
            </span>
            <span className={styles.offerMoney}>
              <b>{row.delivered}</b>
              <i className={styles.cellUnit}>{t.unit}</i>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CostScreen({ t, step }: { t: Copy["cost"]; step: number }) {
  return (
    <div className={styles.card}>
      <Flow step={step} />
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{t.item}</span>
        <span className={styles.cardMeta}>{t.meta}</span>
      </header>
      <div className={styles.costRows}>
        <div className={styles.costRow}>
          <span className={styles.costLabel}>{t.contract.label}</span>
          <span className={styles.costValue}>
            {t.contract.value}
            <i className={styles.cellUnit}>{t.unit}</i>
          </span>
        </div>
        <div className={styles.costRow} data-tone="flag">
          <span className={styles.costLabel}>{t.quoted.label}</span>
          <span className={styles.costValue}>
            {t.quoted.value}
            <i className={styles.cellUnit}>{t.unit}</i>
          </span>
        </div>
      </div>
      <div className={styles.delta}>
        <b>{t.delta}</b>
        <span>{t.deltaLabel}</span>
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

function MatchingScreen({ t, step }: { t: Copy["matching"]; step: number }) {
  return (
    <div className={styles.card}>
      <Flow step={step} />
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
          <span className={styles.matchItem}>
            {row.item}
            <i className={styles.matchUnit}>{row.unit}</i>
          </span>
          {row.qty.map((q, index) => (
            <span
              className={styles.matchQty}
              key={`${row.item}-${index}`}
              data-mismatch={row.state === "held" && index === 0 ? "true" : undefined}
            >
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

function EtaScreen({ t, step }: { t: Copy["eta"]; step: number }) {
  return (
    <div className={styles.card}>
      <Flow step={step} />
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

function FundingScreen({ t, step }: { t: Copy["funding"]; step: number }) {
  return (
    <div className={styles.card}>
      <Flow step={step} />
      <header className={styles.cardHead}>
        <span className={styles.cardTitle}>{t.invoice}</span>
      </header>
      <div className={styles.fundingAmount}>
        {t.amount}
        <i className={styles.fundingUnit}>{t.unit}</i>
      </div>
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


/* One class, one panel. The card is the frame; the step strip sits inside it;
   the five states run through it in the order they will run, each figure
   named with its unit and each figure shown once. */
function OrderCard({ t, className }: { t: Copy; className: string }) {
  const o = t.offers;
  const c = t.cost;
  const m = t.matching;
  const e = t.eta;
  const f = t.funding;
  const awarded = o.rows[0];

  return (
    <div className={styles.orderCard}>
      <header className={styles.orderHead}>
        <div>
          <span className={styles.orderClass}>{className}</span>
          <span className={styles.orderId}>{e.invoice}</span>
        </div>
        <span className={styles.orderMeta}>
          {e.supplier} · {e.buyer}
        </span>
      </header>
      <Flow step={3} />
      <div className={styles.orderSeq}>
        <div className={styles.orderRow}>
          <span className={styles.orderNum}>01</span>
          <div className={styles.orderBody}>
            <span className={styles.orderLabel}>{o.awarded}</span>
            <span className={styles.orderName}>{awarded.supplier}</span>
            <span className={styles.orderFig}>
              {awarded.delivered}
              <i>{o.unit}</i>
            </span>
          </div>
        </div>
        <div className={styles.orderRow}>
          <span className={styles.orderNum}>02</span>
          <div className={styles.orderBody}>
            <span className={styles.orderLabel}>{c.contract.label}</span>
            <div className={styles.orderFigRow}>
              <span className={styles.orderFig}>
                {c.contract.value}
                <i>{c.unit}</i>
              </span>
              <span className={styles.orderFig} data-quiet="true">
                {c.quoted.value}
                <i>{c.unit}</i>
              </span>
              <span className={styles.orderFig} data-flag="true">
                {c.delta}
              </span>
            </div>
          </div>
        </div>
        <div className={styles.orderRow}>
          <span className={styles.orderNum}>03</span>
          <div className={styles.orderBody}>
            <span className={styles.orderLabel}>{m.documents.join(" · ")}</span>
            <span className={styles.orderNote}>{m.foot}</span>
          </div>
        </div>
        <div className={styles.orderRow}>
          <span className={styles.orderNum}>04</span>
          <div className={styles.orderBody}>
            <div className={styles.orderChecks}>
              {e.checks.map((check) => (
                <span className={styles.orderCheck} key={check}>
                  <Check />
                  {check}
                </span>
              ))}
            </div>
            <span className={styles.orderState}>{e.cleared}</span>
          </div>
        </div>
        <div className={styles.orderRow}>
          <span className={styles.orderNum}>05</span>
          <div className={styles.orderBody}>
            <span className={styles.orderFig} data-tall="true">
              {f.amount}
              <i>{f.unit}</i>
            </span>
            <div className={styles.orderChips}>
              {f.attached.map((doc) => (
                <span className={styles.orderChip} key={doc}>
                  <Check />
                  {doc}
                </span>
              ))}
            </div>
            <span className={styles.orderState}>{f.decision}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Every slide sits on paper. The dark ground stays behind the figures inside
   the cards, which is the only place it carries meaning. */
const TONES = ["plain", "plain", "plain", "plain", "plain"] as const;

/* Where each slide sits on the line: requirement, offer, approval, payment. */
const FLOW_STEPS = [1, 1, 2, 2, 3] as const;

export function HomeAdvantagePanels({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  const label = locale === "ar" ? "ما تحمله المنصة" : "What the record covers";

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-label={label}
    >
      <article className={styles.panel} data-tone="plain">
        <div className={styles.panelInnerSingle}>
          <OrderCard t={t} className={label} />
        </div>
      </article>
    </section>
  );
}

export default HomeAdvantagePanels;

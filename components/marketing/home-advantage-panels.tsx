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

import { useEffect, useRef, useState } from "react";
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

function OffersScreen({ t }: { t: Copy["offers"] }) {
  return (
    <div className={styles.card}>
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
              {row.state === "awarded" ? <span className={styles.offerState}>{t.awarded}</span> : null}
              {row.state === "lowest" ? <span className={styles.offerState}>{t.lowestLabel}</span> : null}
            </div>
            <span className={styles.offerGoods}>{row.goods}</span>
            <span className={styles.offerDelivery}>{row.delivery}</span>
            <span className={styles.offerMoney}>
              <b>{row.delivered}</b>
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
        <span className={styles.cardMeta}>{t.meta}</span>
      </header>
      <div className={styles.costRows}>
        <div className={styles.costRow}>
          <span className={styles.costLabel}>{t.contract.label}</span>
          <span className={styles.costValue}>{t.contract.value}</span>
        </div>
        <div className={styles.costRow} data-tone="flag">
          <span className={styles.costLabel}>{t.quoted.label}</span>
          <span className={styles.costValue}>{t.quoted.value}</span>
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

/* The deck alternates ground as it moves down the page. On each slide the card
   that carries the point sits on the opposite ground to the slide. */
const TONES = ["dark", "paper", "dark", "paper", "dark"] as const;

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);

/**
 * One frame, five states, driven by scroll.
 *
 * The track is tall and the frame inside it is sticky, so the frame never
 * moves; the state inside it cross-fades in place. Each state fades in over the
 * first 45% of its own slice of the track and then stays put underneath the
 * next one, so two states overlap during a transition and the screen is never
 * blank and never snaps.
 *
 * `progress` renders a fixed state without a scroll listener (tests, static
 * frames). Reduced motion renders the five panels stacked, exactly as they
 * shipped before this change: the same markup and the same cards, no track and
 * no sticky.
 */
export function HomeAdvantagePanels({ locale = "en", progress }: { locale?: Locale; progress?: number }) {
  const t = COPY[locale];
  const screens = [
    <OffersScreen key="offers" t={t.offers} />,
    <CostScreen key="cost" t={t.cost} />,
    <MatchingScreen key="matching" t={t.matching} />,
    <EtaScreen key="eta" t={t.eta} />,
    <FundingScreen key="funding" t={t.funding} />,
  ];
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrolled, setScrolled] = useState(0);
  const [staticMode, setStaticMode] = useState(false);

  useEffect(() => {
    if (progress !== undefined) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStaticMode(true);
      return;
    }
    let frame = 0;
    const read = () => {
      frame = 0;
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      setScrolled(distance > 0 ? clamp01(-rect.top / distance) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [progress]);

  const sectionProps = {
    className: styles.root,
    dir: locale === "ar" ? ("rtl" as const) : ("ltr" as const),
    lang: locale,
    "aria-label": locale === "ar" ? "ما تحمله المنصة" : "What the record covers",
  };

  const panelBody = (index: number) => (
    <div className={styles.panelInner}>
      <div className={styles.copy}>
        <span className={styles.number} aria-hidden="true">{t.panels[index].number}</span>
        <h3 className={styles.h3}>{t.panels[index].h3}</h3>
        <p className={styles.line}>{t.panels[index].line}</p>
      </div>
      <div className={styles.stage}>{screens[index]}</div>
    </div>
  );

  if (staticMode) {
    return (
      <section {...sectionProps}>
        {t.panels.map((panel, index) => (
          <article className={styles.panel} data-tone="paper" key={panel.number}>
            {panelBody(index)}
          </article>
        ))}
      </section>
    );
  }

  const p = progress !== undefined ? clamp01(progress) : scrolled;
  const slice = 1 / t.panels.length;
  // Fade-through, not crossfade: the outgoing state is fully out before the
  // incoming one begins, so two headlines are never readable at the same time.
  // Each boundary gets a handover of `band` progress in two halves: the
  // outgoing fades 1 -> 0 across the first half, the incoming rises 0 -> 1
  // across the second. The gap between them is one instant, not a blink.
  const band = 0.06;
  const half = band / 2;
  const fadeIn = (index: number) => (index === 0 ? 1 : clamp01((p - index * slice) / half));
  const fadeOut = (index: number) =>
    index === t.panels.length - 1 ? 1 : 1 - clamp01((p - ((index + 1) * slice - half)) / half);
  const opacities = t.panels.map((_, index) => Math.min(fadeIn(index), fadeOut(index)));
  // exactly one state is exposed to the accessibility tree at any progress
  const active = opacities.indexOf(Math.max(...opacities));

  return (
    <section {...sectionProps}>
      <div className={styles.track} ref={trackRef} data-progress={p.toFixed(3)}>
        <div className={styles.frame}>
          <div className={styles.states}>
            {t.panels.map((panel, index) => {
              const opacity = opacities[index];
              return (
                <article
                  className={styles.panel}
                  data-tone="paper"
                  data-state={panel.number}
                  key={panel.number}
                  style={{ opacity, transform: `translateY(${(1 - opacity) * 24}px)`, pointerEvents: index === active ? "auto" : "none" }}
                  aria-hidden={index !== active}
                >
                  {panelBody(index)}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HomeAdvantagePanels;

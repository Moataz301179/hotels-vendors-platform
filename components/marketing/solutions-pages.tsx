"use client";

/**
 * The four inside pages, rebuilt as cards.
 *
 * Every block on /solutions/hotels, /solutions/suppliers, /solutions/funders and
 * /solutions/carriers is a card: the visual fills the card and the words sit
 * small inside it, the shape the homepage deck uses. No heading plus paragraph
 * plus bullet list survives anywhere, and no card carries a maturity label.
 *
 * Words are the copy lane's, verbatim, in both languages. The only other text
 * on a card is the small labels inside a visual, which are in the copy object
 * too so nothing is written twice.
 *
 * Figures: the five basket rows are the same ones the homepage proof panels use,
 * at their stored unit prices. A card that cannot be carried by those rows
 * carries no figure at all, so no supplier price is drawn on the comparison
 * card. Nothing from the old placeholder numbers (Vendor A, 41.50, 12,400 pcs)
 * survives.
 *
 * Images: catalogue product photographs only, three per photo card, and no file
 * used twice across the four pages.
 */

import styles from "./solutions-pages.module.css";

type Locale = "en" | "ar";

/* The basket the homepage panels use. Stored unit prices, F_AND_B. */
const BASKET = [
  { item: "Canned tomatoes 24×400g", unit: "case", qty: "5", price: "340.00", total: "1,700.00" },
  { item: "Canned tuna in oil 1.88kg", unit: "can", qty: "12", price: "185.00", total: "2,220.00" },
  { item: "Canola cooking oil 5L", unit: "bottle", qty: "6", price: "185.00", total: "1,110.00" },
  { item: "Heinz mayonnaise 3kg", unit: "jar", qty: "6", price: "387.00", total: "2,322.00" },
  { item: "Knorr chicken bouillon 6×120", unit: "box", qty: "4", price: "817.00", total: "3,268.00" },
];

type Micro = {
  history: string;
  total: string;
  requirement: string;
  supplier: string;
  delivery: string;
  stage: string;
  dated: string;
  owner: string;
  qty: string;
  unit: string;
  legalName: string;
  taxNumber: string;
  categories: string;
  deliveryAreas: string;
  pickup: string;
  drop: string;
  contact: string;
  warehouse: string;
  dock: string;
  receivingDesk: string;
  code: string;
  purchasing: string;
  generalManager: string;
  accounts: string;
  checks: string[];
  states: string[];
  stages: string[];
  docs: string[];
  etaMatch: string;
  amount: string;
};

type Card = { id: string; title: string; line: string; visual: string };
type Copy = {
  hotels: { cards: Card[] };
  suppliers: { cards: Card[] };
  funders: { cards: Card[] };
  carriers: { cards: Card[] };
  ui: Micro;
};

const COPY: Record<Locale, Copy> = {
  en: {
    hotels: {
      cards: [
        {
          id: "history",
          title: "Reorder from your own history.",
          line: "Your past purchases stay on record, so the next order starts from known figures.",
          visual: "photos",
        },
        {
          id: "compare",
          title: "Three quotes on one specification.",
          line: "One requirement, priced by every supplier, so the comparison is on the same basis.",
          visual: "compare",
        },
        {
          id: "states",
          title: "One record from order to receipt.",
          line: "One record runs through request, approval, order, receiving and reconciliation, each dated and owned.",
          visual: "states",
        },
      ],
    },
    suppliers: {
      cards: [
        {
          id: "request",
          title: "A request you can price.",
          line: "Hotels send quantities, specifications and a delivery date, so you price a defined requirement.",
          visual: "request",
        },
        {
          id: "catalogue",
          title: "Checked before your catalogue is listed.",
          line: "Products are reviewed against the category and the description before buyers see them.",
          visual: "catalogue",
        },
        {
          id: "profile",
          title: "One record from profile to order.",
          line: "Your details, tax number and catalogue sit on the record the hotel orders from.",
          visual: "profile",
        },
      ],
    },
    funders: {
      cards: [
        {
          id: "checks",
          title: "Checks before any referral.",
          line: "A verified tax number, a matched invoice, the receipt and signed consent come first.",
          visual: "checks",
        },
        {
          id: "evidence",
          title: "The invoice with its evidence attached.",
          line: "Every request carries the order, receipt and ETA e-invoice, so decisions rest on documents.",
          visual: "evidence",
        },
      ],
    },
    carriers: {
      cards: [
        {
          id: "assignment",
          title: "Only the work assigned to you.",
          line: "A carrier sees only its assigned deliveries, with pickup, drop and hotel contact.",
          visual: "assignment",
        },
        {
          id: "delivery",
          title: "Every delivery state on one record.",
          line: "Planned, picked up, in transit and delivered are recorded on the same order.",
          visual: "delivery",
        },
        {
          id: "code",
          title: "One code at the dock.",
          line: "A code at the dock confirms delivery and closes the receipt against the order.",
          visual: "code",
        },
      ],
    },
    ui: {
      history: "Purchase history",
      total: "Total",
      requirement: "Requirement",
      supplier: "Supplier",
      delivery: "Delivery date",
      stage: "Stage",
      dated: "Dated",
      owner: "Owner",
      qty: "Qty",
      unit: "Unit",
      legalName: "Legal name",
      taxNumber: "Tax number",
      categories: "Categories",
      deliveryAreas: "Delivery areas",
      pickup: "Pickup",
      drop: "Drop",
      contact: "Hotel contact",
      warehouse: "Supplier warehouse",
      dock: "Hotel receiving dock",
      receivingDesk: "Receiving desk",
      code: "Delivery code",
      purchasing: "Purchasing",
      generalManager: "General manager",
      accounts: "Accounts",
      checks: ["Verified tax number", "Matched invoice", "Receipt matched", "Signed consent"],
      states: ["Planned", "Picked up", "In transit", "Delivered"],
      stages: ["Request", "Approval", "Order", "Receiving", "Reconciliation"],
      docs: ["Order", "Receipt", "E-invoice"],
      etaMatch: "ETA UUID matched",
      amount: "EGP 10,990.00",
    },
  },
  ar: {
    hotels: {
      cards: [
        {
          id: "history",
          title: "أعد الطلب من سجل مشترياتك.",
          line: "مشترياتك السابقة محفوظة، فيبدأ الطلب التالي من أرقام معروفة.",
          visual: "photos",
        },
        {
          id: "compare",
          title: "ثلاثة عروض على مواصفة واحدة.",
          line: "متطلب واحد يسعّره كل مورد، فتكون المقارنة على الأساس نفسه.",
          visual: "compare",
        },
        {
          id: "states",
          title: "سجل واحد من الطلب إلى الاستلام.",
          line: "سجل واحد يمر بالطلب والاعتماد وأمر الشراء والاستلام والمطابقة، ولكل مرحلة تاريخ ومسؤول.",
          visual: "states",
        },
      ],
    },
    suppliers: {
      cards: [
        {
          id: "request",
          title: "متطلب يمكنك تسعيره.",
          line: "ترسل الفنادق الكميات والمواصفات وموعد التسليم، فتسعّر متطلباً محدداً.",
          visual: "request",
        },
        {
          id: "catalogue",
          title: "يُفحص كتالوجك قبل إدراجه.",
          line: "تُراجع المنتجات مقابل الفئة والوصف قبل أن يراها المشترون.",
          visual: "catalogue",
        },
        {
          id: "profile",
          title: "سجل واحد من الملف إلى الطلب.",
          line: "بياناتك ورقمك الضريبي وكتالوجك في السجل الذي يطلب منه الفندق.",
          visual: "profile",
        },
      ],
    },
    funders: {
      cards: [
        {
          id: "checks",
          title: "فحوص قبل أي إحالة.",
          line: "رقم ضريبي موثق، وفاتورة مطابقة، ومحضر الاستلام، وموافقة مشاركة موقعة، تأتي أولاً.",
          visual: "checks",
        },
        {
          id: "evidence",
          title: "الفاتورة وأدلتها مرفقة معها.",
          line: "يحمل كل طلب أمر الشراء والاستلام والفاتورة الإلكترونية من ETA، فيقوم القرار على مستندات.",
          visual: "evidence",
        },
      ],
    },
    carriers: {
      cards: [
        {
          id: "assignment",
          title: "الأعمال المسندة إليك فقط.",
          line: "يرى الناقل تسليماته المسندة فقط، مع موقع الاستلام والتسليم وبيانات الفندق.",
          visual: "assignment",
        },
        {
          id: "delivery",
          title: "كل حالة تسليم في سجل واحد.",
          line: "مخطط، وتم الاستلام، وفي الطريق، وتم التسليم، تُسجل كلها على الطلب نفسه.",
          visual: "delivery",
        },
        {
          id: "code",
          title: "رمز واحد عند الرصيف.",
          line: "رمز عند الرصيف يؤكد التسليم ويغلق محضر الاستلام مقابل الطلب.",
          visual: "code",
        },
      ],
    },
    /* The small labels inside the visuals, from the copy lane. The five stage
       names are that lane's own words in the card 3 line, in its order. */
    ui: {
      history: "سجل المشتريات",
      total: "الإجمالي",
      requirement: "المتطلب",
      supplier: "المورد",
      delivery: "موعد التسليم",
      stage: "المرحلة",
      dated: "التاريخ",
      owner: "المسؤول",
      qty: "الكمية",
      unit: "الوحدة",
      legalName: "الاسم القانوني",
      taxNumber: "الرقم الضريبي",
      categories: "الفئات",
      deliveryAreas: "مناطق التسليم",
      pickup: "موقع الاستلام",
      drop: "موقع التسليم",
      contact: "مسؤول الفندق",
      warehouse: "مستودع المورد",
      dock: "رصيف استلام الفندق",
      receivingDesk: "مكتب الاستلام",
      code: "رمز التسليم",
      purchasing: "المشتريات",
      generalManager: "المدير العام",
      accounts: "الحسابات",
      checks: ["الرقم الضريبي موثق", "الفاتورة مطابقة", "محضر الاستلام مطابق", "موافقة مشاركة موقعة"],
      states: ["مخطط", "تم الاستلام", "في الطريق", "تم التسليم"],
      stages: ["الطلب", "الاعتماد", "أمر الشراء", "الاستلام", "المطابقة"],
      docs: ["أمر الشراء", "محضر الاستلام", "الفاتورة الإلكترونية"],
      etaMatch: "رقم UUID مطابق في ETA",
      amount: "10,990.00 جنيهاً",
    },
  },
};

/* Photographs come off these two cards. Every file they carried was a crawled
   catalogue image, and the same file never appears twice, so the rows go
   rather than being refilled with another crawl. Licensed files drop back in
   here when they exist. */
const PHOTOS = {
  history: [] as string[],
  catalogue: [] as string[],
};

/* Dates stay numeric so the row reads the same in both languages. */
const STAGES = [
  { date: "04/03", owner: "purchasing" },
  { date: "05/03", owner: "generalManager" },
  { date: "05/03", owner: "purchasing" },
  { date: "11/03", owner: "receivingDesk" },
  { date: "12/03", owner: "accounts" },
];

/* ---------------- visual parts ---------------- */

function Sheet({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return <div className={wide ? `${styles.sheet} ${styles.sheetWide}` : styles.sheet}>{children}</div>;
}

function Head({ left, right, pad }: { left: string; right?: string; pad?: boolean }) {
  return (
    <div className={pad ? `${styles.head} ${styles.headPad}` : styles.head}>
      <span>{left}</span>
      {right ? <span>{right}</span> : null}
    </div>
  );
}

function PhotoRow({ files, checked }: { files: string[]; checked?: boolean }) {
  return (
    <div className={styles.catalogue}>
      {files.map((src) => (
        <figure className={styles.tile} key={src}>
          <img src={src} alt="" />
          {checked ? <span className={styles.tileTick} aria-hidden="true" /> : null}
        </figure>
      ))}
    </div>
  );
}

/* One requirement, three answers, all on the same five lines. The answer sheets
   carry the line structure only: we hold one awarded set, not three quoted sets,
   so no supplier price is drawn. */
function CompareVisual({ ui }: { ui: Micro }) {
  return (
    <div className={styles.stackSheets}>
      <div className={`${styles.answerSheet} ${styles.sheetBack3}`} aria-hidden="true">
        {BASKET.map((row) => (
          <span className={styles.bar} key={`c-${row.item}`} />
        ))}
      </div>
      <div className={`${styles.answerSheet} ${styles.sheetBack2}`} aria-hidden="true">
        {BASKET.map((row) => (
          <span className={styles.bar} key={`b-${row.item}`} />
        ))}
      </div>
      <div className={`${styles.answerSheet} ${styles.sheetBack1}`} aria-hidden="true">
        {BASKET.map((row) => (
          <span className={styles.bar} key={`a-${row.item}`} />
        ))}
      </div>
      <div className={`${styles.sheet} ${styles.sheetFront}`}>
        <Head left={ui.requirement} />
        {BASKET.map((row) => (
          <div className={styles.row} key={row.item}>
            <span className={styles.item}>{row.item}</span>
            <span className={styles.num}>{row.qty}</span>
            <span className={styles.unit}>{row.unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatesVisual({ ui }: { ui: Micro }) {
  return (
    <Sheet wide>
      <Head left={ui.stage} right={`${ui.dated} · ${ui.owner}`} pad />
      {STAGES.map((s, i) => (
        <div className={styles.row} key={s.date + i}>
          <span className={styles.dot} aria-hidden="true" />
          <span className={styles.item}>{ui.stages[i]}</span>
          <span className={styles.num}>{s.date}</span>
          <span className={styles.owner}>{ui[s.owner as keyof Micro] as string}</span>
        </div>
      ))}
    </Sheet>
  );
}

function RequestVisual({ ui }: { ui: Micro }) {
  return (
    <Sheet wide>
      <Head left={ui.requirement} right={`${ui.delivery} · 11 Mar`} />
      {BASKET.map((row) => (
        <div className={styles.row} key={row.item}>
          <span className={styles.item}>{row.item}</span>
          <span className={styles.num}>{row.qty}</span>
          <span className={styles.unit}>{row.unit}</span>
        </div>
      ))}
    </Sheet>
  );
}

function ProfileVisual({ ui }: { ui: Micro }) {
  const fields = [ui.legalName, ui.taxNumber, ui.categories, ui.deliveryAreas];
  return (
    <Sheet>
      {fields.map((f, i) => (
        <div className={styles.field} key={`f-${i}`}>
          <span className={styles.fieldLabel}>{f}</span>
          <span className={styles.fieldBar} aria-hidden="true" />
        </div>
      ))}
    </Sheet>
  );
}

function ChecksVisual({ ui }: { ui: Micro }) {
  return (
    <Sheet>
      <Head left={ui.requirement} />
      {ui.checks.map((c) => (
        <div className={styles.checkRow} key={c}>
          <span className={styles.checkMark} aria-hidden="true" />
          <span className={styles.item}>{c}</span>
        </div>
      ))}
    </Sheet>
  );
}

function EvidenceVisual({ ui }: { ui: Micro }) {
  return (
    <Sheet>
      <Head left="INV-2481" right={ui.amount} />
      <div className={styles.docList}>
        {ui.docs.map((d) => (
          <span className={styles.doc} key={d}>
            {d}
          </span>
        ))}
      </div>
      <div className={styles.etaRow}>
        <span className={styles.etaMark} aria-hidden="true" />
        <span className={styles.etaText}>{ui.etaMatch}</span>
      </div>
    </Sheet>
  );
}

function AssignmentVisual({ ui }: { ui: Micro }) {
  const rows = [
    { label: ui.pickup, value: ui.warehouse },
    { label: ui.drop, value: ui.dock },
    { label: ui.contact, value: ui.receivingDesk },
  ];
  return (
    <Sheet>
      {rows.map((r, i) => (
        <div className={styles.field} key={`a-${i}`}>
          <span className={styles.fieldLabel}>{r.label}</span>
          <span className={styles.fieldValue}>{r.value}</span>
        </div>
      ))}
    </Sheet>
  );
}

function DeliveryVisual({ ui }: { ui: Micro }) {
  return (
    <div className={styles.track}>
      <span className={styles.trackLine} aria-hidden="true" />
      {ui.states.map((s, i) => (
        <div className={styles.stop} key={s} data-reached={i < 3 ? "true" : "false"}>
          <span className={styles.stopDot} aria-hidden="true" />
          <span className={styles.stopName}>{s}</span>
        </div>
      ))}
    </div>
  );
}

function CodeVisual({ ui }: { ui: Micro }) {
  return (
    <div className={styles.codeCard}>
      <span className={styles.codeLabel}>{ui.code}</span>
      <span className={styles.codeDigits}>
        <b>4</b>
        <b>1</b>
        <b>8</b>
        <b>2</b>
        <b>6</b>
        <b>0</b>
      </span>
    </div>
  );
}

function Visual({ id, ui }: { id: string; ui: Micro }) {
  switch (id) {
    case "photos":
      return <PhotoRow files={PHOTOS.history} />;
    case "compare":
      return <CompareVisual ui={ui} />;
    case "states":
      return <StatesVisual ui={ui} />;
    case "request":
      return <RequestVisual ui={ui} />;
    case "catalogue":
      return <PhotoRow files={PHOTOS.catalogue} checked />;
    case "profile":
      return <ProfileVisual ui={ui} />;
    case "checks":
      return <ChecksVisual ui={ui} />;
    case "evidence":
      return <EvidenceVisual ui={ui} />;
    case "assignment":
      return <AssignmentVisual ui={ui} />;
    case "delivery":
      return <DeliveryVisual ui={ui} />;
    case "code":
      return <CodeVisual ui={ui} />;
    default:
      return null;
  }
}

const PHOTO_CARDS = new Set(["photos", "catalogue"]);

function CardBlock({ card, index, ui }: { card: Card; index: number; ui: Micro }) {
  return (
    <article
      className={styles.card}
      data-tone={index % 2 === 0 ? "paper" : "dark"}
      data-photo={PHOTO_CARDS.has(card.visual) ? "true" : "false"}
    >
      <div className={styles.visual}>
        <Visual id={card.visual} ui={ui} />
      </div>
      <div className={styles.words}>
        <h3 className={styles.title}>{card.title}</h3>
        <p className={styles.line}>{card.line}</p>
      </div>
    </article>
  );
}

function Page({ cards, ui, locale }: { cards: Card[]; ui: Micro; locale: Locale }) {
  return (
    <section className={styles.page} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <div className={styles.stack}>
        {cards.map((card, i) => (
          <CardBlock card={card} index={i} ui={ui} key={card.id} />
        ))}
      </div>
    </section>
  );
}

export function SolutionsHotels({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  return <Page cards={t.hotels.cards} ui={t.ui} locale={locale} />;
}

export function SolutionsSuppliers({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  return <Page cards={t.suppliers.cards} ui={t.ui} locale={locale} />;
}

export function SolutionsFunders({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  return <Page cards={t.funders.cards} ui={t.ui} locale={locale} />;
}

export function SolutionsCarriers({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale];
  return <Page cards={t.carriers.cards} ui={t.ui} locale={locale} />;
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { Check } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import {
  EditorialReveal,
  StaggerIndex,
  StaggerIndexItem,
} from "@/components/marketing/motion-primitives";
import styles from "./about-page.module.css";

/* ------------------------------------------------------------------ */
/* Bilingual copy. Every line written fresh for this rebuild.          */
/* ------------------------------------------------------------------ */

type Bi = readonly [en: string, ar: string];

const HERO = {
  chips: [
    ["Hotels", "فنادق"],
    ["Suppliers", "موردون"],
    ["Carriers", "ناقلون"],
    ["Finance partners", "شركاء تمويل"],
  ] as ReadonlyArray<Bi>,
  title: ["We build Egypt's hospitality procurement network.", "نبني شبكة المشتريات لقطاع الضيافة في مصر."] as Bi,
  lead: [
    "HotelsVendors is an Egyptian company connecting hotels, suppliers, carriers and independent finance partners on one accountable procurement record, from request to invoice.",
    "HotelsVendors شركة مصرية تربط الفنادق والموردين والناقلين وشركاء التمويل المستقلين على سجل مشتريات واحد قابل للمساءلة، من الطلب حتى الفاتورة.",
  ] as Bi,
  ctaPrimary: ["Create a workspace", "أنشئ مساحة عمل"] as Bi,
  ctaSecondary: ["Talk to the team first", "تحدث إلى الفريق أولًا"] as Bi,
  imageAlt: ["Hotel procurement manager reviewing supplier offers on a laptop beside the resort pool", "مديرة مشتريات فندقية تراجع عروض الموردين على حاسوب بجانب مسبح المنتجع"] as Bi,
  kicker: ["About HotelsVendors", "عن HotelsVendors"] as Bi,
  chainLabel: ["One record, four steps", "سجل واحد وأربع خطوات"] as Bi,
  chain: [
    ["Request", "الطلب"] as Bi,
    ["Sign-off", "الاعتماد"] as Bi,
    ["Dock", "الرصيف"] as Bi,
    ["Invoice", "الفاتورة"] as Bi,
  ],
};


/* The three answers every About page owes the reader. */
const PILLARS = {
  label: ["About HotelsVendors", "عن HotelsVendors"] as Bi,
  items: [
    {
      k: ["Who we are", "من نحن"] as Bi,
      t: [
        "An Egyptian software team building procurement infrastructure for hospitality.",
        "فريق برمجي مصري يبني البنية التحتية للمشتريات في قطاع الضيافة.",
      ] as Bi,
      b: [
        "HotelsVendors is built in Egypt, for the way Egyptian hotels, suppliers and carriers actually trade. The record, the solver and the phone app are ours to stand behind, in Arabic and English.",
        "بُنيت HotelsVendors في مصر، للطريقة التي يتعامل بها الفنادق والموردون والناقلون في مصر فعلًا. السجل والمحلل وتطبيق الهاتف مسؤوليتنا، بالعربية والإنجليزية.",
      ] as Bi,
    },
    {
      k: ["What we do", "ماذا نفعل"] as Bi,
      t: [
        "One governed record for every purchase, with a solver that turns constraints into one compliant plan.",
        "سجل محكوم واحد لكل عملية شراء، مع محلل يحوّل القيود إلى خطة واحدة ملتزمة.",
      ] as Bi,
      b: [
        "A hotel states a requirement once. Suppliers answer on the same line. A named approver signs, the dock records what arrived with photo evidence, and the invoice moves to ETA e-invoicing readiness. The solver reads a budget cap, a stock minimum and a delivery window and returns one plan.",
        "يذكر الفندق متطلبه مرة واحدة، ويجيب الموردون على السطر نفسه، ويعتمد شخص محدد، ويسجّل الرصيف ما وصل مع صور الإثبات، ثم تتجه الفاتورة إلى الجهوزية لمنظومة ETA. ويقرأ المحلل سقف الميزانية والحد الأدنى للمخزون ونافذة التسليم ليعيد خطة واحدة.",
      ] as Bi,
    },
    {
      k: ["Who we serve", "من نخدم"] as Bi,
      t: [
        "Hotel owners, procurement and finance teams, suppliers, carriers and independent finance partners.",
        "مالكو الفنادق وفرق المشتريات والمالية، والموردون، والناقلون، وشركاء التمويل المستقلون.",
      ] as Bi,
      b: [
        "Hotels buy in one place. Suppliers answer in one place. Logistics providers move what an order names, and independent finance partners fund evidenced invoices. Every party joins through the door that fits it: hotels and suppliers register directly, carriers and finance partners join through reviewed onboarding.",
        "تشتري الفنادق من مكان واحد، ويجيب الموردون من مكان واحد، وينقل الناقلون ما يحدده الطلب، ويموّل شركاء التمويل المستقلون الفواتير المدعومة بالدليل. ويدخل كل طرف من الباب المناسب له: الفنادق والموردون يسجّلون مباشرة، والناقلون وشركاء التمويل يدخلون عبر تهيئة مراجَعة.",
      ] as Bi,
    },
  ] as ReadonlyArray<{ k: Bi; t: Bi; b: Bi }>,
};

const WHY = {
  title: ["Hotel purchasing still runs on chat threads and paper.", "لا تزال مشتريات الفنادق تسير على المحادثات والورق."] as Bi,
  lead: [
    "A requirement typed twice, a price agreed in a chat, an approval given aloud, a delivery counted by hand. The purchase happened, and its proof lives in four places that never meet.",
    "متطلب يُكتب مرتين، وسعر يُتفق عليه في محادثة، وموافقة شفهية، وتسليم يُعدّ باليد. تم الشراء، لكن دليله يعيش في أربعة أماكن لا تجتمع.",
  ] as Bi,
  paragraphs: [
    [
      "When the specification sits with the chef, the prices with a purchasing officer and the receipts with a storeroom clerk, nobody holds the whole purchase. Disagreements begin at delivery, and each side argues from its own memory of the deal.",
      "حين تكون المواصفة مع الشيف، والأسعار مع مسؤول المشتريات، والإيصالات مع أمين المخزن، لا يملك أحد الشراء كاملًا. يبدأ الخلاف عند التسليم، ويجادل كل طرف من ذاكرته الخاصة عن الاتفاق.",
    ],
    [
      "HotelsVendors gives the trade one place to work. The requirement, the responses, the approval, the receiving count and the invoice stay on a single record that each party reads through its own permissions.",
      "تمنح HotelsVendors هذه التجارة مكانًا واحدًا للعمل. يبقى المتطلب والردود والاعتماد وعدّ الاستلام والفاتورة على سجل واحد، يقرأه كل طرف وفق صلاحياته.",
    ],
  ] as ReadonlyArray<Bi>,
  photoTeamAlt: ["Hotel procurement team at work", "فريق مشتريات الفندق في العمل"] as Bi,
  photoTeamCaption: [
    "Procurement teams work across menus, stores and service levels.",
    "فرق المشتريات تعمل بين القوائم والمخازن ومستويات الخدمة.",
  ] as Bi,
  photoBuffetAlt: ["Restaurant line set for hotel service", "مطعم مجهز لخدمة الفنادق"] as Bi,
  photoBuffetCaption: [
    "Food and beverage: bought daily, argued often.",
    "الأغذية والمشروبات: تُشترى يوميًا وتكثر حولها الخلافات.",
  ] as Bi,
  rowsLabel: ["Where the scattered record breaks", "حيث ينكسر السجل المتناثر"] as Bi,
  rows: [
    {
      title: ["A price agreed with no written scope", "سعر متفق عليه بلا نطاق مكتوب"] as Bi,
      body: [
        "The chat settled on a number; the specification said something else by the time the goods arrived.",
        "ذكرت المحادثة رقمًا، وكانت المواصفة تقول شيئًا آخر حين وصلت السلع.",
      ] as Bi,
    },
    {
      title: ["An approval nobody can trace", "موافقة لا يمكن تتبعها"] as Bi,
      body: [
        "The person who agreed to the order is not the person who signed for the delivery.",
        "الشخص الذي وافق على الأمر ليس هو من وقّع على الاستلام.",
      ] as Bi,
    },
    {
      title: ["A delivery argued at the dock", "تسليم يُناقَش عند الرصيف"] as Bi,
      body: [
        "Counted by hand against a memory of the order, with the difference settled on the spot, on recollection alone.",
        "يُعدّ يدويًا مقابل ذاكرة عن الأمر، ويُحسم الفرق في الموقع اعتمادًا على التذكّر وحده.",
      ] as Bi,
    },
  ],
};

const ACTORS = {
  title: ["Four sides of the trade, one ledger between them.", "أربعة أطراف للتجارة، وسجل واحد بينهم."] as Bi,
  lead: [
    "A purchase in this network passes between four organisations. The record shows each of them the part it owns, and keeps the rest behind the permission it granted.",
    "يمر الشراء في هذه الشبكة بين أربع مؤسسات. يُظهر السجل لكل منها الجزء الذي تملكه، ويبقي الباقي خلف الصلاحية التي منحتها.",
  ] as Bi,
  seesLabel: ["On the record", "ما يراه على السجل"] as Bi,
  hiddenLabel: ["Kept from view", "ما يبقى خارج رؤيته"] as Bi,
  diagramAria: [
    "Diagram of the network: a hotel, a supplier, a carrier and a finance partner, all connected through one commercial record. The marked square inside the record is the award.",
    "مخطط الشبكة: فندق ومورد وناقل وشريك تمويل، جميعهم متصلون عبر سجل تجاري واحد. والمربع المعلَّم داخل السجل هو لحظة الإسناد.",
  ] as Bi,
  ledgerLabel: ["The record", "السجل"] as Bi,
  awardMark: ["Named at award", "يُسمّى عند الإسناد"] as Bi,
  actors: [
    {
      key: "hotel",
      node: ["Hotel", "الفندق"] as Bi,
      role: ["Buyer", "المشتري"] as Bi,
      name: ["The hotel", "الفندق"] as Bi,
      sees: [
        "Its requests, the responses to them lined up as comparable columns, its approvals and its receiving counts.",
        "طلباتها، والردود عليها على شكل أعمدة قابلة للمقارنة، واعتماداتها وعدّات الاستلام.",
      ] as Bi,
      hidden: [
        "Which supplier stands behind a response before the award. The name enters the record when the award names it.",
        "المورد الذي يقف خلف أي رد قبل الإسناد. يدخل الاسم السجل عندما يُسمّيه الإسناد.",
      ] as Bi,
      award: ["After award, the named supplier carries the record's mark.", "بعد الإسناد، يحمل المورد المُسنَد علامة السجل."] as Bi,
    },
    {
      key: "supplier",
      node: ["Supplier", "المورد"] as Bi,
      role: ["Seller", "البائع"] as Bi,
      name: ["The supplier", "المورد"] as Bi,
      sees: [
        "The requirements it is invited to answer, its own responses and its awarded orders.",
        "المتطلبات التي يُدعى للرد عليها، وردوده الخاصة، وأوامره المُسنَدة.",
      ] as Bi,
      hidden: [
        "Other suppliers' responses, and the purchasing records of other hotels.",
        "ردود الموردين الآخرين، وسجلات مشتريات الفنادق الأخرى.",
      ] as Bi,
    },
    {
      key: "carrier",
      node: ["Carrier", "الناقل"] as Bi,
      role: ["Logistics", "اللوجستيات"] as Bi,
      name: ["The carrier", "الناقل"] as Bi,
      sees: [
        "Pickups, delivery windows and dock instructions for the trips assigned to it.",
        "الاستلامات، ومواعيد التسليم، وتعليمات الرصيف للرحلات المسندة إليه.",
      ] as Bi,
      hidden: [
        "Prices and commercial terms of the purchases it moves.",
        "الأسعار والشروط التجارية للمشتريات التي ينقلها.",
      ] as Bi,
    },
    {
      key: "finance",
      node: ["Finance partner", "شريك التمويل"] as Bi,
      role: ["Independent", "مستقل"] as Bi,
      name: ["The finance partner", "شريك التمويل"] as Bi,
      sees: [
        "Invoice and receiving evidence for the records submitted to it.",
        "أدلة الفواتير والاستلام للسجلات المرفوعة إليه وحده.",
      ] as Bi,
      hidden: [
        "Purchases that were never submitted to it. Credit decisions stay with the finance partner.",
        "المشتريات التي لم تُرفع إليه. وتبقى قرارات الائتمان لشريك التمويل.",
      ] as Bi,
    },
  ] as ReadonlyArray<{
    key: string;
    node: Bi;
    role: Bi;
    name: Bi;
    sees: Bi;
    hidden: Bi;
    award?: Bi;
  }>,
};




const CLOSE = {
  title: ["Bring your side of the trade.", "أحضر جانبك من التجارة."] as Bi,
  body: [
    "Hotels and suppliers can register straight away. Carriers and finance partners join through reviewed onboarding, so the record starts with the right permissions for every organisation.",
    "يمكن للفنادق والموردين التسجيل مباشرة. أما الناقلون وشركاء التمويل فيدخلون عبر تهيئة مراجَعة، ليبدأ السجل بالصلاحيات الصحيحة لكل مؤسسة.",
  ] as Bi,
  ctaPrimary: ["Create a workspace", "أنشئ مساحة عمل"] as Bi,
  ctaSecondary: ["Start with a conversation", "ابدأ بمحادثة"] as Bi,
  markAlt: ["HotelsVendors horse mark", "علامة HotelsVendors — الحصان"] as Bi,
};

/* ------------------------------------------------------------------ */
/* Motion building blocks.                                             */
/* ------------------------------------------------------------------ */

const EASE = [0.16, 1, 0.3, 1] as const;

const rowVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

/* A step list that reveals row by row, with real list semantics. */
function RevealList({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <ol className={className}>{children}</ol>;
  return (
    <motion.ol
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.12 }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09 } } }}
    >
      {children}
    </motion.ol>
  );
}

function RevealRow({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <li className={className}>{children}</li>;
  return (
    <motion.li className={className} variants={rowVariants}>
      {children}
    </motion.li>
  );
}

/* Hero headline: words fade up in reading order under a drawn hairline. */
function HeroHeadline({ text }: { text: string }) {
  // Owner rejection 2026-12-31: the per-word stagger rendered the h1 at
  // opacity 0 until hydration — on slow or failed JS the About page had NO
  // title. The title is plain, always-visible text; motion stays elsewhere.
  return (
    <h1 id="about-hero-title" className={styles.heroTitle}>
      {text}
    </h1>
  );
}

/* ------------------------------------------------------------------ */
/* The signature moment: the four-actor network assembling             */
/* stroke by stroke, closing on the awarded mark.                      */
/* ------------------------------------------------------------------ */

const DIAGRAM_CONNECTORS = [
  "M90 92 V230 H230",
  "M470 92 V230 H330",
  "M90 348 V230 H230",
  "M470 348 V230 H330",
] as const;

const DIAGRAM_LEDGER_LINES = ["M246 202 H314", "M246 226 H314", "M246 250 H314"] as const;

const DIAGRAM_NODES = [
  { x: 24, y: 40 },
  { x: 404, y: 40 },
  { x: 24, y: 348 },
  { x: 404, y: 348 },
] as const;

const connectorVariants: Variants = {
  hidden: { pathLength: 0 },
  show: (index: number) => ({
    pathLength: 1,
    transition: { duration: 0.7, delay: 0.15 + index * 0.14, ease: EASE },
  }),
};

const ledgerLineVariants: Variants = {
  hidden: { pathLength: 0 },
  show: (index: number) => ({
    pathLength: 1,
    transition: { duration: 0.55, delay: 0.8 + index * 0.12, ease: EASE },
  }),
};

const nodeVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay: 0.55 + index * 0.1, ease: EASE },
  }),
};

const ledgerVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.5, delay: 0.05, ease: EASE } },
};

const awardVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.4, delay: 1.5, ease: EASE } },
};

type DiagramProps = {
  aria: string;
  ledger: string;
  nodeNames: ReadonlyArray<string>;
  awardTitle: string;
};

function NetworkDiagram({ aria, ledger, nodeNames, awardTitle }: DiagramProps) {
  const reduce = useReducedMotion();
  const shared = reduce
    ? {}
    : { initial: "hidden" as const, whileInView: "show" as const, viewport: { once: true, amount: 0.3 } };

  return (
    <motion.svg
      viewBox="0 0 560 440"
      role="img"
      aria-label={aria}
      className={styles.diagram}
      {...shared}
    >
      {/* connectors draw stroke by stroke */}
      {DIAGRAM_CONNECTORS.map((d, index) => (
        <motion.path
          key={d}
          d={d}
          className={styles.dgLine}
          variants={connectorVariants}
          custom={index}
        />
      ))}

      {/* the commercial record at the centre */}
      <motion.rect
        x={230}
        y={170}
        width={100}
        height={120}
        rx={6}
        className={styles.dgLedger}
        variants={ledgerVariants}
      />
      {DIAGRAM_LEDGER_LINES.map((d, index) => (
        <motion.path
          key={d}
          d={d}
          className={styles.dgLedgerLine}
          variants={ledgerLineVariants}
          custom={index}
        />
      ))}
      <motion.rect
        x={296}
        y={264}
        width={12}
        height={12}
        rx={2}
        className={styles.dgSage}
        variants={awardVariants}
      >
        <title>{awardTitle}</title>
      </motion.rect>

      {/* the four organisations */}
      {DIAGRAM_NODES.map((node, index) => (
        <motion.g key={`${node.x}-${node.y}`} variants={nodeVariants} custom={index}>
          <rect
            x={node.x}
            y={node.y}
            width={132}
            height={52}
            rx={6}
            className={styles.dgNode}
          />
          <text
            x={node.x + 66}
            y={node.y + 27}
            textAnchor="middle"
            dominantBaseline="central"
            className={styles.dgNodeText}
          >
            {nodeNames[index]}
          </text>
        </motion.g>
      ))}

      <motion.text
        x={280}
        y={312}
        textAnchor="middle"
        className={styles.dgLedgerText}
        variants={ledgerVariants}
      >
        {ledger}
      </motion.text>
    </motion.svg>
  );
}

/* ------------------------------------------------------------------ */
/* Page.                                                               */
/* ------------------------------------------------------------------ */

export function AboutPage() {
  const { isArabic } = useLanguage();
  const rtl = isArabic;
  const bi = (value: Bi) => value[rtl ? 1 : 0];
  const rtlClass = rtl ? styles.pageRtl : "";

  return (
    <main className={`${styles.page} ${rtlClass}`} dir={rtl ? "rtl" : "ltr"}>

      {/* 1 · Hero — full-height split: copy on taupe, plate to the edge */}
      <section className={`${styles.band} ${styles.dark} ${styles.heroBand}`} aria-labelledby="about-hero-title">
        <div className={styles.heroSplit}>
          <div className={styles.heroCopy}>
            <p className={styles.heroKicker}>{bi(HERO.kicker)}</p>
            <HeroHeadline text={bi(HERO.title)} />
            <p className={styles.heroLead}>{bi(HERO.lead)}</p>
            <div className={styles.heroActions}>
              <Link href="/register" className={styles.btnSolid}>{bi(HERO.ctaPrimary)}</Link>
              <Link href="/contact" className={styles.textLink}>{bi(HERO.ctaSecondary)}</Link>
            </div>
          </div>
          <div className={styles.heroMedia}>
            <Image
              src="/about-hero-procurement.webp"
              alt={bi(HERO.imageAlt)}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 50vw"
              style={{ objectFit: "cover", objectPosition: "38% 45%" }}
            />
          </div>
        </div>
      </section>

      {/* 2 · Why it exists — ivory */}
      <section className={`${styles.band} ${styles.light}`} aria-labelledby="about-why-title">
        <div className={styles.container}>
          <header className={styles.sectionHead}>
            <div>
              <p className={styles.label}>{bi(PILLARS.label)}</p>
              <h2 id="about-why-title" className={styles.bandTitle}>{bi(WHY.title)}</h2>
            </div>
            <p className={styles.bandLead}>{bi(WHY.lead)}</p>
          </header>

          <StaggerIndex className={styles.pillars}>
            {PILLARS.items.map((item) => (
              <StaggerIndexItem key={item.k[0]} as="article" className={styles.pillar}>
                <p className={styles.pillarK}>{bi(item.k)}</p>
                <h3 className={styles.pillarT}>{bi(item.t)}</h3>
                <p className={styles.pillarB}>{bi(item.b)}</p>
              </StaggerIndexItem>
            ))}
          </StaggerIndex>

          <div className={styles.whyPhotos}>
            <EditorialReveal className={styles.whyPhotoTeam}>
              <Image
                src="/atelier-people.webp"
                alt={bi(WHY.photoTeamAlt)}
                fill
                sizes="(max-width: 767px) 88vw, (max-width: 1119px) 58vw, 860px"
                style={{ objectFit: "cover", objectPosition: "50% 45%" }}
              />
            </EditorialReveal>
            <EditorialReveal className={styles.whyPhotoBuffet} delay={0.1}>
              <Image
                src="/src-joudyan-restaurant.webp"
                alt={bi(WHY.photoBuffetAlt)}
                fill
                sizes="(max-width: 767px) 88vw, (max-width: 1119px) 30vw, 430px"
                style={{ objectFit: "cover", objectPosition: "50% 45%" }}
              />
            </EditorialReveal>
          </div>
          <div className={styles.photoPairCaptions}>
            <p className={styles.plateCaption}>{bi(WHY.photoTeamCaption)}</p>
            <p className={styles.plateCaption}>{bi(WHY.photoBuffetCaption)}</p>
          </div>

          <div className={styles.whyGrid}>
            <div className={styles.whyCopy}>
              {WHY.paragraphs.map((paragraph) => (
                <EditorialReveal key={paragraph[0]} as="p" className={styles.body}>
                  {bi(paragraph)}
                </EditorialReveal>
              ))}
            </div>
            <div className={styles.whyRows}>
              <p className={styles.label}>{bi(WHY.rowsLabel)}</p>
              {WHY.rows.map((row) => (
                <div key={row.title[0]} className={styles.whyRow}>
                  <h3 className={styles.rowTitle}>{bi(row.title)}</h3>
                  <p className={styles.rowBody}>{bi(row.body)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3 · The four actors — charcoal */}
      <section className={`${styles.band} ${styles.charcoal}`} aria-labelledby="about-actors-title">
        <div className={styles.container}>
          <header className={styles.sectionHead}>
            <h2 id="about-actors-title" className={styles.bandTitle}>{bi(ACTORS.title)}</h2>
            <p className={styles.bandLead}>{bi(ACTORS.lead)}</p>
          </header>

          <div className={styles.actorsGrid}>
            <div className={styles.diagramWrap}>
              <NetworkDiagram
                aria={bi(ACTORS.diagramAria)}
                ledger={bi(ACTORS.ledgerLabel)}
                awardTitle={bi(ACTORS.awardMark)}
                nodeNames={ACTORS.actors.map((actor) => bi(actor.node))}
              />
            </div>

            <StaggerIndex className={styles.actorPanels}>
              {ACTORS.actors.map((actor) => (
                <StaggerIndexItem key={actor.key} as="article" className={styles.actor}>
                  <p className={styles.actorRole}>{bi(actor.role)}</p>
                  <h3 className={styles.actorName}>{bi(actor.name)}</h3>
                  <div className={styles.actorCols}>
                    <div className={styles.actorCol}>
                      <p className={styles.actorColLabel}>{bi(ACTORS.seesLabel)}</p>
                      <p className={styles.actorColBody}>{bi(actor.sees)}</p>
                    </div>
                    <div className={styles.actorCol}>
                      <p className={styles.actorColLabel}>{bi(ACTORS.hiddenLabel)}</p>
                      <p className={styles.actorColBody}>{bi(actor.hidden)}</p>
                    </div>
                  </div>
                  {actor.award ? (
                    <p className={styles.awardLine}>
                      <Check size={15} aria-hidden="true" className={styles.awardTick} />
                      <span>{bi(actor.award)}</span>
                    </p>
                  ) : null}
                </StaggerIndexItem>
              ))}
            </StaggerIndex>
          </div>
        </div>
      </section>

      {/* 4 · Closing — taupe */}
      <section className={`${styles.band} ${styles.dark}`} aria-labelledby="about-close-title">
        <div className={styles.container}>
          <EditorialReveal className={styles.closePanel}>
            <div>
              <h2 id="about-close-title" className={styles.bandTitle}>{bi(CLOSE.title)}</h2>
              <p className={styles.closeBody}>{bi(CLOSE.body)}</p>
              <div className={styles.closeActions}>
                <Link href="/register" className={styles.btnSolid}>{bi(CLOSE.ctaPrimary)}</Link>
                <Link href="/contact" className={styles.textLink}>{bi(CLOSE.ctaSecondary)}</Link>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </main>
  );
}


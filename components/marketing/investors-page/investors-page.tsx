"use client";

/**
 * /investors — rebuilt standalone investor page.
 *
 * Band order (strict polarity alternation):
 *   1 hero, dark            2 the network, light     3 the record photo, dark
 *   4 revenue ledger, light 5 reading commitments, dark  6 close, light
 *
 * Tokens only, from app/palette.css. 1px hairlines only; sage appears solely
 * on the two verified in-product states; gold never enters the page body.
 * The signature moment is the revenue ledger: rows draw in one after another,
 * each hairline sweeping left-to-right. Every motion path is guarded by
 * useReducedMotion, either inside the shared primitives or locally here.
 */

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import {
  EditorialReveal,
  StaggerIndex,
  StaggerIndexItem,
} from "@/components/marketing/motion-primitives";
import styles from "./investors-page.module.css";

const editorialEase = [0.16, 1, 0.3, 1] as const;

type Side = { name: string; body: string };
type Stream = { name: string; earned: string };
type Commitment = { name: string; body: string };

type Copy = {
  hero: { title: string; lead: string; primary: string; secondary: string };
  heroImageAlt: string;
  network: {
    title: string;
    lead: string;
    sides: Side[];
    markCaption: string;
    chip: string;
    verifiedLabel: string;
    verified: string[];
  };
  recordCaption: string;
  recordImageAlt: string;
  model: {
    title: string;
    lead: string;
    colStream: string;
    colEarned: string;
    streams: Stream[];
    footnote: string;
  };
  reading: { title: string; lead: string; items: Commitment[] };
  close: { title: string; lead: string; primary: string; secondary: string };
};

const HERO_IMAGE = {
  src: "/src-albatros-entrance.webp",
  objectPosition: "68% 45%",
} as const;

const RECORD_IMAGE = {
  src: "/hero/source/kitchen-brigade.jpg",
  objectPosition: "center 35%",
} as const;

const EN: Copy = {
  hero: {
    title: "What is built, and how it is designed to earn.",
    lead: "HotelsVendors is a procurement network for Egyptian hospitality: hotels, suppliers, carriers and independent finance partners working around one accountable procurement record. This page describes what exists in the product today and the revenue model the network is designed around.",
    primary: "Contact the team",
    secondary: "Review the platform",
  },
  heroImageAlt:
    "Hotel entrance where deliveries are checked against the order",
  network: {
    title: "Four sides, one accountable record.",
    lead: "Every requirement, comparison, approval, delivery and invoice settles on a single procurement record the hotel owns. The platform's job is to keep that record complete, from the first requirement to the matched invoice.",
    sides: [
      {
        name: "Hotels",
        body: "Frame the requirement, approve the award and receive the goods. The record belongs to the property that owns the purchase.",
      },
      {
        name: "Suppliers",
        body: "Answer structured requirements with fixed prices and available quantities, instead of competing inside a chat thread.",
      },
      {
        name: "Carriers",
        body: "Move the goods and record delivery against the same order the record already holds.",
      },
      {
        name: "Independent finance partners",
        body: "Bring liquidity under their own credit decisions. HotelsVendors holds no funds and extends no credit.",
      },
    ],
    markCaption: "Egypt · Hospitality procurement network",
    chip: "In the product",
    verifiedLabel: "Verified in the product",
    verified: [
      "The solver and allocation engine, working between requirement and award.",
      "HOVIN, the field app that closes dock receiving and delivery verification on the phone.",
    ],
  },
  recordCaption:
    "Where the goods move, the record follows: requirement, receiving, verification.",
  recordImageAlt: "Hotel kitchen brigade at work behind a loaded service counter",
  model: {
    title: "Five revenue streams, designed before they are earned.",
    lead: "This is how the network is meant to make money, stated as design. The first figures will come from completed network activity.",
    colStream: "Revenue stream",
    colEarned: "How it is earned",
    streams: [
      {
        name: "Transaction fee",
        earned: "A percentage of every order completed on the network.",
      },
      {
        name: "Supplier subscriptions",
        earned: "Suppliers pay to hold a standing place on the network.",
      },
      {
        name: "Logistics markup",
        earned: "Delivery priced as part of the fulfilled order.",
      },
      {
        name: "Factoring spread",
        earned: "A share of the financing spread when an independent partner funds a verified invoice.",
      },
      {
        name: "ETA-compliance services",
        earned: "Compliance work that keeps every invoice acceptable to the Egyptian Tax Authority.",
      },
    ],
    footnote:
      "Every stream above is written as design intent. Figures will be published from completed network activity, with the evidence behind them.",
  },
  reading: {
    title: "How to read this page.",
    lead: "Three commitments this page is held to.",
    items: [
      {
        name: "Stated as design",
        body: "Revenue streams are described the way the model is built, and the first figures will come from completed network activity.",
      },
      {
        name: "Pilot stage",
        body: "The workflow runs with pilot hotels and suppliers. Broader scale is not claimed on this page.",
      },
      {
        name: "Evidence first",
        body: "What the product does today is described as it does it, and every sentence on this page points at something a reader can open and check.",
      },
    ],
  },
  close: {
    title: "Then talk to the team.",
    lead: "Review the public platform, form your questions, and bring them to a direct conversation with the team.",
    primary: "Contact the team",
    secondary: "Review the platform",
  },
};

const AR: Copy = {
  hero: {
    title: "ما بُني، وكيف صُمِّم ليكسب.",
    lead: "HotelsVendors شبكة توريد لقطاع الضيافة المصري: فنادق وموردون وناقلون وشركاء تمويل مستقلون يعملون حول سجل شراء واحد قابل للمساءلة. تصف هذه الصفحة ما هو قائم في المنتج اليوم، ونموذج الإيراد الذي صُمِّمت الشبكة حوله.",
    primary: "تواصل مع الفريق",
    secondary: "راجع المنصة",
  },
  heroImageAlt:
    "مدخل الفندق حيث تُفحص التسليمات مقابل الطلب",
  network: {
    title: "أربعة أطراف، وسجل واحد قابل للمساءلة.",
    lead: "كل متطلب ومقارنة واعتماد وتسليم وفاتورة يستقر على سجل شراء واحد تملكه الفندق. مهمة المنصة أن تبقي هذا السجل كاملًا، من أول متطلب حتى الفاتورة المطابقة.",
    sides: [
      {
        name: "الفنادق",
        body: "تطرح المتطلب، تعتمد الترسية، وتستلم البضاعة. السجل ملك للفندق الذي يملك الشراء.",
      },
      {
        name: "الموردون",
        body: "يجيبون المتطلبات المنظمة بأسعار ثابتة وكميات متاحة، بدل التنافس داخل محادثة.",
      },
      {
        name: "الناقلون",
        body: "ينقلون البضاعة ويسجّلون التسليم على الأمر نفسه الذي يحفظه السجل.",
      },
      {
        name: "شركاء التمويل المستقلون",
        body: "يوفرون السيولة وفق قرارات ائتمانية خاصة بهم. لا تحتفظ HotelsVendors بأموال ولا تمنح ائتمانًا.",
      },
    ],
    markCaption: "مصر · شبكة توريد الضيافة",
    chip: "في المنتج",
    verifiedLabel: "موثَّق في المنتج",
    verified: [
      "محرك الحلول والتوزيع، عامل بين المتطلب والترسية.",
      "HOVIN، تطبيق الميدان الذي يغلق الاستلام عند الرصيف وتوثيق التسليم على الهاتف.",
    ],
  },
  recordCaption: "حيث تتحرك البضاعة، يتبعها السجل: متطلب، استلام، توثيق.",
  recordImageAlt: "فريق مطبخ فندقي يعمل خلف طاولة خدمة مجهزة",
  model: {
    title: "خمسة مصادر للإيراد، صُمِّمت قبل أن تُكسب.",
    lead: "هكذا صُمِّمت الشبكة لتكسب، وهذا وصف تصميم. الأرقام الأولى ستأتي من نشاط مكتمل على الشبكة.",
    colStream: "مصدر الإيراد",
    colEarned: "كيف يُكسب",
    streams: [
      {
        name: "عمولة الطلبات المكتملة",
        earned: "نسبة من كل طلب يكتمل على الشبكة.",
      },
      {
        name: "اشتراكات الموردين",
        earned: "المورد يدفع مقابل مكان عمل دائم على الشبكة.",
      },
      {
        name: "هامش الخدمات اللوجستية",
        earned: "التوصيل يُسعَّر داخل الطلب المنفَّذ.",
      },
      {
        name: "فارق التخصيم",
        earned: "حصة من فارق التمويل حين يموّل شريك مستقل فاتورة تم التحقق منها.",
      },
      {
        name: "خدمات الامتثال للفاتورة الإلكترونية",
        earned: "عمل امتثال يُبقي كل فاتورة مقبولة لدى مصلحة الضرائب المصرية.",
      },
    ],
    footnote:
      "كل ما سبق مكتوب كنية تصميم. ستُنشر الأرقام الأولى من نشاط الشبكة المكتمل، ومعها الأدلة التي بُنيت عليها.",
  },
  reading: {
    title: "كيف تُقرأ هذه الصفحة.",
    lead: "ثلاثة التزامات تلتزم بها هذه الصفحة.",
    items: [
      {
        name: "وصف تصميم",
        body: "مصادر الإيراد موصوفة كما بُني النموذج، والأرقام الأولى ستأتي من نشاط مكتمل على الشبكة.",
      },
      {
        name: "مرحلة تجريبية",
        body: "يعمل سير العمل مع فنادق وموردين في مرحلة تجريبية، ولا تُدَّعى هنا أي مراحل توسع أوسع.",
      },
      {
        name: "الدليل أولًا",
        body: "ما يفعله المنتج اليوم يُوصف كما يفعله، وكل جملة في هذه الصفحة تشير إلى ما يمكن للقارئ فتحه والتحقق منه.",
      },
    ],
  },
  close: {
    title: "ثم تحدث إلى الفريق.",
    lead: "راجع المنصة العامة، وكوّن أسئلتك، ثم أحضرها إلى حديث مباشر مع الفريق.",
    primary: "تواصل مع الفريق",
    secondary: "راجع المنصة",
  },
};

/* The signature moment: ledger rows draw in sequence while each hairline
   sweeps across. Under reduced motion the variants never activate and the
   ledger renders in its final state. */
const ledgerRowVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: editorialEase },
  },
};

const ledgerRuleVariants: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.7, ease: editorialEase } },
};

export function InvestorsPage() {
  const { locale, isRTL } = useLanguage();
  const c = locale === "ar" ? AR : EN;
  const reduce = useReducedMotion();

  return (
    <main className={styles.page} dir={isRTL ? "rtl" : "ltr"}>
      {/* Band 1 · Hero — dark */}
      <section className={styles.heroBand} aria-labelledby="inv-hero-title">
        <div className={styles.shell} data-hero-grid="">
          <div>
            <EditorialReveal>
              <h1 id="inv-hero-title" className={styles.display}>
                {c.hero.title}
              </h1>
            </EditorialReveal>
            <EditorialReveal delay={0.08}>
              <p className={`${styles.lead} ${styles.leadOnDark}`}>{c.hero.lead}</p>
            </EditorialReveal>
            <EditorialReveal delay={0.16}>
              <div className={styles.actions}>
                <Link href="/contact" className={styles.primaryBtn}>
                  {c.hero.primary}
                </Link>
                <Link href="/platform" className={styles.ghostBtn}>
                  {c.hero.secondary}
                </Link>
              </div>
            </EditorialReveal>
          </div>
          <EditorialReveal delay={0.12} className={styles.heroPlate}>
            <Image
              src={HERO_IMAGE.src}
              alt={c.heroImageAlt}
              fill
              priority
              sizes="(max-width: 1119px) 100vw, 520px"
              style={{
                objectFit: "cover",
                objectPosition: HERO_IMAGE.objectPosition,
              }}
            />
          </EditorialReveal>
        </div>
      </section>

      {/* Band 2 · The network — light */}
      <section className={styles.lightBand} aria-labelledby="inv-network-title">
        <div className={styles.shell} data-network-grid="">
          <div>
            <EditorialReveal>
              <h2 id="inv-network-title" className={styles.sectionTitle}>
                {c.network.title}
              </h2>
            </EditorialReveal>
            <EditorialReveal delay={0.08}>
              <p className={styles.lead}>{c.network.lead}</p>
            </EditorialReveal>
            <StaggerIndex className={styles.sideList}>
              {c.network.sides.map((side) => (
                <StaggerIndexItem key={side.name} className={styles.sideRow}>
                  <h3 className={styles.sideName}>{side.name}</h3>
                  <p className={styles.sideBody}>{side.body}</p>
                </StaggerIndexItem>
              ))}
            </StaggerIndex>
          </div>
          <div>
            <EditorialReveal className={styles.markPanel}>
              <div className={styles.markRow}>
                <Image
                  src="/logo-horse.png"
                  alt=""
                  width={30}
                  height={30}
                  aria-hidden="true"
                />
                <span className={styles.markName}>HotelsVendors</span>
              </div>
              <p className={styles.markCaption}>{c.network.markCaption}</p>
            </EditorialReveal>
            <EditorialReveal delay={0.08} className={styles.verifiedPanel}>
              <p className={styles.verifiedLabel}>{c.network.verifiedLabel}</p>
              {c.network.verified.map((line) => (
                <div key={line} className={styles.verifiedRow}>
                  <span className={styles.chip}>{c.network.chip}</span>
                  <p className={styles.verifiedText}>{line}</p>
                </div>
              ))}
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* Band 3 · The record, photographed — dark */}
      <section className={styles.darkBand} aria-label={c.recordCaption}>
        <div className={styles.shell}>
          <figure className={styles.recordFigure}>
            <EditorialReveal className={styles.recordPlate}>
              <Image
                src={RECORD_IMAGE.src}
                alt={c.recordImageAlt}
                fill
                sizes="(max-width: 1119px) 92vw, 1240px"
                style={{
                  objectFit: "cover",
                  objectPosition: RECORD_IMAGE.objectPosition,
                }}
              />
            </EditorialReveal>
            <EditorialReveal delay={0.1}>
              <p className={styles.recordCaption}>{c.recordCaption}</p>
            </EditorialReveal>
          </figure>
        </div>
      </section>

      {/* Band 4 · Revenue ledger — light, signature moment */}
      <section className={styles.lightBand} aria-labelledby="inv-model-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="inv-model-title" className={styles.sectionTitle}>
              {c.model.title}
            </h2>
          </EditorialReveal>
          <EditorialReveal delay={0.08}>
            <p className={styles.lead}>{c.model.lead}</p>
          </EditorialReveal>
          <motion.div
            className={styles.ledger}
            initial={reduce ? false : "hidden"}
            whileInView={reduce ? undefined : "show"}
            viewport={{ once: true, amount: 0.2 }}
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.14 } },
            }}
          >
            <div className={styles.ledgerHead} aria-hidden="true">
              <span>{c.model.colStream}</span>
              <span>{c.model.colEarned}</span>
            </div>
            {c.model.streams.map((stream, index) => (
              <motion.div
                key={stream.name}
                className={styles.ledgerRow}
                variants={ledgerRowVariants}
              >
                <motion.span
                  className={styles.ledgerRule}
                  variants={ledgerRuleVariants}
                  aria-hidden="true"
                />
                <div className={styles.ledgerStream}>
                  <span className={styles.ledgerIndex} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className={styles.ledgerName}>{stream.name}</h3>
                </div>
                <p className={styles.ledgerEarned}>{stream.earned}</p>
              </motion.div>
            ))}
          </motion.div>
          <EditorialReveal>
            <p className={styles.modelNote}>{c.model.footnote}</p>
          </EditorialReveal>
        </div>
      </section>

      {/* Band 5 · Reading commitments — dark */}
      <section className={styles.darkBand} aria-labelledby="inv-reading-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="inv-reading-title" className={styles.sectionTitle}>
              {c.reading.title}
            </h2>
          </EditorialReveal>
          <EditorialReveal delay={0.08}>
            <p className={`${styles.lead} ${styles.leadOnDark}`}>{c.reading.lead}</p>
          </EditorialReveal>
          <StaggerIndex className={styles.readList}>
            {c.reading.items.map((item) => (
              <StaggerIndexItem key={item.name} className={styles.readRow}>
                <h3 className={styles.readName}>{item.name}</h3>
                <p className={styles.readBody}>{item.body}</p>
              </StaggerIndexItem>
            ))}
          </StaggerIndex>
        </div>
      </section>

      {/* Band 6 · Close — light */}
      <section className={styles.lightBand} aria-labelledby="inv-close-title">
        <div className={styles.shell}>
          <EditorialReveal>
            <h2 id="inv-close-title" className={styles.sectionTitle}>
              {c.close.title}
            </h2>
          </EditorialReveal>
          <EditorialReveal delay={0.08}>
            <p className={styles.lead}>{c.close.lead}</p>
          </EditorialReveal>
          <EditorialReveal delay={0.16}>
            <div className={styles.actions}>
              <Link href="/contact" className={styles.inkBtn}>
                {c.close.primary}
              </Link>
              <Link href="/platform" className={styles.lineBtn}>
                {c.close.secondary}
              </Link>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </main>
  );
}

"use client";

/**
 * /solutions/hotels — the buyer side, rebuilt as its own designed page.
 *
 * Band map (alternating polarity, never two of the same polarity touching):
 *   1 hero          dark   — entrance photograph, h1, CTAs
 *   2 record        light  — signature moment: a procurement record that
 *                            assembles line-by-line, scroll-linked
 *   3 comparison    dark   — responses on one line, masked supplier names
 *   4 approval      light  — named approver + dock evidence, kitchen photo
 *   5 money         dark   — negotiated terms, optional finance, ETA readiness
 *   6 close         light  — buffet photograph, final CTAs
 *
 * Tokens only (app/palette.css). Motion: opacity + 8px rise, 240ms, ease-out,
 * nothing loops, reduced motion leaves every state visible.
 * Every string is an [en, ar] pair; index 0 renders in English, 1 in Arabic.
 */

import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./solutions-hotels-page.module.css";

type Line = readonly [string, string];

type MaskedRow = {
  response: Line;
  spec: Line;
  available: Line;
  lead: Line;
  terms: Line;
};

type RecordLineDef = {
  label: Line;
  body: Line;
  chip?: Line;
  masked?: boolean;
};

const HERO_META: Line = ["HotelsVendors · The hotel buyer side", "HotelsVendors · جانب المشتري الفندقي"];
const HERO_TITLE: Line = ["From requirement to invoice, one record.", "من المتطلب إلى الفاتورة، سجلٌ واحد."];
const HERO_LEAD: Line = [
  "State the request once, compare supplier answers on the same line, approve by name, and receive against evidence. HotelsVendors keeps the whole purchase on one record your hotel can defend later.",
  "اذكر الطلب مرة واحدة، وقارن ردود الموردين على السطر نفسه، واعتمد بالاسم، واستلم بدليل موثق. تحفظ HotelsVendors عملية الشراء كاملة في سجل واحد يستطيع فندقك الدفاع عنه لاحقًا.",
];
const PRIMARY_CTA: Line = ["Register a hotel workspace", "أنشئ مساحة فندق"];
const SECONDARY_CTA: Line = ["See the platform", "شاهد المنصة"];
const HERO_ALT: Line = ["Hotel entrance at night as supplier deliveries arrive", "مدخل فندق ليلًا تصل إليه توريدات الموردين"];

const RECORD_TITLE: Line = ["See a purchase become a record.", "شاهد عملية الشراء تتحول إلى سجل."];
const RECORD_LEAD: Line = [
  "Scroll, and the record fills in the way a real purchase does. The requirement comes first, the answers land against it, and every step after that leaves its own line.",
  "مرّر، فيكتمل السجل بترتيب الشراء الحقيقي. المتطلب أولًا، ثم تصل الردود إليه، وكل خطوة تترك سطرها الخاص.",
];
const SHEET_LABEL: Line = ["Sample procurement record", "نموذج سجل مشتريات"];
const RECORD_CAPTION: Line = [
  "Sample data. Your records carry your own items and your own numbers.",
  "بيانات توضيحية. سجلاتك تحمل بنودك وأرقامك أنت.",
];
const RECORD_LINES: ReadonlyArray<RecordLineDef> = [
  {
    label: ["Requirement", "المتطلب"],
    body: ["Long-grain rice, 25 kg bags · qty 12 · central store, Tuesday morning", "أرز حبة طويلة، أكياس 25 كجم · الكمية 12 · المخزن الرئيسي، صباح الثلاثاء"],
  },
  {
    label: ["Responses", "الردود"],
    body: ["Three suppliers answered on the specification as written", "ثلاثة موردين أجابوا على المواصفات كما كُتبت"],
    masked: true,
  },
  {
    label: ["Approval", "الاعتماد"],
    body: ["Approved by the named approver, inside the hotel's own rules", "اعتمد المسؤول المحدد بالاسم، داخل قواعد الفندق نفسها"],
    chip: ["Approved", "معتمد"],
  },
  {
    label: ["Receiving", "الاستلام"],
    body: ["Quantities counted at the dock · one variance recorded · photos attached", "جُردت الكميات عند الرصيف · سُجل فارق واحد · الصور مرفقة"],
  },
  {
    label: ["Invoice", "الفاتورة"],
    body: ["Invoice issued on the record · supplier identity revealed · built for Egyptian e-invoicing", "فاتورة صادرة على السجل · انكشفت هوية المورّد · مبنية وفق منظومة الفوترة الإلكترونية"],
    chip: ["ETA-ready", "جاهزة للمنظومة"],
  },
];

const BOARD_TITLE: Line = ["Answers arrive comparable.", "تصل الردود قابلة للمقارنة."];
const BOARD_LEAD: Line = [
  "Every supplier answers the specification you wrote. Price, available quantity, lead time and payment terms land in the same columns, so the comparison reads across instead of sideways.",
  "كل مورد يجيب على المواصفات التي كتبتها. يستقر السعر والكمية المتاحة ومدة التوريد وشروط السداد في الأعمدة نفسها، وتصبح المقارنة قراءةً أفقية واحدة.",
];
const BOARD_LABEL: Line = ["Same line, every time", "السطر نفسه في كل مرة"];
const BOARD_HEAD: ReadonlyArray<Line> = [
  ["Response", "الاستجابة"],
  ["Specification", "المواصفات"],
  ["Available", "المتاح"],
  ["Lead time", "مدة التوريد"],
  ["Terms", "الشروط"],
  ["Supplier", "المورّد"],
];
const BOARD_ROWS: ReadonlyArray<MaskedRow> = [
  { response: ["Response A", "الاستجابة أ"], spec: ["As specified", "كما حُدد"], available: ["480 units", "480 وحدة"], lead: ["48 hours", "48 ساعة"], terms: ["Net 30", "صافي 30"] },
  { response: ["Response B", "الاستجابة ب"], spec: ["As specified", "كما حُدد"], available: ["300 units", "300 وحدة"], lead: ["72 hours", "72 ساعة"], terms: ["Net 15", "صافي 15"] },
  { response: ["Response C", "الاستجابة ج"], spec: ["Substitution offered*", "بديل مقترح*"], available: ["600 units", "600 وحدة"], lead: ["24 hours", "24 ساعة"], terms: ["Net 30", "صافي 30"] },
];
const BOARD_FOOTNOTE: Line = [
  "*Response C offered a different brand. The substitution stays visible on the line, and the choice remains yours.",
  "*قدّمت الاستجابة (ج) علامة تجارية مختلفة. يبقى البديل ظاهرًا على السطر، والقرار قرارك.",
];
const MASKED_NOTE: Line = [
  "Names stay masked until an invoice exists on the record. You award on the answer, and the identity arrives with the paperwork.",
  "تبقى الأسماء مجهولة حتى توجد فاتورة على السجل. تُبنى الثقة على الرد، وتأتي الهوية مع الفاتورة.",
];
const MASKED_CHIP: Line = ["Masked", "مجهولة"];

const DECIDE_TITLE: Line = ["A person decides. The dock confirms.", "شخصٌ يقرر، والرصيف يؤكد."];
const APPROVE_HEAD: Line = ["Approval with a name on it", "اعتماد يحمل اسمًا"];
const APPROVE_BODY: Line = [
  "The approver is named on the record and acts inside your hotel's own approval rules. Thresholds, signing levels and spending limits stay yours, and the record proves who saw what, and when.",
  "المعتمد مذكور بالاسم على السجل ويعمل وفق قواعد الاعتماد الخاصة بفندقك. تبقى الحدود ومستويات التوقيع وصلاحيات الصرف ملكك، ويثبت السجل من رأى ما، ومتى.",
];
const RECEIVE_HEAD: Line = ["Receiving is evidence", "الاستلام دليلٌ"];
const RECEIVE_BODY: Line = [
  "Deliveries are checked where they arrive: quantities counted against the order, variances recorded on the line, photos kept with the record. Finance settles against what the dock counted, and the argument ends there.",
  "تُفحص التوريدات حيث تصل: الكميات تُجرد مقابل الأمر، والفروق تُسجل على السطر، والصور تُحفظ مع السجل. تسوّي المالية على ما جرده الرصيف، وينتهي الخلاف هناك.",
];
const KITCHEN_CAPTION: Line = ["Where the requirement starts", "حيث يبدأ المتطلب"];
const KITCHEN_ALT: Line = ["Kitchen brigade at work during service", "طاقم المطبخ أثناء العمل"];

const MONEY_TITLE: Line = ["Your terms, and finance when you want it.", "شروطك، وتمويل حين تحتاجه."];
const MONEY_LEAD: Line = [
  "Payment terms are negotiated hotel by hotel, and they stay between you and your supplier. When an approved invoice needs carrying, independent finance partners on the network can take it on. The credit decision belongs to the funder; HotelsVendors does not lend.",
  "تُتفاوض شروط السداد فندقًا بفندق وتبقى بينك وبين مورّدك. وإذا احتاجت فاتورة معتمدة إلى من يحملها، تولى ذلك شركاء تمويل مستقلون على الشبكة. قرار الائتمان يبقى للممول، وHotelsVendors لا يُقرض.",
];
const ETA_LABEL: Line = ["Engineering note", "ملاحظة هندسية"];
const ETA_TITLE: Line = ["Invoices leave the record ETA-ready.", "الفواتير تخرج من السجل جاهزة للمنظومة."];
const ETA_BODY: Line = [
  "Invoices assembled on a record carry the structure Egyptian e-invoicing expects, and submission runs as background engineering on the platform. We claim the readiness and leave certification to the regulator.",
  "الفواتير الصادرة على السجل تحمل البنية التي تتوقعها منظومة الفوترة الإلكترونية المصرية، ويتم التقديم كهندسة خلفية داخل المنصة. نثبت الجاهزية الهندسية، ونترك الاعتماد للجهة المنظمة.",
];

const CLOSE_CAPTION: Line = ["Daily demand, recorded properly", "طلب يومي، مسجل كما يجب"];
const BUFFET_ALT: Line = ["Buffet line set for hotel service", "خط بوفيه مهيأ لخدمة الفندق"];
const CLOSE_TITLE: Line = ["Open the workspace. State the first requirement.", "افتح المساحة، واذكر أول متطلب."];
const CLOSE_BODY: Line = [
  "Registration sets up your hotel workspace. Add the properties you run, invite the approvers you trust, and put the first requirement on a record. The rest of the purchase follows the same line.",
  "التسجيل ينشئ مساحة فندقك. أضف الفنادق التي تديرها، واستدعِ المعتمدين الذين تثق بهم، وسجل أول متطلب على سجل. بقية الشراء يسير على السطر نفسه.",
];

/** DESIGN.md motion: opacity + 8px rise, 240ms, ease-out, once. */
function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.24, ease: "easeOut", delay }}
    >
      {children}
    </motion.div>
  );
}

/** One ledger line of the procurement record, revealed by scroll progress. */
function RecordLineView({
  index,
  total,
  progress,
  label,
  chip,
  masked,
  children,
  chipClass,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
  label: string;
  chip?: string;
  masked?: boolean;
  children: ReactNode;
  chipClass: string;
}) {
  const reduce = useReducedMotion();
  const [armed, setArmed] = useState(false);
  const start = (index / total) * 0.75;
  const end = start + 0.14;
  const opacity = useTransform(progress, [start, end], [0, 1]);
  const y = useTransform(progress, [start, end], [8, 0]);

  // Visible by default (SSR, no-JS, reduced motion); the scroll-linked state
  // arms one frame after hydration so motion only enhances.
  useEffect(() => {
    if (reduce) return;
    const raf = requestAnimationFrame(() => setArmed(true));
    return () => cancelAnimationFrame(raf);
  }, [reduce]);

  return (
    <motion.div className={styles.recordLine} style={armed ? { opacity, y } : undefined}>
      <span className={styles.recordLabel}>{label}</span>
      <div className={styles.recordBody}>
        {children}
        <div className={styles.recordChips}>
          {masked ? <span className={styles.chipMaskedOnLight}>●●●●</span> : null}
          {chip ? <span className={chipClass}>{chip}</span> : null}
        </div>
      </div>
    </motion.div>
  );
}

export function SolutionsHotelsPage() {
  const { locale, isRTL } = useLanguage();
  const i = locale === "ar" ? 1 : 0;
  const t = (line: Line) => line[i];

  const sheetRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: sheetRef,
    offset: ["start 0.9", "end 0.6"],
  });

  return (
    <main className={styles.page} dir={isRTL ? "rtl" : "ltr"}>
      {locale === "ar" && (
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap"
          precedence="default"
        />
      )}

      {/* 1 · hero — dark */}
      <section className={`${styles.band} ${styles.bandDark}`} aria-labelledby="hv-hotels-hero-title">
        <div className={styles.shell}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <h1 id="hv-hotels-hero-title" className={styles.display}>{t(HERO_TITLE)}</h1>
              <p className={styles.lead}>{t(HERO_LEAD)}</p>
              <div className={styles.actions}>
                <Link href="/register?type=hotel" className={`${styles.btn} ${styles.btnSolidOnDark}`}>
                  {t(PRIMARY_CTA)}
                </Link>
                <Link href="/" className={`${styles.btn} ${styles.btnGhostOnDark}`}>
                  {t(SECONDARY_CTA)}
                </Link>
              </div>
            </div>
            <div className={styles.heroPlate}>
              <Image
                src="/hero-entrance.jpg"
                alt={t(HERO_ALT)}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 42vw"
                style={{ objectFit: "cover", objectPosition: "center" }}
              />
            </div>
          </div>
          <p className={styles.heroBaseline}>{t(HERO_META)}</p>
        </div>
      </section>

      {/* 2 · the record — light, signature scroll assembly */}
      <section className={`${styles.band} ${styles.bandLight}`} aria-labelledby="hv-hotels-record-title">
        <div className={styles.shell}>
          <Reveal>
            <h2 id="hv-hotels-record-title" className={styles.titleH}>{t(RECORD_TITLE)}</h2>
            <p className={styles.sectionLead}>{t(RECORD_LEAD)}</p>
          </Reveal>
          <Reveal delay={0.08}>
            <div className={styles.recordMat}>
              <div className={styles.sheet} ref={sheetRef}>
                <div className={styles.sheetHead}>
                  <span className={styles.markBox} aria-hidden="true">
                    <Image src="/logo-horse.png" alt="" width={22} height={22} />
                  </span>
                  <span className={styles.sheetTitle}>{t(SHEET_LABEL)}</span>
                </div>
                <div className={styles.sheetBody}>
                  {RECORD_LINES.map((line, index) => (
                    <RecordLineView
                      key={line.label[0]}
                      index={index}
                      total={RECORD_LINES.length}
                      progress={scrollYProgress}
                      label={t(line.label)}
                      chip={line.chip ? t(line.chip) : undefined}
                      masked={line.masked}
                      chipClass={styles.chipSage}
                    >
                      <span className={styles.recordText}>{t(line.body)}</span>
                    </RecordLineView>
                  ))}
                </div>
              </div>
            </div>
            <p className={styles.sheetCaption}>{t(RECORD_CAPTION)}</p>
          </Reveal>
        </div>
      </section>

      {/* 3 · comparable answers — dark */}
      <section className={`${styles.band} ${styles.bandDark}`} aria-labelledby="hv-hotels-board-title">
        <div className={styles.shell}>
          <Reveal>
            <h2 id="hv-hotels-board-title" className={styles.titleH}>{t(BOARD_TITLE)}</h2>
            <p className={styles.sectionLead}>{t(BOARD_LEAD)}</p>
          </Reveal>
          <Reveal delay={0.08}>
            <div className={styles.boardPanel}>
              <p className={styles.boardLabel}>{t(BOARD_LABEL)}</p>
              <div className={styles.boardScroll}>
                <table className={styles.board}>
                  <thead>
                    <tr>
                      {BOARD_HEAD.map((head) => (
                        <th key={head[0]} scope="col">{t(head)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {BOARD_ROWS.map((row) => (
                      <tr key={row.response[0]}>
                        <td className={styles.boardKey}>{t(row.response)}</td>
                        <td>{t(row.spec)}</td>
                        <td className={styles.num}>{t(row.available)}</td>
                        <td className={styles.num}>{t(row.lead)}</td>
                        <td className={styles.num}>{t(row.terms)}</td>
                        <td><span className={styles.chipMaskedOnDark}>{t(MASKED_CHIP)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className={styles.boardFootnote}>{t(BOARD_FOOTNOTE)}</p>
            </div>
            <p className={styles.maskedNote}>{t(MASKED_NOTE)}</p>
          </Reveal>
        </div>
      </section>

      {/* 4 · approval and receiving — light */}
      <section className={`${styles.band} ${styles.bandLight}`} aria-labelledby="hv-hotels-decide-title">
        <div className={styles.shell}>
          <div className={styles.split}>
            <div>
              <Reveal>
                <h2 id="hv-hotels-decide-title" className={styles.titleH}>{t(DECIDE_TITLE)}</h2>
              </Reveal>
              <Reveal delay={0.06}>
                <div className={styles.pointBlock}>
                  <h3 className={styles.pointHead}>{t(APPROVE_HEAD)}</h3>
                  <p className={styles.body}>{t(APPROVE_BODY)}</p>
                </div>
              </Reveal>
              <Reveal delay={0.12}>
                <div className={styles.pointBlock}>
                  <h3 className={styles.pointHead}>{t(RECEIVE_HEAD)}</h3>
                  <p className={styles.body}>{t(RECEIVE_BODY)}</p>
                </div>
              </Reveal>
            </div>
            <figure className={styles.figure}>
              <div className={styles.photoPlate}>
                <Image
                  src="/hero/source/kitchen-brigade.jpg"
                  alt={t(KITCHEN_ALT)}
                  fill
                  sizes="(max-width: 900px) 100vw, 46vw"
                  style={{ objectFit: "cover", objectPosition: "center" }}
                />
              </div>
              <figcaption className={styles.photoCaption}>{t(KITCHEN_CAPTION)}</figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 5 · terms, finance, ETA readiness — dark */}
      <section className={`${styles.band} ${styles.bandDark}`} aria-labelledby="hv-hotels-money-title">
        <div className={styles.shell}>
          <div className={styles.moneyGrid}>
            <div>
              <Reveal>
                <h2 id="hv-hotels-money-title" className={styles.titleH}>{t(MONEY_TITLE)}</h2>
                <p className={styles.sectionLead}>{t(MONEY_LEAD)}</p>
              </Reveal>
            </div>
            <Reveal delay={0.08}>
              <div className={styles.etaPanel}>
                <p className={styles.etaLabel}>{t(ETA_LABEL)}</p>
                <h3 className={styles.etaTitle}>{t(ETA_TITLE)}</h3>
                <p className={styles.body}>{t(ETA_BODY)}</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 6 · close — light */}
      <section className={`${styles.band} ${styles.bandLight}`} aria-labelledby="hv-hotels-close-title">
        <div className={styles.shell}>
          <figure className={styles.figureWide}>
            <div className={styles.photoWide}>
              <Image
                src="/buffet-line.jpg"
                alt={t(BUFFET_ALT)}
                fill
                sizes="(max-width: 900px) 100vw, 100vw"
                style={{ objectFit: "cover", objectPosition: "center" }}
              />
            </div>
            <figcaption className={styles.photoCaption}>{t(CLOSE_CAPTION)}</figcaption>
          </figure>
          <Reveal>
            <div className={styles.closeRow}>
              <h2 id="hv-hotels-close-title" className={styles.titleH}>{t(CLOSE_TITLE)}</h2>
              <div>
                <p className={styles.body}>{t(CLOSE_BODY)}</p>
                <div className={styles.actions}>
                  <Link href="/register?type=hotel" className={`${styles.btn} ${styles.btnSolidOnLight}`}>
                    {t(PRIMARY_CTA)}
                  </Link>
                  <Link href="/" className={`${styles.btn} ${styles.btnGhostOnLight}`}>
                    {t(SECONDARY_CTA)}
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}

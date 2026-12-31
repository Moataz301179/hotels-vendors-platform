"use client";

/**
 * /solutions/suppliers — the seller side, rebuilt as its own designed page.
 *
 * Band map (alternating polarity, never two of the same polarity touching):
 *   1 hero          dark   — tableware photograph, h1, CTA
 *   2 stages        light  — signature moment: a granted-request card flowing
 *                            granted → prepare → deliver → invoice, scroll-driven
 *   3 surfaces      dark   — the web desk edits, the phone prepares
 *   4 money         light  — evidenced receiving, ETA-ready invoices, linen photo
 *   5 rules         dark   — fixed prices, granted-only access, nothing public
 *   6 close         light  — final CTA
 *
 * Tokens only (app/palette.css). Motion: opacity + 8px rise, 240ms, ease-out,
 * nothing loops; the sticky stage flow collapses to a static stack on narrow
 * screens and under reduced motion. Every string is an [en, ar] pair.
 */

import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./solutions-suppliers-page.module.css";

type Line = readonly [string, string];

type StageDef = {
  key: string;
  title: Line;
  body: Line;
  chip?: Line;
  chipReady?: boolean;
};

const HERO_META: Line = ["HotelsVendors · The supplier side", "HotelsVendors · جانب المورّدين"];
const HERO_TITLE: Line = ["Answer with a fixed price and real quantities.", "أجب بسعر ثابت وكميات حقيقية."];
const HERO_LEAD: Line = [
  "Hotels state what they need. You answer the requests granted to your workspace with a fixed price and an available quantity, and everything you quote stays inside the authenticated workspace.",
  "تذكر الفنادق ما تحتاجه، وأنت تجيب على الطلبات الممنوحة لمساحتك بسعر ثابت وكمية متاحة. يبقى كل ما تعرضه داخل مساحة العمل الموثقة.",
];
const PRIMARY_CTA: Line = ["Register a supplier workspace", "أنشئ مساحة مورّد"];
const HERO_ALT: Line = ["Tableware and packaging prepared for hotel supply", "أدوات مائدة وتغليف جاهزة للتوريد إلى الفنادق"];

const STAGES_TITLE: Line = ["From granted request to invoice.", "من الطلب الممنوح إلى الفاتورة."];
const STAGES_LEAD: Line = [
  "Follow one granted request through the four stages of its life. The card moves as you scroll, and each stage is a real state of the same order.",
  "تابع طلبًا ممنوحًا واحدًا عبر مراحله الأربع. تتحرك البطاقة مع التمرير، وكل مرحلة حالة حقيقية للطلب نفسه.",
];
const CARD_LABEL: Line = ["Granted request · sample", "طلب ممنوح · نموذج"];
const STAGES_NOTE: Line = [
  "Sample content shown. Your workspace fills with your own requests.",
  "محتوى توضيحي؛ تمتلئ مساحتك بطلباتك أنت.",
];
const STAGES: ReadonlyArray<StageDef> = [
  {
    key: "granted",
    title: ["Granted", "ممنوح"],
    body: [
      "A hotel requirement matched to what you supply arrives in your workspace. You see the specification, the quantity and the delivery window. The hotel sees nothing of your terms yet.",
      "يصل طلب فندقي مطابق لما تورده إلى مساحتك. ترى المواصفات والكمية وموعد التسليم، ولا يرى الفندق شيئًا من شروطك بعد.",
    ],
    chip: ["On your desk", "على مكتبك"],
  },
  {
    key: "prepare",
    title: ["Prepare", "تحضير"],
    body: [
      "The phone lists today's quantities to prepare while the web desk holds your catalogue. You answer once, with a fixed price and the stock you can stand behind.",
      "يسرد الهاتف كميات اليوم المطلوب تحضيرها، بينما يحتفظ مكتب الويب بكتالوجك. تجيب مرة واحدة: سعر ثابت ومخزون تضمنه.",
    ],
    chip: ["Answered", "مُجاب"],
  },
  {
    key: "deliver",
    title: ["Deliver", "تسليم"],
    body: [
      "The hotel receives against the order line: quantities counted, variances recorded, photos kept. What arrived is on the record before anyone talks about money.",
      "يستلم الفندق مقابل سطر الأمر: الكميات تُجرد، والفروق تُسجل، والصور تُحفظ. يثبت ما وصل على السجل قبل أي حديث عن المال.",
    ],
    chip: ["Received", "مستلَم"],
  },
  {
    key: "invoice",
    title: ["Invoice", "فاتورة"],
    body: [
      "The confirmed receipt becomes an invoice on the record, assembled in the structure Egyptian e-invoicing expects. Your name reaches the hotel's record with the invoice.",
      "يتحول الاستلام المؤكد إلى فاتورة على السجل، مبنية وفق البنية التي تتوقعها منظومة الفوترة الإلكترونية المصرية. يصل اسمك إلى سجل الفندق مع الفاتورة.",
    ],
    chip: ["ETA-ready", "جاهزة للمنظومة"],
    chipReady: true,
  },
];

const SURFACES_TITLE: Line = ["The desk edits. The phone prepares.", "المكتب يعدّل، والهاتف يحضّر."];
const SURFACES_LEAD: Line = [
  "Two surfaces, split the way your week actually splits. Catalogue work belongs to a keyboard, and the store floor needs a screen that fits a pocket.",
  "سطحان يوافقان تقسيم أسبوعك الحقيقي: عمل الكتالوج للوحة المفاتيح، وأرض المخزن لشاشة تدخل الجيب.",
];
const DESK_LABEL: Line = ["Web desk · catalogue", "مكتب الويب · الكتالوج"];
const DESK_ROWS: ReadonlyArray<Line> = [
  ["Edit items and specifications", "عدّل البنود والمواصفات"],
  ["Update available quantities", "حدّث الكميات المتاحة"],
  ["Answer granted requests", "أجب الطلبات الممنوحة"],
];
const PHONE_LABEL: Line = ["Phone · on site", "الهاتف · في موقع العمل"];
const PHONE_ROWS: ReadonlyArray<Line> = [
  ["Quantities to prepare today", "كميات تُحضّر اليوم"],
  ["Delivery windows for today's orders", "مواعيد تسليم طلبات اليوم"],
  ["The full catalogue in your pocket", "الكتالوج كاملًا في جيبك"],
];

const MONEY_TITLE: Line = ["Faster money starts at their dock.", "النقد الأسرع يبدأ من رصيفهم."];
const MONEY_LEAD: Line = [
  "Receiving is evidenced on the buyer's side, so the invoice rests on confirmed quantities instead of a phone call. Confirmed receipts become invoices on the record, assembled in the structure Egyptian e-invoicing expects. Paperwork stops being the slow part of getting paid.",
  "الاستلام موثق لدى المشتري، فترتكز الفاتورة على كميات مؤكدة لا على مكالمة. يتحول الاستلام المؤكد إلى فاتورة على السجل، مبنية وفق البنية التي تتوقعها منظومة الفوترة الإلكترونية المصرية. لم تعد الأوراق الجزء الأبطأ في التحصيل.",
];
const MONEY_ROWS: ReadonlyArray<{ text: Line; confirmed?: boolean }> = [
  { text: ["A confirmed receipt raises the invoice", "الاستلام المؤكد يُصدر الفاتورة"], confirmed: true },
  { text: ["Invoice structure matches Egyptian e-invoicing", "بنية الفاتورة تطابق الفوترة الإلكترونية المصرية"] },
  { text: ["Your identity reaches the record with the invoice", "تظهر هويتك على السجل مع الفاتورة"] },
];
const CONFIRMED_CHIP: Line = ["Confirmed", "مؤكد"];
const LINEN_CAPTION: Line = ["Stock you can stand behind", "مخزون تضمنه"];
const LINEN_ALT: Line = ["Linen and housekeeping supplies stocked for hotel orders", "مفروشات ومستلزمات تدبير فندقي مخزنة لطلبات الفنادق"];

const RULES_TITLE: Line = ["Three rules protect your terms.", "ثلاث قواعد تحمي شروطك."];
const RULES: ReadonlyArray<{ title: Line; body: Line }> = [
  {
    title: ["Fixed prices, no auctions", "أسعار ثابتة، لا مزايدة"],
    body: [
      "You answer with a fixed price and an available quantity. There is no bidding on the network; hotels compare stated terms across suppliers, on the same line.",
      "تجيب بسعر ثابت وكمية متاحة. لا مزايدة على الشبكة، وتقارن الفنادق الشروط المعلنة عبر الموردين على السطر نفسه.",
    ],
  },
  {
    title: ["Granted requests only", "طلبات ممنوحة فقط"],
    body: [
      "Your workspace shows the requests granted to it, with specification and quantity as written. Access to your pricing lives inside an authenticated workspace and stops at its walls.",
      "تعرض مساحتك الطلبات الممنوحة لها بمواصفاتها وكمياتها كما كُتبت. يبقى الوصول إلى أسعارك داخل مساحة عمل موثقة، ولا يتجاوز أسوارها.",
    ],
  },
  {
    title: ["Nothing becomes a public offer", "لا عروض علنية"],
    body: [
      "Prices, stock and terms stay inside the authenticated workspace. Nothing you quote turns into a public binding offer, and nothing reaches a competitor's screen.",
      "الأسعار والمخزون والشروط تبقى داخل مساحة العمل الموثقة. لا يتحول ما تعرضه إلى عرض ملزم علني، ولا يتسرب إلى شاشة منافس.",
    ],
  },
];

const CLOSE_TITLE: Line = ["Register the desk. Answer the first request.", "سجّل المكتب، وأجب أول طلب."];
const CLOSE_BODY: Line = [
  "Create the supplier workspace, describe what you supply, and answer your first granted request with a fixed price. Your catalogue lives on the desk, your quantities stay honest, and your terms reach a hotel only with your invoice.",
  "أنشئ مساحة المورّد، ووصف ما تورده، وأجب أول طلب ممنوح بسعر ثابت. كتالوجك على مكتب الويب، وكمياتك تبقى صحيحة، وتصل شروطك إلى الفندق فقط مع فاتورتك.",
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

function stageIndexFor(progress: number, total: number): number {
  const clamped = Math.min(0.999, Math.max(0, progress));
  return Math.floor(clamped * total);
}

export function SolutionsSuppliersPage() {
  const { locale, isRTL } = useLanguage();
  const i = locale === "ar" ? 1 : 0;
  const t = (line: Line) => line[i];
  const reduce = useReducedMotion();

  const [compact, setCompact] = useState(false);
  const [active, setActive] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const flow = !compact && !reduce;
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (!flow) return;
    setActive(stageIndexFor(value, STAGES.length));
  });

  const stage = STAGES[active] ?? STAGES[0];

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
      <section className={`${styles.band} ${styles.bandDark}`} aria-labelledby="hv-suppliers-hero-title">
        <div className={styles.shell}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <h1 id="hv-suppliers-hero-title" className={styles.display}>{t(HERO_TITLE)}</h1>
              <p className={styles.lead}>{t(HERO_LEAD)}</p>
              <div className={styles.actions}>
                <Link href="/suppliers/signup" className={`${styles.btn} ${styles.btnSolidOnDark}`}>
                  {t(PRIMARY_CTA)}
                </Link>
              </div>
            </div>
            <div className={styles.heroPlate}>
              <Image
                src="/sup-reg-mostafa-mahmoud-tableware-packaging-di_hero-f287d4e76858.webp"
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

      {/* 2 · granted request through its stages — light, signature flow */}
      <section className={`${styles.band} ${styles.bandLight}`} aria-labelledby="hv-suppliers-stages-title">
        <div className={styles.shell}>
          <Reveal>
            <h2 id="hv-suppliers-stages-title" className={styles.titleH}>{t(STAGES_TITLE)}</h2>
            <p className={styles.sectionLead}>{t(STAGES_LEAD)}</p>
          </Reveal>

          {flow ? (
            <div className={styles.stageRun} ref={stageRef}>
              <div className={styles.stageSticky}>
                <div className={styles.cardMat}>
                  <div className={styles.card}>
                    <div className={styles.cardHead}>
                      <span className={styles.markBox} aria-hidden="true">
                        <Image src="/logo-horse.png" alt="" width={22} height={22} />
                      </span>
                      <span className={styles.cardTitle}>{t(CARD_LABEL)}</span>
                      <span className={stage.chipReady ? styles.chipSage : styles.chipPlain}>
                        {stage.chip ? t(stage.chip) : ""}
                      </span>
                    </div>
                    <motion.div
                      key={stage.key}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, ease: "easeOut" }}
                      className={styles.cardBody}
                    >
                      <h3 className={styles.stageTitle}>{t(stage.title)}</h3>
                      <p className={styles.body}>{t(stage.body)}</p>
                    </motion.div>
                    <ol className={styles.rail} aria-label={locale === "ar" ? "مراحل الطلب" : "Request stages"}>
                      {STAGES.map((item, index) => (
                        <li
                          key={item.key}
                          className={index === active ? styles.railStepActive : styles.railStep}
                          aria-current={index === active ? "step" : undefined}
                        >
                          {t(item.title)}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.stageStack}>
              {STAGES.map((item) => (
                <div key={item.key} className={styles.stackRow}>
                  <div className={styles.stackHead}>
                    <h3 className={styles.stageTitle}>{t(item.title)}</h3>
                    <span className={item.chipReady ? styles.chipSage : styles.chipPlain}>
                      {item.chip ? t(item.chip) : ""}
                    </span>
                  </div>
                  <p className={styles.body}>{t(item.body)}</p>
                </div>
              ))}
            </div>
          )}
          <p className={styles.sheetCaption}>{t(STAGES_NOTE)}</p>
        </div>
      </section>

      {/* 3 · desk and phone — dark */}
      <section className={`${styles.band} ${styles.bandDark}`} aria-labelledby="hv-suppliers-surfaces-title">
        <div className={styles.shell}>
          <Reveal>
            <h2 id="hv-suppliers-surfaces-title" className={styles.titleH}>{t(SURFACES_TITLE)}</h2>
            <p className={styles.sectionLead}>{t(SURFACES_LEAD)}</p>
          </Reveal>
          <div className={styles.surfaceGrid}>
            <Reveal delay={0.06}>
              <div className={styles.surfacePanel}>
                <p className={styles.surfaceLabel}>{t(DESK_LABEL)}</p>
                <ul className={styles.rowList}>
                  {DESK_ROWS.map((row) => (
                    <li key={row[0]}>{t(row)}</li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.12}>
              <div className={styles.surfacePanel}>
                <p className={styles.surfaceLabel}>{t(PHONE_LABEL)}</p>
                <ul className={styles.rowList}>
                  {PHONE_ROWS.map((row) => (
                    <li key={row[0]}>{t(row)}</li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4 · evidenced money — light */}
      <section className={`${styles.band} ${styles.bandLight}`} aria-labelledby="hv-suppliers-money-title">
        <div className={styles.shell}>
          <div className={styles.split}>
            <div>
              <Reveal>
                <h2 id="hv-suppliers-money-title" className={styles.titleH}>{t(MONEY_TITLE)}</h2>
                <p className={styles.sectionLead}>{t(MONEY_LEAD)}</p>
              </Reveal>
              <Reveal delay={0.08}>
                <ul className={styles.moneyRows}>
                  {MONEY_ROWS.map((row) => (
                    <li key={row.text[0]} className={styles.moneyRow}>
                      <span className={styles.moneyText}>{t(row.text)}</span>
                      {row.confirmed ? (
                        <span className={styles.chipSage}>{t(CONFIRMED_CHIP)}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
            <figure className={styles.figure}>
              <div className={styles.photoPlate}>
                <Image
                  src="/hero/source/linen-store.jpeg"
                  alt={t(LINEN_ALT)}
                  fill
                  sizes="(max-width: 900px) 100vw, 46vw"
                  style={{ objectFit: "cover", objectPosition: "center" }}
                />
              </div>
              <figcaption className={styles.photoCaption}>{t(LINEN_CAPTION)}</figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 5 · the rules of the desk — dark */}
      <section className={`${styles.band} ${styles.bandDark}`} aria-labelledby="hv-suppliers-rules-title">
        <div className={styles.shell}>
          <Reveal>
            <h2 id="hv-suppliers-rules-title" className={styles.titleH}>{t(RULES_TITLE)}</h2>
          </Reveal>
          <div className={styles.rulesList}>
            {RULES.map((rule, index) => (
              <Reveal key={rule.title[0]} delay={index * 0.06}>
                <div className={styles.ruleRow}>
                  <span className={styles.ruleIndex} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className={styles.ruleHead}>{t(rule.title)}</h3>
                    <p className={styles.body}>{t(rule.body)}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6 · close — light */}
      <section className={`${styles.band} ${styles.bandLight}`} aria-labelledby="hv-suppliers-close-title">
        <div className={styles.shell}>
          <Reveal>
            <div className={styles.closePanel}>
              <h2 id="hv-suppliers-close-title" className={styles.titleH}>{t(CLOSE_TITLE)}</h2>
              <p className={styles.body}>{t(CLOSE_BODY)}</p>
              <div className={styles.actions}>
                <Link href="/suppliers/signup" className={`${styles.btn} ${styles.btnSolidOnLight}`}>
                  {t(PRIMARY_CTA)}
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}

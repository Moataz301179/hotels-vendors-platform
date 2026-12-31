"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-cinematic-hero.module.css";

type Bi = { en: string; ar: string };
type Panel = { kicker: Bi; title: Bi; rows: [Bi, Bi, Bi] };

type Frame = {
  src: string;
  caption: string;
  title: Bi;
  lead: Bi;
  panelTop: Panel;
  panelBottom: Panel;
};

/**
 * Every carousel frame carries its own editorial block — title, lead and the
 * two depth panels all crossfade with the plate (owner direction 2026-12-31:
 * one identity per image, not one static headline over six photographs).
 */
const FRAMES: Frame[] = [
  {
    src: "/hero-entrance.jpg",
    caption: "Hotel entrance. Deliveries checked at the door.",
    title: {
      en: "The Intelligent Hospitality Procurement Network",
      ar: "شبكة المشتريات الفندقية الذكية",
    },
    lead: {
      en: "Hotels state one requirement, suppliers answer on the same line, and deliveries are checked against the record at the door.",
      ar: "يحدد الفندق متطلبه مرة واحدة، ويجيب الموردون على السطر نفسه، ويُفحص التسليم مقابل السجل عند الباب.",
    },
    panelTop: {
      kicker: { en: "01 · One network", ar: "٠١ · شبكة واحدة" },
      title: { en: "One sealed requirement", ar: "متطلب محكم واحد" },
      rows: [
        { en: "Specification fixed once", ar: "تثبيت المواصفة مرة واحدة" },
        { en: "Supplier identity withheld", ar: "حجب هوية المورد" },
        { en: "Approval scope attached", ar: "إرفاق نطاق الاعتماد" },
      ],
    },
    panelBottom: {
      kicker: { en: "02 · After delivery", ar: "٠٢ · بعد التسليم" },
      title: { en: "Evidence closes the record", ar: "الدليل يغلق السجل" },
      rows: [
        { en: "Dock proof checked", ar: "فحص إثبات الرصيف" },
        { en: "Variance held before payment", ar: "احتجاز الفرق قبل الدفع" },
        { en: "ETA UUID sealed to invoice", ar: "ربط UUID بفاتورة ETA" },
      ],
    },
  },
  {
    src: "/hero/source/buffet-line.jpeg",
    caption: "Compare every supplier against the same specification.",
    title: {
      en: "Real-Time Demand. Smarter Supply.",
      ar: "طلب في الوقت الحقيقي. توريد أذكى.",
    },
    lead: {
      en: "Every response is priced against the same specification, so the award is a decision on the record, not a guess across chat threads.",
      ar: "كل عرض يُسعّر مقابل المواصفة نفسها، فيكون الترسية قرارًا على السجل لا تخمينًا وسط المحادثات.",
    },
    panelTop: {
      kicker: { en: "02 · Side by side", ar: "٠٢ · جنبًا إلى جنب" },
      title: { en: "Comparable by construction", ar: "قابلة للمقارنة بطبيعتها" },
      rows: [
        { en: "Same line, same unit", ar: "السطر نفسه والوحدة نفسها" },
        { en: "Same specification, same quantity", ar: "المواصفة نفسها والكمية نفسها" },
        { en: "Price, terms and lead time together", ar: "السعر والشروط ومدة التوريد معًا" },
      ],
    },
    panelBottom: {
      kicker: { en: "03 · The award", ar: "٠٣ · الترسية" },
      title: { en: "A named person signs", ar: "شخص محدد يوقّع" },
      rows: [
        { en: "Approver acts on the record", ar: "المعتمد يتصرف على السجل" },
        { en: "Version stays visible", ar: "النسخة تبقى ظاهرة" },
        { en: "Authority rules attached", ar: "قواعد الصلاحية مرتبطة بالقرار" },
      ],
    },
  },
  {
    src: "/hero/source/kitchen-cold.jpeg",
    caption: "One compliant plan across every supplier.",
    title: {
      en: "SOLVER — The Mathematics of Better Decisions",
      ar: "SOLVER — رياضيات القرارات الأفضل",
    },
    lead: {
      en: "The solver reads a budget cap, a stock minimum and a delivery window, and returns one compliant plan across every supplier.",
      ar: "يقرأ المحلل سقف الميزانية والحد الأدنى للمخزون ونافذة التسليم، ويعيد خطة واحدة ملتزمة عبر كل الموردين.",
    },
    panelTop: {
      kicker: { en: "03 · Solver", ar: "٠٣ · المحلل" },
      title: { en: "Constraints in, plan out", ar: "قيود للداخل وخطة للخارج" },
      rows: [
        { en: "Budget cap respected", ar: "احترام سقف الميزانية" },
        { en: "Stock minimum held", ar: "تلبية الحد الأدنى للمخزون" },
        { en: "Delivery window met", ar: "الوفاء بنافذة التسليم" },
      ],
    },
    panelBottom: {
      kicker: { en: "04 · Recorded run", ar: "٠٤ · تشغيل مسجّل" },
      title: { en: "Live controls, recorded prices", ar: "تحكم حي وأسعار مسجّلة" },
      rows: [
        { en: "Quantities move with the controls", ar: "الكميات تتحرك مع عناصر التحكم" },
        { en: "Unit prices stay recorded", ar: "أسعار الوحدات تبقى مسجّلة" },
        { en: "Awards stay recorded", ar: "الترسيات تبقى مسجّلة" },
      ],
    },
  },
  {
    src: "/hero/source/linen-store.jpeg",
    caption: "From the approved decision to the dock.",
    title: {
      en: "From Optimal Decisions to Governed Execution",
      ar: "من القرار الأمثل إلى تنفيذ محكوم",
    },
    lead: {
      en: "A plan becomes policy only when a named approver acts on the record, and the dock proves what arrived against the order.",
      ar: "لا تصبح الخطة قرارًا إلا عندما يتصرف معتمد محدد على السجل، ويثبت الرصيف ما وصل مقابل الطلب.",
    },
    panelTop: {
      kicker: { en: "04 · Sign-off", ar: "٠٤ · الاعتماد" },
      title: { en: "Named sign-off", ar: "اعتماد باسم محدد" },
      rows: [
        { en: "Approver acts on the record", ar: "المعتمد يتصرف على السجل" },
        { en: "Authority rules applied", ar: "تطبيق قواعد الصلاحية" },
        { en: "Version stays visible", ar: "النسخة تبقى ظاهرة" },
      ],
    },
    panelBottom: {
      kicker: { en: "05 · Execution", ar: "٠٥ · التنفيذ" },
      title: { en: "The dock closes it", ar: "الرصيف يغلق السجل" },
      rows: [
        { en: "Received vs accepted counts", ar: "الوارد مقابل المقبول" },
        { en: "Receipt photo attached", ar: "صورة إثبات الاستلام مرفقة" },
        { en: "Variance held before payment", ar: "احتجاز الفرق قبل الدفع" },
      ],
    },
  },
  {
    src: "/hero/source/amenity-tray.jpeg",
    caption: "Pay only for what arrived. Evidence-backed invoices move to funding.",
    title: {
      en: "Prevent Waste. Protect Margins. Unlock Savings.",
      ar: "امنع الهدر. احمِ الهوامش. أطلق الوفورات.",
    },
    lead: {
      en: "What never arrived is never paid, and evidence-backed invoices can move to an independent finance partner while hotels keep their terms.",
      ar: "ما لم يصل لا يُدفع، والفواتير المدعومة بالدليل تنتقل إلى شريك تمويل مستقل مع بقاء شروط الفندق.",
    },
    panelTop: {
      kicker: { en: "05 · Margins", ar: "٠٥ · الهوامش" },
      title: { en: "Pay only for what arrived", ar: "ادفع فقط مقابل ما وصل" },
      rows: [
        { en: "No payment for shortages", ar: "لا دفع مقابل النواقص" },
        { en: "Accepted units only", ar: "الوحدات المقبولة فقط" },
        { en: "Terms stay with the hotel", ar: "الشروط تبقى للفندق" },
      ],
    },
    panelBottom: {
      kicker: { en: "06 · Funding", ar: "٠٦ · التمويل" },
      title: { en: "Independent finance partners", ar: "شركاء تمويل مستقلون" },
      rows: [
        { en: "Referral opens on complete evidence", ar: "الإحالة تفتح باكتمال الدليل" },
        { en: "Credit decisions stay with the funder", ar: "قرار الائتمان للممول" },
        { en: "HotelsVendors is not a lender", ar: "HotelsVendors ليست جهة إقراض" },
      ],
    },
  },
];

const PANEL_MOTION = {
  initial: { opacity: 0, y: 18, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -14, scale: 0.98 },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

export function HomeCinematicHero() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, a: string) => (ar ? a : en);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start start", "end start"] });
  const mediaY = useTransform(scrollYProgress, [0, 1], [0, 130]);
  const mediaScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.14]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const panelY = useTransform(scrollYProgress, [0, 1], [0, -96]);
  const frame = FRAMES[active];

  // Entrance reveal
  useEffect(() => {
    if (reduce) { setRevealed(true); return; }
    const id = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(id);
  }, [reduce]);

  // Crossfade rotation with depth
  useEffect(() => {
    if (reduce || paused || FRAMES.length < 2) return;
    const id = setInterval(() => setActive((i) => (i + 1) % FRAMES.length), 6000);
    return () => clearInterval(id);
  }, [paused, reduce]);

  const goTo = useCallback((i: number) => setActive(i), []);

  return (
    <section
      ref={rootRef}
      className={`${styles.hero} ${revealed ? styles.isRevealed : ""}`}
      aria-labelledby="cinema-title"
      data-cinema-hero
    >
      {/* Depth layers: parallax photography, edge vignette, floating panels */}
      <motion.div
        className={styles.media}
        aria-hidden="true"
        style={reduce ? undefined : { y: mediaY, scale: mediaScale }}
      >
        {FRAMES.map((item, i) => (
          <motion.div
            key={item.src}
            className={styles.frame}
            data-on={i === active ? "1" : "0"}
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: i === active ? 1 : 0, scale: i === active ? 1.03 : 0.96 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className={styles.kenBurns}
              animate={reduce || i !== active ? undefined : { scale: [1, 1.05], y: [0, -14] }}
              transition={{ duration: 6.5, ease: "linear" }}
            >
              <Image
                src={item.src}
                alt=""
                fill
                priority={i === 0}
                loading={i === 0 ? undefined : "lazy"}
                sizes="100vw"
                className={styles.image}
                style={{ objectPosition: i === active ? "50% 50%" : "50% 40%" }}
              />
            </motion.div>
          </motion.div>
        ))}
        <div className={styles.scrim} />
      </motion.div>

      {!reduce ? (
        <motion.div
          className={styles.depthPanels}
          aria-hidden="true"
          style={{ y: panelY }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.aside
              key={`${active}-top`}
              className={`${styles.depthPanel} ${styles.depthPanelTop}`}
              {...PANEL_MOTION}
            >
              <p className={styles.panelKicker}>{T(frame.panelTop.kicker.en, frame.panelTop.kicker.ar)}</p>
              <h2 className={styles.panelTitle}>{T(frame.panelTop.title.en, frame.panelTop.title.ar)}</h2>
              {frame.panelTop.rows.map((line) => (
                <div className={styles.panelRow} key={line.en}>
                  <span className={styles.panelDot} />
                  <span>{T(line.en, line.ar)}</span>
                </div>
              ))}
            </motion.aside>
          </AnimatePresence>
          <AnimatePresence mode="wait" initial={false}>
            <motion.aside
              key={`${active}-bottom`}
              className={`${styles.depthPanel} ${styles.depthPanelBottom}`}
              {...PANEL_MOTION}
            >
              <p className={styles.panelKicker}>{T(frame.panelBottom.kicker.en, frame.panelBottom.kicker.ar)}</p>
              <h2 className={styles.panelTitle}>{T(frame.panelBottom.title.en, frame.panelBottom.title.ar)}</h2>
              {frame.panelBottom.rows.map((line) => (
                <div className={styles.panelRow} key={line.en}>
                  <span className={styles.panelDot} />
                  <span>{T(line.en, line.ar)}</span>
                </div>
              ))}
            </motion.aside>
          </AnimatePresence>
        </motion.div>
      ) : null}

      {/* Foreground content with staggered reveal */}
      <motion.div className={styles.content} style={reduce ? undefined : { y: contentY }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -30, scale: 0.9 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.h1
              id="cinema-title"
              className={styles.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              {T(frame.title.en, frame.title.ar)}
            </motion.h1>

            <motion.p
              className={styles.lead}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              {T(frame.lead.en, frame.lead.ar)}
            </motion.p>

            <motion.div
              className={styles.actions}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link className={styles.ctaPrimary} href="/register?type=hotel">
                {T("Create Hotel Account", "إنشاء حساب فندق")}
              </Link>
              <Link className={styles.ctaGhost} href="/register?type=supplier">
                {T("Join as a Supplier", "انضم كمورد")}
              </Link>
              <Link className={styles.ctaGhost} href="/catalog">
                {T("Browse catalog", "تصفّح الكتالوج")}
              </Link>
            </motion.div>
          </motion.div>
        </AnimatePresence>

        <div className={styles.frameNav} aria-label={T("Hero images", "صور البطل")}>
          {FRAMES.map((item, i) => (
            <button
              key={item.src}
              type="button"
              className={styles.dot}
              data-on={i === active ? "1" : "0"}
              aria-label={`${i + 1}: ${item.caption}`}
              aria-current={i === active ? "true" : undefined}
              onClick={() => goTo(i)}
            />
          ))}
          {!reduce && FRAMES.length > 1 ? (
            <button
              type="button"
              className={styles.pause}
              aria-pressed={paused}
              onClick={() => setPaused((v) => !v)}
            >
              {paused ? T("Play", "تشغيل") : T("Pause", "إيقاف")}
            </button>
          ) : null}
        </div>
      </motion.div>
    </section>
  );
}

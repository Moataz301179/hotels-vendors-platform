"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { EditorialReveal } from "./motion-primitives";
import { ApplePhone } from "./hovin-tour";
import styles from "./home-hovin.module.css";

type Bi = readonly [en: string, ar: string];

type Screen = {
  id: string;
  title: Bi;
  body: Bi;
  chipKey: Bi;
  chipValue: Bi;
  shot: string;
  alt: Bi;
};

/* The built HOVIN app, shown as its real iPhone captures — no drawn mockups. */
const SCREENS: ReadonlyArray<Screen> = [
  {
    id: "receive",
    title: ["Receive at the dock", "الاستلام عند الرصيف"],
    body: [
      "Jasmine rice 5kg: still to receive, received and accepted counts, batch and expiry notes, a rejection reason and a receipt photo — all on the same record.",
      "أرز الياسمين 5 كجم: المتبقي للاستلام، وعدّات المستلم والمقبول، وملاحظات التشغيلة والانتهاء، وسبب الرفض، وصورة إثبات الاستلام — كلها على السجل نفسه.",
    ],
    chipKey: ["Receiving", "الاستلام"],
    chipValue: ["Jasmine rice 5kg · 4 accepted", "أرز الياسمين 5 كجم · قُبل 4"],
    shot: "/brand/hovin/screens/receive.jpg",
    alt: [
      "HOVIN receiving screen on iPhone showing received and accepted counts for Jasmine rice 5kg",
      "شاشة الاستلام في HOVIN على آيفون تعرض الكميات المستلمة والمقبولة لأرز الياسمين",
    ],
  },
  {
    id: "orders",
    title: ["Follow every order", "تابع كل طلب"],
    body: [
      "PO-1042 sits in transit and PO-1008 is delivered. A supplier's name appears only because an invoice exists against the record.",
      "PO-1042 في الطريق وPO-1008 تم تسليمه. لا يظهر اسم المورد إلا لأن فاتورة صدرت على السجل.",
    ],
    chipKey: ["Orders", "الطلبات"],
    chipValue: ["PO-1042 · In transit", "PO-1042 · في الطريق"],
    shot: "/brand/hovin/screens/orders.jpg",
    alt: [
      "HOVIN orders screen on iPhone showing PO-1042 in transit and PO-1008 delivered",
      "شاشة الطلبات في HOVIN على آيفون تعرض PO-1042 في الطريق وPO-1008 مسلّمًا",
    ],
  },
  {
    id: "catalog",
    title: ["Request from the catalogue", "اطلب من الكتالوج"],
    body: [
      "Search dry store, housekeeping and guest amenities on the phone and set the quantity. No supplier is named on the item.",
      "ابحث في المخزن الجاف والتدبير الفندقي ومستلزمات الضيوف على الهاتف وحدّد الكمية. لا يُذكر أي مورد على الصنف.",
    ],
    chipKey: ["Catalogue", "الكتالوج"],
    chipValue: ["Jasmine rice 5kg · Qty 4", "أرز الياسمين 5 كجم · الكمية 4"],
    shot: "/brand/hovin/screens/catalog.jpg",
    alt: [
      "HOVIN catalogue screen on iPhone listing items with no supplier named",
      "شاشة الكتالوج في HOVIN على آيفون تعرض الأصناف دون ذكر أي مورد",
    ],
  },
  {
    id: "supplier",
    title: ["Answer as the supplier", "أجب بصفتك المورد"],
    body: [
      "Delta Produce sees only requests granted to it: inbound deliveries, recorded responses and the open action to answer — Jasmine rice 5kg, quantity 40.",
      "ترى Delta Produce الطلبات الممنوحة لها فقط: التسليمات الواردة، والردود المسجّلة، والإجراء المفتوح للإجابة — أرز الياسمين 5 كجم، الكمية 40.",
    ],
    chipKey: ["Supplier", "المورد"],
    chipValue: ["Delta Produce · Qty 40", "Delta Produce · الكمية 40"],
    shot: "/brand/hovin/screens/supplier-home.jpg",
    alt: [
      "HOVIN supplier home screen on iPhone for Delta Produce showing a granted request",
      "الشاشة الرئيسية للمورد في HOVIN على آيفون لـ Delta Produce تعرض طلبًا ممنوحًا",
    ],
  },
];

const STEP_MS = 5200;

export function HomeHovinSection() {
  const { isArabic } = useLanguage();
  const t = (en: string, ar: string) => (isArabic ? ar : en);
  const bi = (value: Bi) => (isArabic ? value[1] : value[0]);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const plateY = useTransform(scrollYProgress, [0, 1], [-36, 36]);
  const screen = SCREENS[active];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ob = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.3 });
    ob.observe(el);
    return () => ob.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || !playing || held || !inView) return;
    const id = window.setTimeout(() => setActive((i) => (i + 1) % SCREENS.length), STEP_MS);
    return () => window.clearTimeout(id);
  }, [active, playing, held, inView, reduce]);

  const go = (step: number) => {
    setActive((i) => (i + step + SCREENS.length) % SCREENS.length);
  };

  return (
    <>
      {/* Band heading — taupe ground, ink type */}
      <div className={styles.band}>
        <EditorialReveal className={styles.bandShell}>
          <h2 id="home-hovin-title">
            {t("The purchase record, in your team's pocket.", "سجل الشراء، في جيب فريقك.")}
          </h2>
          <p className={styles.definition}>
            {t(
              "HOVIN is the hotel procurement app by HotelsVendors. Scan a delivery, check it against the order, record what arrived and start a request — from the phone.",
              "HOVIN هو تطبيق المشتريات الفندقي من HotelsVendors. امسح تسليمًا، وطابقه مع الطلب، وسجّل ما وصل وابدأ طلبًا — من الهاتف.",
            )}
          </p>
        </EditorialReveal>
      </div>

      <section className={styles.wrap} ref={ref} aria-labelledby="home-hovin-title">
        {/* Plate first: the dock frame opens the section */}
        <EditorialReveal className={styles.featureWrap}>
          <div className={styles.featureFrame}>
            <motion.div
              className={styles.plateMotion}
              style={reduce ? undefined : { y: plateY }}
              initial={reduce ? undefined : { opacity: 0, scale: 1.05 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <Image
                src="/hovin-delivery-verification.png"
                alt={t(
                  "Hotel dock team checking a delivery against the purchase order on a tablet",
                  "فريق رصيف الفندق يطابق تسليماً مع أمر الشراء عبر الجهاز اللوحي",
                )}
                fill
                sizes="(max-width: 900px) 100vw, 1240px"
                className={styles.plateImage}
              />
            </motion.div>
            <div className={styles.featureCaption}>
              <p className={styles.featureKicker}>{t("At the dock", "عند الرصيف")}</p>
              <h3>
                {t(
                  "A delivery is checked against the order before anyone signs.",
                  "يُفحص التسليم مقابل الطلب قبل أن يوقّع أحد.",
                )}
              </h3>
              <p>
                {t(
                  "Counts, variances and photo evidence stay on the same purchase record — the phone writes to it, the desk reads it.",
                  "تبقى الكميات والفروق وصور الإثبات على سجل الشراء نفسه — الهاتف يكتب عليه والمكتب يقرؤه.",
                )}
              </p>
            </div>
          </div>
        </EditorialReveal>

        <div className={styles.shell}>
          <div className={styles.copy}>
            <motion.div
              className={styles.logo}
              initial={reduce ? undefined : { opacity: 0, y: 18, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <Image
                className={styles.logoImage}
                src="/brand/hovin/hovin-logo.png"
                alt="HOVIN"
                width={900}
                height={276}
                priority
              />
            </motion.div>

            <p className={styles.note}>
              {t(
                "Real HOVIN screens from the phone app. Pick one and the iPhone beside you shows it.",
                "شاشات HOVIN الحقيقية من التطبيق. اختر واحدة ليُظهرها الآيفون بجوارك.",
              )}
            </p>

            <ul className={styles.list}>
              {SCREENS.map((item, i) => (
                <motion.li
                  key={item.id}
                  initial={reduce ? undefined : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.55, delay: 0.07 * i, ease: [0.16, 1, 0.3, 1] }}
                >
                  <button
                    type="button"
                    className={i === active ? styles.on : undefined}
                    aria-pressed={i === active}
                    onClick={() => {
                      setActive(i);
                      setPlaying(false);
                    }}
                  >
                    <strong>{bi(item.title)}</strong>
                    <span>{bi(item.body)}</span>
                  </button>
                </motion.li>
              ))}
            </ul>

            <Link className={styles.link} href="/hovin">
              {t("Explore HOVIN", "استكشف HOVIN")}
            </Link>
          </div>

          <div className={styles.stageCol}>
            <EditorialReveal className={styles.stage} delay={0.08}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={screen.id}
                  className={styles.phoneSlot}
                  initial={reduce ? undefined : { opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? undefined : { opacity: 0, y: -18, scale: 0.98 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                >
                  <ApplePhone
                    src={screen.shot}
                    alt={bi(screen.alt)}
                    sizes="(max-width: 900px) 220px, 300px"
                  />
                </motion.div>
              </AnimatePresence>
            </EditorialReveal>

            <div
              className={styles.stageMeta}
              onPointerEnter={() => setHeld(true)}
              onPointerLeave={() => setHeld(false)}
              onFocus={() => setHeld(true)}
              onBlur={() => setHeld(false)}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={screen.id}
                  className={styles.stageChip}
                  initial={reduce ? undefined : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.3 }}
                  aria-live="polite"
                >
                  <span className={styles.stageChipKey}>{bi(screen.chipKey)}</span>
                  <span className={styles.stageChipValue}>{bi(screen.chipValue)}</span>
                </motion.div>
              </AnimatePresence>
              <div className={styles.stageNav}>
                <button
                  type="button"
                  className={styles.stageNavBtn}
                  onClick={() => {
                    setPlaying(false);
                    go(-1);
                  }}
                  aria-label={t("Previous screen", "الشاشة السابقة")}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <span className={styles.stageCount}>
                  {String(active + 1).padStart(2, "0")} / {String(SCREENS.length).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  className={styles.stageNavBtn}
                  onClick={() => {
                    setPlaying(false);
                    go(1);
                  }}
                  aria-label={t("Next screen", "الشاشة التالية")}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function HomeHelpLine() {
  const { isArabic } = useLanguage();
  return (
    <EditorialReveal className={styles.help} as="p">
      {isArabic ? (
        <>لديك أسئلة حول حسابك أو طلب؟ <Link href="/contact">تواصل معنا</Link>.</>
      ) : (
        <>Questions about your account or an order? <Link href="/contact">Contact us</Link>.</>
      )}
    </EditorialReveal>
  );
}

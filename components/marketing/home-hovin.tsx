"use client";

import Image from "next/image";
import { CinemaPlate } from "./cinema-plate";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import { HovinReceivingDemo, HovinCatalogueDemo, HovinSettingsDemo } from "./home-hovin-screens";
import { HovinCameraDemo } from "./home-hovin-camera";
import { EditorialReveal } from "./motion-primitives";
import styles from "./home-hovin.module.css";

const ITEMS: { en: [string, string]; ar: [string, string] }[] = [
  {
    en: ["Dock receiving", "Match incoming delivery lines against the purchase order and attach photo evidence for exceptions."],
    ar: ["راجع التسليمات عند الرصيف", "طابق كل بند تسليم مع طلبه من الهاتف وأرفق صور الإثبات."],
  },
  {
    en: ["Incoming deliveries", "See which deliveries are due, which have variances, and what the receiving team handles next."],
    ar: ["تابع التسليمات الواردة", "اعرف التسليمات المستحقة، وما بها من استثناءات، وما يتولاه فريق الاستلام بعدها."],
  },
  {
    en: ["Add your supplier", "Add your supplier, then search their catalogue and start a request from the app."],
    ar: ["أضف موردك", "أضف موردك، ثم ابحث في كتالوجه وابدأ الطلب من التطبيق."],
  },
];

const DEVICE_CAPTIONS: { en: string[]; ar: string[] } = {
  en: [
    "Problem solved: barcode + photo proof at the dock replaces blind paper sign-offs.",
    "Problem solved: every delivery line is matched to its order before signing.",
    "Problem solved: search verified references instead of chasing chat threads.",
    "Problem solved: account and theme settings saved to your profile, not the device.",
  ],
  ar: [
    "المشكلة المحلولة: إثبات بالباركود والصورة عند الرصيف بدل التوقيع الورقي الأعمى.",
    "المشكلة المحلولة: كل بند تسليم يُطابق طلبه قبل التوقيع.",
    "المشكلة المحلولة: ابحث في مراجع موثّقة بدل مطاردة سلاسل المحادثات.",
    "المشكلة المحلولة: تُحفظ إعدادات الحساب والمظهر في ملفك، لا على الجهاز.",
  ],
};

const PHASES = [
  { en: "Scan the delivery", ar: "امسح التسليم" },
  { en: "Lines match the order", ar: "البنود تطابق الطلب" },
  { en: "Exception flagged", ar: "تم رصد الاستثناء" },
  { en: "Open the receipt", ar: "افتح الاستلام" },
  { en: "Receipt recorded", ar: "تم تسجيل الاستلام" },
] as const;
const PHASE_TO_STEP = [3, 4, 5, 6, 7] as const;
const PHASE_DURATIONS = [1500, 1300, 1300, 1500, 2200] as const;

export function HomeHovinSection() {
  const { isArabic } = useLanguage();
  const t = (en: string, ar: string) => (isArabic ? ar : en);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [dark, setDark] = useState(false);
  // Operable receiving run (transport controls under the phone):
  // phase drives the receiving run step; autoplay only while the
  // receiving screen is active, in view, and not held by hover/focus.
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(false);
  const forced = useRef(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (new URLSearchParams(window.location.search).get("hovin") === "dark") { forced.current = true; setDark(true); }
  }, []);
  const setTheme = (v: boolean) => { if (!forced.current) setDark(v); };
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ob = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    ob.observe(el);
    return () => ob.disconnect();
  }, []);

  // Reduced motion: land on the completed run, never autoplay.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (reduce) { setPhase(4); setPlaying(false); }
  }, [reduce]);

  useEffect(() => {
    if (!playing || reduce || active !== 1 || !inView || held) return;
    const id = window.setTimeout(
      () => setPhase((p) => (p >= PHASES.length - 1 ? 0 : p + 1)),
      PHASE_DURATIONS[phase],
    );
    return () => window.clearTimeout(id);
  }, [playing, reduce, active, inView, held, phase]);

  const togglePlay = () => {
    if (!playing && phase >= PHASES.length - 1) setPhase(0);
    setPlaying((v) => !v);
  };
  const stepForward = () => {
    setPlaying(false);
    setPhase((p) => Math.min(PHASES.length - 1, p + 1));
  };
  const resetRun = () => {
    setPlaying(false);
    setPhase(0);
  };


  const screens = [<HovinCameraDemo key="c" play={active === 0} dark={dark} />, <HovinReceivingDemo key="r" play={false} dark={dark} stepOverride={PHASE_TO_STEP[phase]} />, <HovinCatalogueDemo key="p" play={active === 2} dark={dark} />, <HovinSettingsDemo key="s" play={active === 3} dark={dark} onTheme={setTheme} />];

  return (
    <>
    <div className={styles.band}><EditorialReveal className={styles.bandShell}><h2 id="home-hovin-title">{isArabic ? "الاستلام والطلب، من هاتفك" : "Your team receives against the order from the phone."}</h2>{!isArabic ? <p className={styles.definition}>The phone app where your team orders, receives and approves.</p> : null}</EditorialReveal></div>
    <section className={styles.wrap} ref={ref} aria-labelledby="home-hovin-title">
      <div className={styles.sticky}>
        <div className={styles.shell}>
          <div className={styles.copy}>
            <Image className={styles.logo} src="/brand/hovin/wordmark-purple.png" alt="HOVIN" width={900} height={276} priority />
            <p className={styles.note}>See how dock teams and buyers interact with purchase records on mobile.</p>
            <ul className={styles.list}>
              {ITEMS.map((it, i) => (
                <li key={i}>
                  <button type="button" className={i === active ? styles.on : undefined} onClick={() => setActive(i)}>
                    <strong>{(isArabic ? it.ar : it.en)[0]}</strong>
                    <span>{(isArabic ? it.ar : it.en)[1]}</span>
                  </button>
                </li>
              ))}
            </ul>
            <CinemaPlate
              src="/hovin-delivery-verification.png"
              alt={t(
                "Hotel dock team checking a delivery against the purchase order on a tablet",
                "فريق رصيف الفندق يطابق تسليماً مع أمر الشراء عبر الجهاز اللوحي",
              )}
              sizes="(max-width: 900px) 100vw, 480px"
              className={styles.plate}
              style={{ height: 230 }}
            />
            <a className={styles.link} href="/hovin">{isArabic ? "اعرف المزيد" : "Learn more about HOVIN"}</a>
          </div>
          <div className={styles.deviceRow} aria-hidden="true">
            {screens.map((s, i) => (
              <figure key={i} className={styles.deviceCell}>
                {s}
                <figcaption className={styles.deviceCaption}>{(isArabic ? DEVICE_CAPTIONS.ar : DEVICE_CAPTIONS.en)[i]}</figcaption>
              </figure>
            ))}
          </div>
            <div className={styles.stageCol}>
              <EditorialReveal className={styles.stage} delay={0.08}>
                <div className={styles.scale}>
                  {screens.map((s, i) => (
                    <div key={i} className={styles.slot} data-pos={i === active ? "now" : i < active ? "prev" : "next"}>
                      {s}
                    </div>
                  ))}
                </div>
              </EditorialReveal>
              <div
                className={styles.transportWrap}
                onPointerEnter={() => setHeld(true)}
                onPointerLeave={() => setHeld(false)}
                onFocus={() => setHeld(true)}
                onBlur={() => setHeld(false)}
              >
                {active === 1 ? (
                  <>
                    <div className={styles.transport} role="group" aria-label={t("Receiving controls", "عناصر تشغيل الاستلام")}>
                      <button type="button" className={styles.transportBtn} data-primary="1" onClick={togglePlay} aria-pressed={playing}>
                        {playing ? t("Pause", "إيقاف مؤقت") : t("Play", "تشغيل")}
                      </button>
                      <button type="button" className={styles.transportBtn} onClick={stepForward} disabled={phase >= PHASES.length - 1}>
                        {t("Step forward", "خطوة للأمام")}
                      </button>
                      <button type="button" className={styles.transportBtn} onClick={resetRun}>
                        {t("Reset", "إعادة تعيين")}
                      </button>
                    </div>
                    <p className={styles.phaseLabel} aria-live="polite">{t(PHASES[phase].en, PHASES[phase].ar)}</p>
                  </>
                ) : null}
                <button
                  type="button"
                  className={styles.themeChip}
                  onClick={() => setTheme(!dark)}
                  aria-pressed={dark}
                >
                  {dark ? t("Phone theme: Dark", "مظهر الهاتف: داكن") : t("Phone theme: Light", "مظهر الهاتف: فاتح")}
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

"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { HovinReceivingDemo, HovinCatalogueDemo, HovinSettingsDemo } from "./home-hovin-screens";
import { HovinCameraDemo } from "./home-hovin-camera";
import styles from "./home-hovin.module.css";

const ITEMS: { en: [string, string]; ar: [string, string] }[] = [
  {
    en: ["Dock receiving", "Match each delivery line to its PO and attach photo evidence for exceptions."],
    ar: ["استلام الرصيف", "طابق كل بند تسليم مع أمر شرائه وأرفق صورة إثبات عند وجود استثناء."],
  },
  {
    en: ["Incoming deliveries", "See what is due, what has a variance and who handles it next."],
    ar: ["التسليمات الواردة", "اعرف المستحق وما به فرق ومن يتولاه بعد ذلك."],
  },
  {
    en: ["Add your supplier", "Add a supplier, search the catalogue and start a request from the app."],
    ar: ["أضف موردك", "أضف موردًا، وابحث في الكتالوج، وابدأ طلبًا من التطبيق."],
  },
];

const RAIL = [
  { number: "01", en: "Barcode", ar: "الباركود", statusEn: "Scan carton or PO line.", statusAr: "امسح الكرتون أو بند أمر الشراء." },
  { number: "02", en: "Camera", ar: "الكاميرا", statusEn: "Capture condition evidence.", statusAr: "التقط إثبات الحالة." },
  { number: "03", en: "Exception", ar: "الاستثناء", statusEn: "Flag short or damaged lines.", statusAr: "حدد البنود الناقصة أو التالفة." },
  { number: "04", en: "Ready", ar: "جاهز", statusEn: "Buyer sees a dock-ready record.", statusAr: "يرى المشتري سجلًا جاهزًا للرصيف." },
];

export function HomeHovinSection() {
  const { isArabic } = useLanguage();
  const [active, setActive] = useState(0);
  const [dark, setDark] = useState(false);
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
    const onScroll = () => {
      if (window.innerWidth < 900) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      if (total <= 0) return;
      const p = Math.min(0.999, Math.max(0, -r.top / total));
      setActive(Math.floor(p * ITEMS.length));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const screens = [<HovinCameraDemo key="c" play={active === 0} dark={dark} />, <HovinReceivingDemo key="r" play={active === 1} dark={dark} />, <HovinCatalogueDemo key="p" play={active === 2} dark={dark} />, <HovinSettingsDemo key="s" play={active === 3} dark={dark} onTheme={setTheme} />];

  return (
    <>
    <div className={styles.band}><div className={styles.bandShell}><h2 id="home-hovin-title">{isArabic ? "الاستلام والطلب من الهاتف مع HOVIN." : "Receiving and ordering on mobile with HOVIN."}</h2></div></div>
    <section className={styles.wrap} ref={ref} aria-labelledby="home-hovin-title">
      <div className={styles.sticky}>
        <div className={styles.shell}>
          <div className={styles.copy}>
            <Image className={styles.logo} src="/brand/hovin/wordmark-purple.png" alt="HOVIN" width={900} height={276} priority />
            <ol className={styles.rail} aria-label={isArabic ? "مسار إثبات الرصيف" : "Dock evidence path"}>
              {RAIL.map((step, index) => (
                <li key={step.number} className={styles.railStep} data-ready={index === RAIL.length - 1 ? "1" : undefined}>
                  <span className={styles.railNum}>{step.number}</span>
                  <strong className={styles.railLabel}>{isArabic ? step.ar : step.en}</strong>
                  <span className={styles.railStatus}>{isArabic ? step.statusAr : step.statusEn}</span>
                </li>
              ))}
            </ol>
            <p className={styles.note}>{isArabic ? "يسجّل فريق الرصيف ويلتقط ويثبت الاستثناءات من الهاتف؛ ويعتمد المشترون من سجل الشراء نفسه." : "Dock teams scan, record and flag exceptions on the phone; buyers approve from the same purchase record."}</p>
            <ul className={styles.list}>
              {ITEMS.map((it, i) => (
                <li key={i}>
                  <button type="button" aria-pressed={i === active} className={i === active ? styles.on : undefined} onClick={() => setActive(i)}>
                    <strong>{(isArabic ? it.ar : it.en)[0]}</strong>
                    <span>{(isArabic ? it.ar : it.en)[1]}</span>
                  </button>
                </li>
              ))}
            </ul>
            <a className={styles.link} href="/hovin">{isArabic ? "اعرف المزيد عن HOVIN" : "Learn more about HOVIN"}</a>
          </div>
          <div className={styles.stage} aria-hidden="true">
            <div className={styles.scale}>
              {screens.map((s, i) => (
                <div key={i} className={styles.slot} data-pos={i === active ? "now" : i < active ? "prev" : "next"}>
                  {s}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}


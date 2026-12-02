"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { HovinReceivingDemo, HovinCatalogueDemo, HovinSettingsDemo } from "./home-hovin-screens";
import { HovinCameraDemo } from "./home-hovin-camera";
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
    <div className={styles.band}><div className={styles.bandShell}><h2 id="home-hovin-title">{isArabic ? "الاستلام والطلب، من هاتفك" : "Receiving and ordering on mobile with HOVIN"}</h2></div></div>
    <section className={styles.wrap} ref={ref} aria-labelledby="home-hovin-title">
      <div className={styles.sticky}>
        <div className={styles.shell}>
          <div className={styles.copy}>
            <Image className={styles.logo} src="/brand/hovin/wordmark-purple.png" alt="HOVIN" width={900} height={276} priority />
            <ol className={styles.rail} aria-label={isArabic ? "مسار إثبات الرصيف" : "Dock evidence path"}>
              {(isArabic
                ? ["الباركود", "الكاميرا", "الاستثناء", "جاهز"]
                : ["Barcode", "Camera", "Exception", "Ready"]
              ).map((step) => <li key={step}>{step}</li>)}
            </ol>
            <p className={styles.note}>{isArabic ? "يسجل فريق الرصيف ويوثق ويحدد الاستثناءات من الهاتف، ويعتمد المشترون من سجل الشراء نفسه." : "Dock teams scan, record and flag exceptions on the phone; buyers approve from the same purchase record."}</p>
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
            <a className={styles.link} href="/hovin">{isArabic ? "اعرف المزيد" : "Learn more about HOVIN"}</a>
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


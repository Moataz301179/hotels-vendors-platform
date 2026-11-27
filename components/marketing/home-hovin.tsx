"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { HovinReceivingDemo, HovinCatalogueDemo } from "./home-hovin-screens";
import { HovinCameraDemo } from "./home-hovin-camera";
import styles from "./home-hovin.module.css";

const ITEMS: { en: [string, string]; ar: [string, string] }[] = [
  {
    en: ["Check deliveries at the dock", "Match each delivery line to its order from a phone and attach photo evidence."],
    ar: ["راجع التسليمات عند الرصيف", "طابق كل بند تسليم مع طلبه من الهاتف وأرفق صور الإثبات."],
  },
  {
    en: ["See what is ready to receive", "One view of inbound deliveries, exceptions and the next handoff."],
    ar: ["شاهد ما هو جاهز للاستلام", "عرض واحد للتسليمات الواردة والاستثناءات والتسليم التالي."],
  },
  {
    en: ["Browse product references", "Search the hospitality catalogue and start a request from the same app."],
    ar: ["تصفح مراجع المنتجات", "ابحث في كتالوج الضيافة وابدأ طلبك من التطبيق نفسه."],
  },
];

export function HomeHovinSection() {
  const { isArabic } = useLanguage();
  const [active, setActive] = useState(0);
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

  const screens = [<HovinCameraDemo key="c" play={active === 0} />, <HovinReceivingDemo key="r" play={active === 1} />, <HovinCatalogueDemo key="p" play={active === 2} />];

  return (
    <section className={styles.wrap} ref={ref} aria-labelledby="home-hovin-title">
      <div className={styles.sticky}>
        <div className={styles.shell}>
          <div className={styles.copy}>
            <Image className={styles.logo} src="/brand/hovin/wordmark-purple.png" alt="HOVIN" width={900} height={276} priority />
            <h2 id="home-hovin-title">{isArabic ? "تطبيق HOVIN للجوال" : "The HOVIN mobile app"}</h2>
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
            <p className={styles.note}>
              {isArabic ? "للتوضيح فقط. التطبيق غير متاح بعد كخدمة مباشرة." : "Illustrative screens. Not yet live."}
            </p>
            <a className={styles.link} href="/hovin">{isArabic ? "اعرف المزيد" : "Learn more"}</a>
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
  );
}

"use client";

import Image from "next/image";
import { CinemaPlate } from "./cinema-plate";
import Link from "next/link";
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


  const screens = [<HovinCameraDemo key="c" play={active === 0} dark={dark} />, <HovinReceivingDemo key="r" play={active === 1} dark={dark} />, <HovinCatalogueDemo key="p" play={active === 2} dark={dark} />, <HovinSettingsDemo key="s" play={active === 3} dark={dark} onTheme={setTheme} />];

  return (
    <>
    <div className={styles.band}><div className={styles.bandShell}><h2 id="home-hovin-title">{isArabic ? "الاستلام والطلب، من هاتفك" : "Your team receives against the order from the phone."}</h2>{!isArabic ? <p className={styles.definition}>The phone app where your team orders, receives and approves.</p> : null}</div></div>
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
            <CinemaPlate src="/poolside.jpg" sizes="(max-width: 900px) 100vw, 480px" className={styles.plate} style={{ height: 230 }} />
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


export function HomeHelpLine() {
  const { isArabic } = useLanguage();
  if (isArabic) return null;
  return (
    <p className={styles.help}>
      Questions about your account or an order? <Link href="/contact">Contact us</Link>.
    </p>
  );
}

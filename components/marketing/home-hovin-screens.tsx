"use client";
import Image from "next/image";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { PhoneShell } from "./hovin-hero-phones";
import s from "./home-hovin-screens.module.css";

function useLoop(play: boolean, durs: number[], still: number) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!play) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStep(0);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(still);
      return;
    }
    let k = 0;
    let id: number;
    const run = () => {
      setStep(k);
      id = window.setTimeout(() => {
        k = (k + 1) % durs.length;
        run();
      }, durs[k]);
    };
    run();
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play]);
  return step;
}

function Header({ title }: { title: string }) {
  return (
    <div className={s.top}>
      <b>{title}</b>
    </div>
  );
}

function Nav({ labels, on }: { labels: string[]; on: number }) {
  return (
    <div className={s.nav}>
      {labels.map((l, k) => (
        <span key={l} data-on={k === on ? "1" : "0"}>{l}</span>
      ))}
    </div>
  );
}

const ROWS = [
  [["Food & beverage delivery", "توريد أغذية ومشروبات"], "ok"],
  [["Linen delivery", "توريد مفروشات"], "ok"],
  [["Guest-room amenities", "مستلزمات الغرف"], "ok"],
  [["Cleaning supplies", "مستلزمات تنظيف"], "ex"],
] as const;

export function HovinReceivingDemo({ play, dark = false, set }: { play: boolean; dark?: boolean; set?: string }) {
  const { isArabic } = useLanguage();
  const i = isArabic ? 1 : 0;
  const t = (en: string, ar: string) => (isArabic ? ar : en);
  // 0 empty, 1-4 rows in, 5 counts, 6 open row, 7 recorded view
  // never show the counters over an empty list: frame 0 already has the first row in
  const step = Math.max(1, useLoop(play, [1200, 700, 700, 700, 700, 1800, 1800, 2000], 5));
  const ready = 3;
  const exc = 1;
  return (
    <PhoneShell dark={dark} set={set} label={t("HOVIN hotel receiving, illustrative animation", "استلام الفندق في HOVIN، رسم متحرك توضيحي")}>
      <div className={s.body}>
        <Header title={t("Hotel receiving", "استلام الفندق")} />
        <div className={s.stats}>
          <div><strong>{String(ready).padStart(2, "0")}</strong><span>{t("Ready", "جاهز")}</span></div>
          <div data-ex="1"><strong>{String(exc).padStart(2, "0")}</strong><span>{t("Exception", "استثناء")}</span></div>
        </div>
        <div className={s.list}>
          {ROWS.map((r, k) => (
            <div key={k} className={s.item} data-on={step > k ? "1" : "0"} data-ex={r[1] === "ex" ? "1" : "0"} data-open={step === 6 && k === 0 ? "1" : "0"}>
              <span>{r[0][i]}</span>
              <em>{r[1] === "ex" ? t("Exception", "استثناء") : t("Ready", "جاهز")}</em>
            </div>
          ))}
        </div>
        <div className={s.sheet} data-on={step >= 6 ? "1" : "0"}>
          {step >= 7 ? (
            <div className={s.doneRow}><i>✓</i><div><strong>{t("Receipt recorded", "تم تسجيل الاستلام")}</strong><span>{t("Food & beverage delivery", "توريد أغذية ومشروبات")}</span></div></div>
          ) : (
            <>
              <small>{t("Next handoff", "التسليم التالي")}</small>
              <strong>{t("Food & beverage delivery", "توريد أغذية ومشروبات")}</strong>
              <button type="button" tabIndex={-1} data-press={step === 6 ? "1" : "0"}>{t("Open receipt", "فتح الإيصال")}</button>
            </>
          )}
          <em>{t("Illustrative sample data", "بيانات توضيحية")}</em>
        </div>
      </div>
      <Nav labels={[t("Inbound", "الوارد"), t("Scan", "مسح"), t("Handoff", "تسليم")]} on={0} />
    </PhoneShell>
  );
}

const TILES = [
  [["Bed linen", "مفروشات"], "linen", "/catalog/bed-linen.jpg", "50% 50%"],
  [["Bath towels", "مناشف"], "linen", "/catalog/bath-towel.jpg", "50% 50%"],
  [["Tea service", "طقم شاي"], "tea", "/catalog/tea.jpg", "50% 50%"],
  [["Amenities", "مستلزمات"], "ame", "/catalog/guest-amenities.jpg", "50% 50%"],
] as const;
const WORD = "linen";

export function HovinCatalogueDemo({ play, dark = false }: { play: boolean; dark?: boolean }) {
  const { isArabic } = useLanguage();
  const i = isArabic ? 1 : 0;
  const t = (en: string, ar: string) => (isArabic ? ar : en);
  // 0 idle, 1-5 typing, 6 results, 7 select, 8 request started
  const step = useLoop(play, [1200, 380, 380, 380, 380, 380, 1500, 1500, 2300], 7);
  const typed = step >= 5 ? WORD : WORD.slice(0, Math.max(0, step));
  const filtered = step >= 5;
  return (
    <PhoneShell dark={dark} label={t("HOVIN catalogue, illustrative animation", "كتالوج HOVIN، رسم متحرك توضيحي")}>
      <div className={s.body}>
        <Header title={t("Product references", "مراجع المنتجات")} />
        <div className={s.search}><span>{typed || t("Search tea, linen, amenities", "ابحث عن شاي، مفروشات، مستلزمات")}</span>{step < 5 && step > 0 && <i />}</div>
        <div className={s.grid}>
          {TILES.map((x, k) => {
            const hit = x[1] === "linen";
            return (
              <div key={k} className={s.tile} data-hide={filtered && !hit ? "1" : "0"} data-sel={step >= 7 && k === 0 ? "1" : "0"}>
                <span className={s.frame} aria-hidden="true"><Image src={x[2]} alt="" fill sizes="120px" style={{ objectFit: "cover", objectPosition: x[3] }} /></span>
                <strong>{x[0][i]}</strong>
                <small>{t("Example item", "صنف توضيحي")}</small>
              </div>
            );
          })}
        </div>
        <div className={s.cta}>
          {step >= 8 ? (
            <div className={s.doneRow}><i>✓</i><div><strong>{t("Request started", "بدأ الطلب")}</strong><span>{t("Bed linen, sample", "مفروشات، عينة")}</span></div></div>
          ) : (
            <button type="button" tabIndex={-1} data-press={step === 7 ? "1" : "0"}>{t("Start a request", "ابدأ طلبًا")}</button>
          )}
          <em>{t("Illustrative sample data", "بيانات توضيحية")}</em>
        </div>
      </div>
      <Nav labels={[t("Catalogue", "الكتالوج"), t("Search", "بحث"), t("Request", "طلب")]} on={0} />
    </PhoneShell>
  );
}

export function HovinSettingsDemo({ play, dark = false, onTheme }: { play: boolean; dark?: boolean; onTheme: (v: boolean) => void }) {
  const { isArabic } = useLanguage();
  const t = (en: string, ar: string) => (isArabic ? ar : en);
  // 0 light, 1 pressing, 2 dark, 3 pressing back, 4 light
  const step = useLoop(play, [1600, 700, 2200, 700, 1400], 0);
  useEffect(() => { onTheme(play && (step === 2 || step === 3)); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, play]);
  const isDark = step === 2 || step === 3;
  return (
    <PhoneShell dark={dark} label={t("HOVIN settings, illustrative animation", "إعدادات HOVIN، رسم متحرك توضيحي")}>
      <div className={s.body}>
        <Header title={t("Settings", "الإعدادات")} />
        <div className={s.list}>
          <div className={s.srow}><span>{t("Account", "الحساب")}</span><em>{t("Hotel receiving", "استلام الفندق")}</em></div>
          <div className={s.srow}><span>{t("Language", "اللغة")}</span><em>{t("English", "العربية")}</em></div>
        </div>
        <div className={s.themeBox}>
          <small>{t("THEME", "المظهر")}</small>
          <div className={s.seg} data-dark={isDark ? "1" : "0"} data-press={step === 1 || step === 3 ? "1" : "0"}>
            <i />
            <span>{t("Light", "فاتح")}</span>
            <span>{t("Dark", "داكن")}</span>
          </div>
          <p>{t("Saved to your account. System default is the starting point.", "يُحفظ في حسابك. مظهر النظام هو نقطة البداية.")}</p>
        </div>
        <div className={s.cta}><em>{t("Illustrative sample data", "بيانات توضيحية")}</em></div>
      </div>
      <Nav labels={[t("Catalogue", "الكتالوج"), t("Search", "بحث"), t("Settings", "الإعدادات")]} on={2} />
    </PhoneShell>
  );
}

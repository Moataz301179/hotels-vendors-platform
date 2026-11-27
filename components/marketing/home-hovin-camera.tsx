"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { PhoneShell } from "./hovin-hero-phones";
import s from "./home-hovin-camera.module.css";

const DUR = [1500, 1500, 2300, 2300, 2100, 2300];

export function HovinCameraDemo({ play, dark = false }: { play: boolean; dark?: boolean }) {
  const { isArabic } = useLanguage();
  const t = (en: string, ar: string) => (isArabic ? ar : en);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!play) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStep(0);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(3);
      return;
    }
    let k = 0;
    let id: number;
    const run = () => {
      setStep(k);
      id = window.setTimeout(() => {
        k = (k + 1) % DUR.length;
        run();
      }, DUR[k]);
    };
    run();
    return () => window.clearTimeout(id);
  }, [play]);

  return (
    <PhoneShell dark={dark} label={t("HOVIN receiving, illustrative animation", "استلام HOVIN، رسم متحرك توضيحي")}>
      <div className={s.body} data-step={step}>
        <div className={s.splash} data-on={step === 0 ? "1" : "0"}>
          <Image src="/brand/hovin/app-icon-purple.png" alt="" width={64} height={67} />
          <b>HOVIN</b>
        </div>
        <div className={s.cam} data-on={step >= 1 ? "1" : "0"}>
          <div className={s.top}><span>{t("RECEIVING CAMERA", "كاميرا الاستلام")}</span><b>PO-0421</b></div>
          <div className={s.view}>
            <div className={s.carton}><i /></div>
            <div className={s.code} aria-hidden="true">{Array.from({ length: 22 }).map((_, k) => <span key={k} style={{ width: 1 + ((k * 7) % 3) }} />)}</div>
            <span className={s.frame} data-lock={step >= 3 ? "1" : "0"}><i /><i /><i /><i /></span>
            {step === 2 && <span className={s.sweep} />}
            <p className={s.hint}>{step < 2 ? t("Hold barcode inside frame", "ضع الباركود داخل الإطار") : step === 2 ? t("Scanning...", "جارٍ المسح...") : t("Barcode read", "تمت قراءة الباركود")}</p>
          </div>
        </div>
        <div className={s.card} data-on={step >= 3 ? "1" : "0"} data-rec={step === 5 ? "1" : "0"}>
          {step < 5 ? (
            <>
              <small>{t("ITEM IDENTIFIED", "تم التعرف على الصنف")}</small>
              <strong>{t("Guest-room amenities", "مستلزمات الغرف")}</strong>
              <p><span>{t("Supplier", "المورد")}</span><b>{t("Supplier A (sample)", "المورد أ (عينة)")}</b></p>
              <p><span>{t("Batch", "الدفعة")}</span><b>B-2041-17</b></p>
              {step >= 4 && <p className={s.qty}><span>{t("Quantity received", "الكمية المستلمة")}</span><b>120</b></p>}
              <button type="button" data-press={step === 4 ? "1" : "0"} tabIndex={-1}>{t("Confirm quantity", "تأكيد الكمية")}</button>
            </>
          ) : (
            <div className={s.done}>
              <i>✓</i>
              <strong>{t("Recorded", "تم التسجيل")}</strong>
              <span>PO-0421 · {t("line 1 · 120 received", "البند 1 · استلام 120")}</span>
            </div>
          )}
          <em>{t("Illustrative sample data", "بيانات توضيحية")}</em>
        </div>
      </div>
      <div className={s.nav}><span>{t("Receipt", "الإيصال")}</span><span>{t("Camera", "الكاميرا")}</span><span>{t("Evidence", "الإثبات")}</span></div>
    </PhoneShell>
  );
}

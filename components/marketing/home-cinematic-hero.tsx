"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-cinematic-hero.module.css";

/* Full-bleed cinematic hero. Uses only existing owner-supplied imagery and
   the locked palette tokens (--pal-black / --pal-ivory / --pal-taupe).
   Every motion is gated on prefers-reduced-motion and can be paused (WCAG
   2.2.2). Crossfade is 1.2s; frames hold for 6s. Solve module is untouched. */
const FRAMES = [
  { src: "/hero-entrance.jpg", caption: "Hotel entrance. Deliveries checked at the door." },
  { src: "/hero/source/buffet-line.jpeg", caption: "Compare every supplier against the same specification." },
  { src: "/hero/source/kitchen-cold.jpeg", caption: "Compete on clear hotel terms, not back-door undercutting." },
  { src: "/hero/source/linen-store.jpeg", caption: "Pay only for what arrives at your dock." },
  { src: "/hero/source/amenity-tray.jpeg", caption: "Turn verified deliveries into cash in 48 hours." },
  { src: "/hero/source/lobby-marble.jpeg", caption: "One protected record from request to settlement." },
] as const;

export function HomeCinematicHero() {
  const { isArabic: ar } = useLanguage();
  const T = (en: string, a: string) => (ar ? a : en);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  // Entrance reveal, gated on reduced motion
  useEffect(() => {
    if (reduced) {
      setRevealed(true);
      return;
    }
    const id = requestAnimationFrame(() => setRevealed(true));
    return () => cancelAnimationFrame(id);
  }, [reduced]);

  // Crossfade rotation, pausable, never starts under reduced motion
  useEffect(() => {
    if (reduced || paused || FRAMES.length < 2) return;
    const id = setInterval(() => setActive((i) => (i + 1) % FRAMES.length), 6000);
    return () => clearInterval(id);
  }, [paused, reduced]);

  const goTo = useCallback((i: number) => setActive(i), []);

  return (
    <section
      ref={rootRef}
      className={`${styles.hero} ${revealed ? styles.isRevealed : ""}`}
      aria-labelledby="cinema-title"
      data-cinema-hero
    >
      <div className={styles.media} aria-hidden="true">
        {FRAMES.map((frame, i) => (
          <div
            key={frame.src}
            className={styles.frame}
            data-on={i === active ? "1" : "0"}
          >
            <Image
              src={frame.src}
              alt=""
              fill
              priority={i === 0}
              loading={i === 0 ? undefined : "lazy"}
              sizes="100vw"
              className={styles.image}
            />
          </div>
        ))}
        <div className={styles.scrim} />
      </div>

      <div className={styles.content}>
        <p className={styles.eyebrow}>
          <span className={styles.eyebrowMark} aria-hidden="true" />
          {T(
            "The procurement network for Egyptian hospitality",
            "شبكة التوريد لقطاع الضيافة في مصر",
          )}
        </p>

        <h1 id="cinema-title" className={styles.title}>
          {T("Control your margins.", "تحكّم في هوامشك.")}
          <br />
          <span className={styles.titleAccent}>
            {T("Accelerate your cash flow.", "سرّع تدفّقك النقدي.")}
          </span>
        </h1>

        <p className={styles.lead}>
          {T(
            "Protected spend for hotels. Faster cash for suppliers. One sealed commercial record from request to settlement.",
            "إنفاق محمي للفنادق، ونقد أسرع للموردين، وسجل تجاري واحد محكم من الطلب إلى التسوية.",
          )}
        </p>

        <div className={styles.actions}>
          <Link className={styles.ctaPrimary} href="/register?type=hotel">
            {T("Create Hotel Account", "إنشاء حساب فندق")}
          </Link>
          <Link className={styles.ctaGhost} href="/register?type=supplier">
            {T("Join as a Supplier", "انضم كمورد")}
          </Link>
        </div>

        <ul className={styles.proof} aria-label={T("Platform controls", "ضوابط المنصة")}>
          <li>{T("Contract Rate Match", "مطابقة سعر العقد")}</li>
          <li>{T("ETA E-Invoice Sync", "مزامنة فاتورة ETA")}</li>
          <li>{T("HOVIN Dock Lock", "قفل رصيف HOVIN")}</li>
        </ul>
      </div>

      <div className={styles.frameNav} aria-label={T("Hero images", "صور البطل")}>
        {FRAMES.map((frame, i) => (
          <button
            key={frame.src}
            type="button"
            className={styles.dot}
            data-on={i === active ? "1" : "0"}
            aria-label={`${i + 1}: ${frame.caption}`}
            aria-current={i === active ? "true" : undefined}
            onClick={() => goTo(i)}
          />
        ))}
        {!reduced && FRAMES.length > 1 ? (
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

      <div className={styles.scrollCue} aria-hidden="true">
        <span className={styles.scrollLine} />
        <span>{T("Scroll to explore", "مرّر للاستكشاف")}</span>
      </div>
    </section>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./home-cinematic-hero.module.css";

/* Full-bleed cinematic hero. Uses only existing owner-supplied imagery and
   the locked palette tokens. One hook: headline, one lead line, two actions.
   Frame rotation is pausable (WCAG 2.2.2) and gated on prefers-reduced-motion. */
const FRAMES = [
  { src: "/hero-entrance.jpg", caption: "Hotel entrance. Deliveries checked at the door." },
  { src: "/hero/source/buffet-line.jpeg", caption: "Compare every supplier against the same specification." },
  { src: "/hero/source/kitchen-cold.jpeg", caption: "Compete on clear hotel terms, not back-door undercutting." },
  { src: "/hero/source/linen-store.jpeg", caption: "Pay only for what arrives at your dock." },
  { src: "/hero/source/amenity-tray.jpeg", caption: "Turn verified deliveries into cash through a licensed funder." },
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
        <h1 id="cinema-title" className={styles.title}>
          {T(
            "Control your margins. Accelerate your cash flow.",
            "تحكّم في هوامشك. سرّع تدفّقك النقدي.",
          )}
        </h1>

        <p className={styles.lead}>
          {T(
            "Protected spend for hotels. Faster cash for suppliers. One verified commercial record from request to settlement.",
            "إنفاق محمي للفنادق، ونقد أسرع للموردين، وسجل تجاري واحد موثّق من الطلب إلى التسوية.",
          )}
        </p>

        <div className={styles.actions}>
          <Link className={styles.ctaPrimary} href="/register?type=hotel">
            {T("Create Hotel Account", "إنشاء حساب فندق")}
          </Link>
          <Link className={styles.ctaGhost} href="/register?type=supplier">
            {T("Join as a Supplier", "انضم كمورد")}
          </Link>
          <Link className={styles.ctaGhost} href="/catalog">
            {T("Browse catalog", "تصفّح الكتالوج")}
          </Link>
        </div>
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
    </section>
  );
}

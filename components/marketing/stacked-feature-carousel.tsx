"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./stacked-feature-carousel.module.css";

export type CarouselSlide = {
  src: string;
  visual?: ReactNode;
  alt: string;
  caption: [string, string];
};

type Props = {
  slides: CarouselSlide[];
  intervalMs?: number;
  scrollLinked?: boolean;
  label?: string;
};

const SPRING = { type: "spring", stiffness: 210, damping: 26, mass: 0.9 } as const;

function pose(offset: number, count: number) {
  const o = Math.min(offset, 3);
  if (offset === count - 1 && count > 2) {
    // the card that just left the front flips to the back of the stack
    return { y: -52, scale: 0.84, opacity: 0, rotateX: 14 };
  }
  return { y: -o * 17, scale: 1 - o * 0.045, opacity: Math.max(0, 1 - o * 0.32), rotateX: 0 };
}

export function StackedFeatureCarousel({ slides, intervalMs = 3500, scrollLinked = false, label }: Props) {
  const { isArabic: ar } = useLanguage();
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);
  const n = slides.length;
  const next = useCallback(() => setActive((a) => (a + 1) % n), [n]);

  useEffect(() => {
    if (reduce || paused || scrollLinked || n < 2) return;
    const id = window.setInterval(next, intervalMs);
    return () => window.clearInterval(id);
  }, [reduce, paused, scrollLinked, n, intervalMs, next]);

  const { scrollYProgress } = useScroll({ target: root, offset: ["start 0.85", "end 0.25"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (scrollLinked) setActive(Math.min(n - 1, Math.max(0, Math.floor(v * n))));
  });

  return (
    <div
      ref={root}
      className={styles.root}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className={styles.stack} onClick={next} data-testid="stack">
        {slides.map((s, i) => {
          const offset = (i - active + n) % n;
          const front = offset === 0;
          return (
            <motion.figure
              key={s.src}
              className={styles.card}
              initial={false}
              animate={pose(offset, n)}
              transition={reduce ? { duration: 0 } : SPRING}
              style={{ zIndex: n - offset, pointerEvents: front ? "auto" : "none", transformPerspective: 900 }}
              aria-hidden={!front}
              data-front={front ? "1" : "0"}
            >
              <figcaption className={styles.head}>
                <b>{i + 1}</b>
                <span>{ar ? s.caption[1] : s.caption[0]}</span>
                <i>{i + 1} / {n}</i>
              </figcaption>
              {s.visual ? (
                <div role="img" aria-label={front ? s.alt : undefined}>{s.visual}</div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.shot} src={s.src} alt={front ? s.alt : ""} loading="lazy" draggable={false} />
              )}
            </motion.figure>
          );
        })}
      </div>
      <div className={styles.dots} role="tablist" aria-label={label}>
        <AnimatePresence initial={false}>
          {slides.map((s, i) => (
            <button
              key={s.src}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={ar ? s.caption[1] : s.caption[0]}
              className={styles.dot}
              data-on={i === active ? "1" : "0"}
              onClick={() => setActive(i)}
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

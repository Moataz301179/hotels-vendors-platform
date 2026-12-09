"use client";

import type { ReactNode } from "react";
import { useCallback, useRef, useState } from "react";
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
  scrollLinked?: boolean;
  label?: string;
};

const SPRING = { duration: .24, ease: "easeOut" } as const;

function pose(offset: number, count: number) {
  const o = Math.min(offset, 3);
  if (offset === count - 1 && count > 2) {
    // the card that just left the front flips to the back of the stack
    return { y: -28, opacity: 0 };
  }
  return { y: 0, opacity: offset === 0 ? 1 : 0 };
}

export function StackedFeatureCarousel({ slides, scrollLinked = false, label }: Props) {
  const { isArabic: ar } = useLanguage();
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement | null>(null);
  const n = slides.length;
  const next = useCallback(() => setActive((a) => Math.min(a + 1, n - 1)), [n]);
  const prev = useCallback(() => setActive((a) => Math.max(a - 1, 0)), []);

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
                
                <h2>{ar ? s.caption[1] : s.caption[0]}</h2>
                
              </figcaption>
              {s.visual ? (
                <div role="img" aria-label={front ? s.alt : undefined} className={styles.visualWrap}>{s.visual}</div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.shot} src={s.src} alt={front ? s.alt : ""} loading="lazy" draggable={false} />
              )}
            </motion.figure>
          );
        })}
        <div className={styles.dots} role="tablist" aria-label={label} onClick={(event) => event.stopPropagation()}>
        <button type="button" className={styles.navBtn} onClick={prev} aria-label={ar ? "السابق" : "Previous"}>← {ar ? "السابق" : "Previous"}</button>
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
        <button type="button" className={styles.navBtn} onClick={next} aria-label={ar ? "التالي" : "Next"}>{ar ? "التالي" : "Next"} →</button>
        <span className={styles.count}>{ar ? `بطاقة ${active + 1} من ${n}` : `Card ${active + 1} of ${n}`}</span>
        </div>
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import styles from "./homepage-editorial.module.css";

export type HeroSlide = {
  src: string;
  alt: string;
  objectPosition?: string;
};

const ROTATION_MS = 9000;
const editorialEase = [0.22, 1, 0.36, 1] as const;

export function HeroCarousel({ slides }: { slides: readonly HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion, slides.length]);

  const slide = slides[index] ?? slides[0];

  return (
    <div className={styles.heroCarousel}>
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          key={slide.src}
          className={styles.heroSlide}
          initial={false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 1.35, ease: editorialEase }}
        >
          <Image
            src={slide.src}
            alt={slide.alt}
            fill
            priority
            unoptimized
            sizes="(max-width: 900px) 100vw, 1320px"
            className={styles.heroSlideImage}
            style={{ objectPosition: slide.objectPosition ?? "center" }}
          />
        </motion.div>
      </AnimatePresence>

      <p className={styles.heroCaptionStrip} aria-live="polite">
        No {String(index + 1).padStart(2, "0")} — Egyptian hotel procurement — 2026
      </p>
    </div>
  );
}

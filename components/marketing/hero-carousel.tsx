"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import styles from "./homepage-editorial.module.css";

export type HeroSlide = {
  src: string;
  alt: string;
  label: string;
  objectPosition?: string;
};

const ROTATION_MS = 5200;
const editorialEase = [0.22, 1, 0.36, 1] as const;

export function HeroCarousel({ slides }: { slides: readonly HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIndex(Math.floor(Math.random() * slides.length));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [slides.length]);

  useEffect(() => {
    if (paused || reduceMotion || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => {
        const offset = 1 + Math.floor(Math.random() * (slides.length - 1));
        return (current + offset) % slides.length;
      });
    }, ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion, slides.length]);

  const slide = slides[index] ?? slides[0];

  function move(step: number) {
    setIndex((current) => (current + step + slides.length) % slides.length);
  }

  return (
    <div
      ref={frameRef}
      className={styles.heroCarousel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          key={slide.src}
          className={styles.heroSlide}
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 1.08, x: index % 2 === 0 ? -26 : 26 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03, x: index % 2 === 0 ? 20 : -20 }}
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

      <div className={styles.heroFrameVeil} aria-hidden="true" />

      <div className={styles.heroCarouselChrome}>
        <p className={styles.heroCarouselLabel} aria-live="polite">
          <span>{String(index + 1).padStart(2, "0")}</span>
          {slide.label}
        </p>
        <div className={styles.heroCarouselControls}>
          <button type="button" onClick={() => move(-1)} aria-label="Previous hospitality image">
            ←
          </button>
          {slides.map((item, dotIndex) => (
            <button
              key={item.src}
              type="button"
              className={dotIndex === index ? styles.heroDotActive : styles.heroDot}
              onClick={() => setIndex(dotIndex)}
              aria-label={`Show image ${dotIndex + 1}: ${item.label}`}
              aria-current={dotIndex === index}
            />
          ))}
          <button type="button" onClick={() => move(1)} aria-label="Next hospitality image">
            →
          </button>
        </div>
      </div>
    </div>
  );
}

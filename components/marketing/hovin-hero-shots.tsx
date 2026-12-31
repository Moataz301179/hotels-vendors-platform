"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import styles from "./hovin-page.module.css";
import { ApplePhone } from "./hovin-tour";

/**
 * Real captures from the built HOVIN iOS app (owner direction 2026-12-29),
 * placed in Apple iPhone device frames. No HTML phone UI is drawn here: each
 * frame only holds a screenshot image, captured with sample data.
 */
const SHOTS = [
  {
    src: "/brand/hovin/screens/hotel-home.jpg",
    alt: "HOVIN hotel home screen showing a ready delivery for PO-1042",
    main: false,
    from: 26,
    to: -26,
  },
  {
    src: "/brand/hovin/screens/receive.jpg",
    alt: "HOVIN receiving screen recording received and accepted quantities",
    main: true,
    from: 42,
    to: -42,
  },
  {
    src: "/brand/hovin/screens/orders.jpg",
    alt: "HOVIN orders screen showing PO-1042 in transit",
    main: false,
    from: 22,
    to: -30,
  },
] as const;

function ParallaxShot({
  shot,
  index,
  progress,
}: {
  shot: (typeof SHOTS)[number];
  index: number;
  progress: MotionValue<number>;
}) {
  const reduceMotion = useReducedMotion();
  const y = useTransform(progress, [0, 1], reduceMotion ? [0, 0] : [shot.from, shot.to]);
  return (
    <motion.div
      className={styles.heroDeviceSlot}
      style={{ y }}
      initial={reduceMotion ? false : { opacity: 0, y: 36, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 220, damping: 26, delay: 0.08 * index }
      }
    >
      <ApplePhone
        src={shot.src}
        alt={shot.alt}
        sizes="(max-width: 680px) 32vw, 260px"
        priority={shot.main}
        className={`${styles.heroDevice} ${shot.main ? styles.heroDeviceMain : styles.heroDeviceSide}`}
      />
    </motion.div>
  );
}

export function HovinHeroShots() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });

  return (
    <motion.figure ref={ref} style={{ margin: 0 }} aria-label="HOVIN app screens">
      <div className={styles.heroShots}>
        {SHOTS.map((shot, index) => (
          <ParallaxShot key={shot.src} shot={shot} index={index} progress={scrollYProgress} />
        ))}
      </div>
      <figcaption className={styles.caption}>
        Captured from the HOVIN iOS app (sample data): hotel home, receiving and orders.
      </figcaption>
    </motion.figure>
  );
}

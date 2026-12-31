"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import styles from "./home-stack-layer.module.css";

/**
 * Scroll-stacking layer for the homepage (owner direction 2026-12-31):
 * a section that fits the viewport sticks at the top while the next section
 * slides up over it; as it is covered it settles back (scale + dim) with
 * framer motion. Sections taller than the viewport — and the solver, whose
 * inner demo owns its own sticky steps — are never pinned here: they pass
 * `pin={false}` and animate their cards instead.
 */
export function HomeStackLayer({
  children,
  z = 1,
  pin = true,
}: {
  children: ReactNode;
  z?: number;
  pin?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [pinnable, setPinnable] = useState(false);

  useEffect(() => {
    if (!pin) {
      setPinnable(false);
      return;
    }
    const el = innerRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.getBoundingClientRect().height;
      setPinnable(h > 0 && h <= window.innerHeight - 4);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [pin]);

  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 0.94]);
  const opacity = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 0.72]);

  return (
    <div
      ref={wrapRef}
      className={styles.layer}
      data-pinned={pinnable ? "true" : "false"}
      style={{ zIndex: z }}
    >
      <motion.div
        ref={innerRef}
        className={styles.inner}
        style={reduce || !pinnable ? undefined : { scale, opacity }}
      >
        {children}
      </motion.div>
    </div>
  );
}

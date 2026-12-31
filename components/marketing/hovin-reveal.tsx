"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Framer Motion transitions for the HOVIN page (owner direction 2026-12-29):
 * - a thin purple scroll-progress hairline shows reading position;
 * - every section rises and fades in with a spring as it enters, and Reduce
 *   Motion shows the settled state with no travel.
 */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 2,
        background: "linear-gradient(90deg, var(--blue-strong), var(--ink))",
        transformOrigin: "0 50%",
        scaleX,
        zIndex: 60,
      }}
    />
  );
}

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8%" }}
      transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 28, mass: 0.9, delay }}
    >
      {children}
    </motion.div>
  );
}

const EASE = [0.16, 1, 0.3, 1] as const;

/** A section whose children arrive one after another as it enters the view. */
export function StaggerGroup({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.14 }}
      variants={{
        hidden: {},
        show: { transition: { delayChildren: delay, staggerChildren: 0.11 } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={reduceMotion ? undefined : {
        hidden: { opacity: 0, y: 24, scale: 0.985 },
        show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.62, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}

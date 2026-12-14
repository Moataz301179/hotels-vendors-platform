"use client";

import { motion, useScroll, useSpring } from "framer-motion";

/* A real Framer Motion scroll layer. Sits above the nav, uses only the locked
   --pal-taupe token, and is purely additive feedback: hiding or failing this
   component never hides page content. */
export function HomeScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{
        scaleX,
        transformOrigin: "left",
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 2,
        background: "var(--pal-taupe)",
        zIndex: 100,
        pointerEvents: "none",
      }}
    />
  );
}

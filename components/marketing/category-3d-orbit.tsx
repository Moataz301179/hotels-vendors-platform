"use client";

import { motion, useTransform, useScroll } from "framer-motion";
import { useRef, useEffect, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/motion/use-reduced-motion";

/* ──────────────────────────────────────────────────────────────
   CATEGORY 3D ORBIT — scroll-driven orbital category showcase.
   Each category rotates in 3D space based on scroll position.
   Honors the user's reduced-motion preference.
   ────────────────────────────────────────────────────────────── */

const ORBIT_RADIUS = 140;
const ORBIT_SPEED = 0.08; // slower rotation for readability
const CAT_COUNT = 13;

export function Category3DOrbit({ categories }: { categories: { code: string; label: string; icon: string }[] }) {
  const reduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  // Scroll progress from -1 to 1 across the section
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  // Transform scroll progress into rotation angle per category
  const rotation = useTransform(scrollYProgress, [0, 1], [0, CAT_COUNT * 360]);

  useEffect(() => {
    // Initialize positions on mount
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      // Force reflow to start animation
      containerRef.current.style.transition = "none";
      void containerRef.current.offsetWidth;
      containerRef.current.style.transition = "";
    }
  }, []);

  return (
    <section
      ref={containerRef}
      className="relative py-24 md:py-32 bg-black"
      style={{ overflow: "hidden" }}
    >
      {/* Orbit path background */}
      <div className="absolute inset-0 rotate-90">
        <svg width="100%" height="100%" viewBox="0 0 1 1" fill="none">
          <circle
            cx="0.5"
            cy="0.5"
            r="0.4"
            stroke="white/5"
            strokeWidth={0.02}
            strokeOpacity="0.5"
          />
        </svg>
      </div>

      {/* Category cards in orbital formation */}
      <div className="absolute inset-0 pointer-events-none">
        {categories.map((cat, i) => {
          const angle = (i / CAT_COUNT) * 360;
          const x = Math.sin((angle * Math.PI) / 180) * ORBIT_RADIUS;
          const y = Math.cos((angle * Math.PI) / 180) * ORBIT_RADIUS;

          return (
            <motion.div
              key={cat.code}
              className="pointer-events-auto"
              style={{
                left: `calc(50% + ${x}px)`,
                top: `calc(50% + ${y}px)`,
                transform: reduceMotion
                  ? `translate(-50%, -50%)`
                  : `translate(-50%, -50%) rotate(${Number(rotation) * ORBIT_SPEED * (i + 1)}deg)`,
              }}
            >
              <div className="relative group">
                <img
                  src={cat.icon}
                  alt={cat.label}
                  className="block rounded-xl bg-white/10 p-4 backdrop-blur-sm transition-transform duration-500 group-hover:scale-110"
                  width={64}
                  height={64}
                />
                <p className="mt-2 text-center text-xs text-slate-400">{cat.label}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
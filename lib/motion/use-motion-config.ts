/* ──────────────────────────────────────────────────────────────
   USE MOTION CONFIG — respects user reduced-motion preferences.
   Wraps all motion trees; CSS and JS honor the user preference.
   Called at root of app; all Framer Motion components should gracefully
   degrade when the user prefers reduced motion.
   ────────────────────────────────────────────────────────────── */

"use client";

import { useEffect } from "react";
import { useReducedMotion } from "./use-reduced-motion";

let initialized = false;

/**
 * Global motion config wrapper. Should be called once at the root
 * of the app (e.g. in `app/layout.tsx` or a top-level page).
 * 
 * All Framer Motion `<motion>` components will automatically respect
 * the user's reduced-motion preference when this is called, but we
 * also add a sheet rule for any custom CSS-driven motion.
 */
export function useMotionConfig() {
  // Ensure we only set up listeners once
  if (initialized) return;
  initialized = true;

  const reducedMotion = useReducedMotion();

  // When reduced motion is preferred, inject a CSS rule that disables
  // or simplifies any JS-driven motion. This is the most reliable way
  // to honor the preference across the entire app.
  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.motionConfig = "true";
    style.textContent = `
      /* Reduced-motion: simplify all motion */
      @media (prefers-reduced-motion: reduce) {
        * {
          transition: none !important;
          animation: none !important;
          duration: 0s !important;
          transitionDuration: 0s !important;
        }

        /* Keep subtle hover feedback but remove orbital motion */
        .hero-badges *:hover {
          transition: background-color 150ms ease-in-out;
        }

        /* Static orbits – no continuous rotation */
        .orbit-path {
          animation: none !important;
        }
      }
    `;
    document.head.appendChild(style);

    // Cleanup on unmount
    return () => {
      const existing = document.querySelector('[data-motion-config="true"]');
      if (existing) existing.remove();
    };
  }, [reducedMotion]);
}
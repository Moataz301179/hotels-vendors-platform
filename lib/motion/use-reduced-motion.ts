/* ──────────────────────────────────────────────────────────────
   USE REDUCED MOTION — detects user preference for reduced/limited
   motion and provides a boolean hook for components to gracefully
   degrade animations. Used by useMotionConfig and individual
   motion components.
   ────────────────────────────────────────────────────────────── */

"use client";

import { useEffect, useState } from "react";

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(false);

  useEffect(() => {
    // Check system preference on mount
    if (typeof window !== "undefined") {
      const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReduced(mql.matches);

      // Listen for changes
      const listener = (e: MediaQueryListEvent) => setReduced(e.matches);
      mql.addEventListener("change", listener);

      return () => mql.removeEventListener("change", listener);
    }
  }, []);

  return reduced;
}
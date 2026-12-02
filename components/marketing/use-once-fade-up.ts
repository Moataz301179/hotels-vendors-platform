"use client";

import { useEffect, useRef } from "react";

/**
 * Under prefers-reduced-motion, the page must still give a gentle one-time
 * fade-up when the element enters view. The global CSS rule kills CSS
 * animations, so use the Web Animations API, which it does not touch.
 */
export function useOnceFadeUp<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;

    const keyframes: Keyframe[] = [
      { opacity: 0, transform: "translateY(18px)" },
      { opacity: 1, transform: "translateY(0)" },
    ];
    const options: KeyframeAnimationOptions = {
      duration: 520,
      easing: "cubic-bezier(.2,.7,.2,1)",
      fill: "both",
    };

    if (typeof IntersectionObserver === "undefined") {
      el.animate(keyframes, options);
      return;
    }

    let seen = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting || seen) return;
        seen = true;
        const animation = el.animate(keyframes, options);
        animation.addEventListener(
          "finish",
          () => {
            el.style.opacity = "1";
            el.style.transform = "none";
            animation.cancel();
          },
          { once: true },
        );
        observer.disconnect();
      },
      { threshold: 0.18 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}

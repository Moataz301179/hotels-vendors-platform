"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

/* The same scroll-linked slide-up used by the slides (enter from below, 100% -> 0%, clamped).
   Only a transform: content is always in the DOM and visible without JS, and nothing reflows. */
function useSlideUp() {
  const ref = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const gentle = useGentleReveal<HTMLElement>();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 82%"] });
  const y = useTransform(scrollYProgress, [0, 1], ["100%", "0%"], { clamp: true });
  if (reduce) return { ref: gentle.ref, style: gentle.style };
  return { ref, style: { y } };
}


/* Reduced motion is not "no motion": when the OS asks for less, a short one-time fade-up
   replaces the scroll-linked slide, so the page still reads as alive without the travel.
   The global reduced-motion rule in globals.css zeroes CSS transitions
   (transition-duration: 0.01ms !important), so the fade is driven through the Web
   Animations API, which that rule does not touch. */
export function useGentleReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setShown(true); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } });
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!shown) return;
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = el.animate(
      [
        { opacity: 0, transform: "translateY(12px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" },
    );
    animation.addEventListener(
      "finish",
      () => {
        el.style.opacity = "1";
        el.style.transform = "none";
        animation.cancel();
      },
      { once: true },
    );
    return () => animation.cancel();
  }, [shown]);

  return { ref, style: { opacity: shown ? 1 : 0 } };
}

type Tag = "div" | "article" | "p" | "section";

export function SlideUp({ as = "div", className, children }: { as?: Tag; className?: string; children: ReactNode }) {
  const { ref, style } = useSlideUp();
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp ref={ref as React.Ref<HTMLDivElement>} className={className} style={style}>
      {children}
    </Comp>
  );
}

export function SlideUpLink({ children, ...rest }: ComponentProps<typeof Link>) {
  const { ref, style } = useSlideUp();
  return (
    <motion.div ref={ref as React.Ref<HTMLDivElement>} style={style}>
      <Link {...rest}>{children}</Link>
    </motion.div>
  );
}

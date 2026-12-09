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
  if (reduce) return { ref: gentle.ref, style: { opacity: 1, transform: "none" } };
  return { ref, style: { y } };
}


/* Reduced motion is not "no motion": when the OS asks for less, a short one-time fade-up
   replaces the scroll-linked slide, so the page still reads as alive without the travel. */
export function useGentleReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(true);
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
  return {
    ref,
    style: {
      opacity: shown ? 1 : 0,
      transform: shown ? "translateY(0)" : "translateY(14px)",
      transition: "opacity 260ms ease-out, transform 260ms ease-out",
    },
  };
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

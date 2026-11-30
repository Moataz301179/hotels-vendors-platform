"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ComponentProps, type ReactNode } from "react";

/* The same scroll-linked slide-up used by the slides (enter from below, 100% -> 0%, clamped).
   Only a transform: content is always in the DOM and visible without JS, and nothing reflows. */
function useSlideUp() {
  const ref = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 82%"] });
  const y = useTransform(scrollYProgress, [0, 1], ["100%", "0%"], { clamp: true });
  return { ref, style: reduce ? undefined : { y } };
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

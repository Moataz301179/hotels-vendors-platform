"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

/* ScrollHeading — the by-reef factor: oversized editorial type that travels
   with the scroll instead of screaming at a standstill. Transform + opacity
   only; content is present and readable with JS off; reduced-motion renders
   it static. */
export function ScrollHeading({
  children,
  className,
  as = "h2",
  id,
}: {
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3";
  id?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 30%"] });

  /* Opacity only: a translate here moved the heading into the next line. */
  const opacity = useTransform(scrollYProgress, [0, 1], [0.78, 1]);

  const Comp = motion[as] as typeof motion.h2;

  if (reduce) {
    const Static = as as "h2";
    return <Static ref={ref} id={id} className={className}>{children}</Static>;
  }

  return (
    <Comp ref={ref} id={id} className={className} style={{ opacity }}>
      {children}
    </Comp>
  );
}

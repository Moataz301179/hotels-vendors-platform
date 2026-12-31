"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

const editorialEase = [0.16, 1, 0.3, 1] as const;

type EditorialRevealProps = {
  children: ReactNode;
  delay?: number;
  className?: string;
  /** Preserve the HTML role when this wrapper carries a paragraph, list or landmark. */
  as?: "div" | "p" | "section" | "header";
};

/* Each wrapper is visible with JS off. Motion only enhances. */
export function EditorialReveal({ children, className, delay = 0, as = "div" }: EditorialRevealProps) {
  const reduce = useReducedMotion();
  if (reduce) {
    if (as === "p") return <p className={className}>{children}</p>;
    if (as === "section") return <section className={className}>{children}</section>;
    if (as === "header") return <header className={className}>{children}</header>;
    return <div className={className}>{children}</div>;
  }
  const MotionTag = motion[as];
  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.5, ease: editorialEase, delay }}
    >
      {children}
    </MotionTag>
  );
}

type ParallaxMediaFrameProps = {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
  sizes?: string;
  objectPosition?: string;
  unoptimized?: boolean;
};

export function ParallaxMediaFrame({
  src,
  alt,
  className,
  imageClassName,
  priority = false,
  sizes = "(max-width: 900px) 100vw, 52vw",
  objectPosition = "center",
  unoptimized = false,
}: ParallaxMediaFrameProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "end start"],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], [-24, 24]);

  return (
    <div ref={frameRef} className={className}>
      <motion.div
        className={imageClassName}
        style={{ y: reduceMotion ? 0 : parallaxY }}
      >
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          unoptimized={unoptimized}
          sizes={sizes}
          style={{ objectFit: "cover", objectPosition }}
        />
      </motion.div>
    </div>
  );
}

type HairlineExpandProps = {
  children?: ReactNode;
  className?: string;
  delay?: number;
};

export function HairlineExpand({ children, className, delay = 0 }: HairlineExpandProps) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, scaleX: 0 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: editorialEase, delay }}
      style={{ transformOrigin: "left" }}
    >
      {children}
    </motion.div>
  );
}

type StaggerIndexProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "article" | "li";
};

export function StaggerIndex({ children, className, as = "div" }: StaggerIndexProps) {
  const reduce = useReducedMotion();
  if (reduce) {
    if (as === "article") return <article className={className}>{children}</article>;
    if (as === "li") return <li className={className}>{children}</li>;
    return <div className={className}>{children}</div>;
  }
  const MotionTag = motion[as];
  return (
    <MotionTag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.08 } },
      }}
    >
      {children}
    </MotionTag>
  );
}

export function StaggerIndexItem({ children, className, as = "div" }: StaggerIndexProps) {
  const reduce = useReducedMotion();
  if (reduce) {
    if (as === "article") return <article className={className}>{children}</article>;
    if (as === "li") return <li className={className}>{children}</li>;
    return <div className={className}>{children}</div>;
  }
  const MotionTag = motion[as];
  return (
    <MotionTag
      className={className}
      variants={{
        hidden: { opacity: 0, y: 16 },
        show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: editorialEase } },
      }}
    >
      {children}
    </MotionTag>
  );
}

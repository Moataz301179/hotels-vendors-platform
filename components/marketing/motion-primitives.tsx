"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

const editorialEase = [0.16, 1, 0.3, 1] as const;

type EditorialRevealProps = {
  children: ReactNode;
  delay?: number;
  className?: string;
};

export function EditorialReveal({
  children,
  className,
}: EditorialRevealProps) {
  // Content must never depend on the animation runtime to become visible.
  return <div className={className}>{children}</div>;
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

export function HairlineExpand({
  children,
  className,
}: HairlineExpandProps) {
  return <div className={className}>{children}</div>;
}

type StaggerIndexProps = {
  children: ReactNode;
  className?: string;
};

export function StaggerIndex({ children, className }: StaggerIndexProps) {
  return <div className={className}>{children}</div>;
}

export function StaggerIndexItem({ children, className }: StaggerIndexProps) {
  return <div className={className}>{children}</div>;
}

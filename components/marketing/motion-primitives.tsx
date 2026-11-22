"use client";

import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type HTMLMotionProps,
  type Variants,
} from "framer-motion";
import { useRef, type ReactNode } from "react";

const editorialEase = [0.16, 1, 0.3, 1] as const;

type EditorialRevealProps = Omit<
  HTMLMotionProps<"div">,
  "initial" | "transition" | "whileInView"
> & {
  children: ReactNode;
  delay?: number;
};

export function EditorialReveal({
  children,
  delay = 0,
  className,
  ...rest
}: EditorialRevealProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      {...rest}
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: reduceMotion ? 0 : 0.75, delay, ease: editorialEase }}
    >
      {children}
    </motion.div>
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

type HairlineExpandProps = HTMLMotionProps<"div"> & {
  delay?: number;
};

export function HairlineExpand({
  children,
  className,
  delay = 0,
  ...rest
}: HairlineExpandProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      {...rest}
      className={className}
      initial={reduceMotion ? false : { scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: reduceMotion ? 0 : 1.05, delay, ease: editorialEase }}
      style={{ transformOrigin: "left" }}
    >
      {children}
    </motion.div>
  );
}

const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: editorialEase },
  },
};

type StaggerIndexProps = {
  children: ReactNode;
  className?: string;
};

export function StaggerIndex({ children, className }: StaggerIndexProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={staggerContainer}
    >
      {children}
    </motion.div>
  );
}

export function StaggerIndexItem({ children, className }: StaggerIndexProps) {
  return (
    <motion.div className={className} variants={staggerItem}>
      {children}
    </motion.div>
  );
}

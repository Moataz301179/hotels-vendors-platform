"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useTranslation } from "@/lib/i18n/hooks/use-translation";

/**
 * Financing Carousel — generic, pre-handoff safe.
 *
 * Does not name the licensed funder and carries no referral credential.
 * Per guardrail: no funder name in product UI until the explicit handoff step.
 * The funder is only revealed on the readiness-wizard handoff screen.
 */

interface FinancingSlide {
  id: number;
  image: string;
  alt: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeColor: string;
  ctaText: string;
  ctaHref: string;
}

// Generic CTA — routes to the readiness wizard, never directly to the funder.
const FINANCING_CTA_HREF = "/onboarding/readiness";

const SLIDE_SKELETON: Omit<FinancingSlide, "title" | "subtitle" | "badge" | "ctaText" | "qrText">[] = [
  {
    id: 1,
    image: "https://images.unsplash.com/photo-1582192688549-e38c0329be50?w=1920&q=85",
    alt: "Business team reviewing financial documents",
    badgeColor: "var(--success)",
    ctaHref: FINANCING_CTA_HREF,
  },
  {
    id: 2,
    image: "https://images.unsplash.com/photo-1581091012933-6dc5ce5f532c?w=1920&q=85",
    alt: "Digital payment processing interface",
    badgeColor: "var(--accent-base)",
    ctaHref: FINANCING_CTA_HREF,
  },
  {
    id: 3,
    image: "https://images.unsplash.com/photo-1551288040-b9147c221ab3?w=1920&q=85",
    alt: "Warehouse and logistics operations",
    badgeColor: "var(--purple-base)",
    ctaHref: FINANCING_CTA_HREF,
  },
  {
    id: 4,
    image: "https://images.unsplash.com/photo-1519052537548-9b1eba2f6f4f?w=1920&q=85",
    alt: "Licensed financial institution branding",
    badgeColor: "var(--success)",
    ctaHref: FINANCING_CTA_HREF,
  },
];

const slideVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? "100%" : "-100%",
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (dir: number) => ({
    x: dir < 0 ? "100%" : "-100%",
    opacity: 0,
  }),
};

export function FinancingCarousel() {
  const { t } = useTranslation("homepage");

  const SLIDES: FinancingSlide[] = SLIDE_SKELETON.map((s) => {
    const num = s.id;
    return {
      ...s,
      title: t(`financingCarousel.slide${num}.title`),
      subtitle: t(`financingCarousel.slide${num}.subtitle`),
      badge: t(`financingCarousel.slide${num}.badge`),
      ctaText: t(`financingCarousel.slide${num}.ctaText`),
    };
  });
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);

  const next = useCallback(() => {
    setDirection(1);
    setCurrent((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prev = useCallback(() => {
    setDirection(-1);
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    const timer = setInterval(next, 6000);
    return () => clearInterval(timer);
  }, [next]);

  const slide = SLIDES[current];

  return (
    <div
      className="relative overflow-hidden rounded-2xl border will-change-transform"
      style={{
        borderColor: "rgba(var(--accent-base-rgb),0.25)",
        background: "linear-gradient(135deg, rgba(12,12,18,0.96) 0%, rgba(18,18,26,0.99) 100%)",
        backdropFilter: "none",
        WebkitBackdropFilter: "blur(16px)",
        boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5), 0 0 40px rgba(var(--accent-base-rgb),0.12)",
      }}
    >
      <AnimatePresence custom={direction} mode="wait">
        <motion.div
          key={current}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1] }}
          className="relative h-56 sm:h-64 md:h-72"
        >
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${slide.image})` }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/30" />
          <div className="absolute inset-0 flex flex-col md:flex-row items-center gap-4 md:gap-8 p-6 md:p-8">
            <div className="flex-1 text-center md:text-left space-y-3">
              <h3 className="text-xl md:text-2xl font-bold text-white leading-tight">{slide.title}</h3>
              <p className="text-sm text-white/60 max-w-md leading-relaxed">{slide.subtitle}</p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <a
                  href={slide.ctaHref}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[13px] font-semibold rounded-lg transition-all group"
                  style={{ backgroundColor: slide.badgeColor, color: "var(--surface)" }}
                >
                  {slide.ctaText}
                  <ExternalLink size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <button
        onClick={prev}
        className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/15 transition-all z-10"
        aria-label="Previous slide"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <button
        onClick={next}
        className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/15 transition-all z-10"
        aria-label="Next slide"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
        <div className="flex items-center gap-1">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                setDirection(i > current ? 1 : -1);
                setCurrent(i);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${i === current ? "w-6 bg-accent-base" : "w-1.5 bg-white/20 hover:bg-white/40"}`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
        <span className="text-[10px] font-mono text-white/30 tabular-nums">
          {String(current + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}

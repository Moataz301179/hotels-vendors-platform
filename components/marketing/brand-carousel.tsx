"use client";
import { useRef, type ReactNode } from "react";

/** Native scrolling keeps every card reachable by touch, keyboard and without JS. */
export function BrandCarousel({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  function move(direction: number) {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollBy({ left: direction * rtl * (el.clientWidth + 24), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <div className="brand-carousel">
    <div className="brand-carousel-controls"><span>{label}</span><button type="button" onClick={() => move(-1)} aria-label={`Previous ${label}`}>←</button><button type="button" onClick={() => move(1)} aria-label={`Next ${label}`}>→</button></div>
    <div ref={ref} className="brand-carousel-track" tabIndex={0} role="region" aria-label={label}>{children}</div>
  </div>;
}

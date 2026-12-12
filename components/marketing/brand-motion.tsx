"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
export function BrandMotion() {
  const pathname = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.setAttribute("data-entered", "true"); observer.unobserve(entry.target); } });
    }, { threshold: .08 });
    document.querySelectorAll('.brand-phone, .brand-carousel-track > *, [aria-labelledby="workspace-title"] li').forEach((el,i) => { (el as HTMLElement).style.setProperty('--enter-delay', `${(i % 5) * (el.tagName === 'LI' ? 60 : 70)}ms`); observer.observe(el); });
    return () => observer.disconnect();
  }, [pathname]);
  return null;
}

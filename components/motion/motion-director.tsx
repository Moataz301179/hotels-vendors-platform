'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const REVEAL_SELECTOR = 'section, [data-hv-reveal]';
const MAX_DELAY_STEPS = 4;
const REVEAL_STEP_MS = 24;

/**
 * One runtime for page and section transitions across the app.
 *
 * - Route navigations restart a short enter transition on [data-route-root]
 *   without re-mounting the persistent shell.
 * - Top-level sections reveal as they scroll into view, including sections
 *   that arrive after a loading boundary resolves.
 * - Reduced motion disables movement; content is visible immediately.
 * - No layout, colour, typography or markup of the page itself is changed.
 */
export function MotionDirector() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.querySelector<HTMLElement>('[data-route-root]');
    if (!root) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!reduceMotion) {
      root.classList.remove('hv-route-enter');
      // Restart the CSS animation on every pathname change.
      void root.offsetWidth;
      root.classList.add('hv-route-enter');
    }

    let observer: IntersectionObserver | null = null;
    if (!reduceMotion && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute('data-hv-reveal', 'visible');
          observer?.unobserve(entry.target);
        }
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    }

    let tagged = 0;
    const processSections = () => {
      const sections = Array.from(root.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)).filter(
        (element) => !element.closest('[data-hv-no-reveal]') && !element.parentElement?.closest('section'),
      );
      for (const section of sections) {
        if (section.hasAttribute('data-hv-reveal')) continue;
        section.setAttribute('data-hv-reveal', 'true');
        section.style.setProperty('--hv-reveal-delay', `${Math.min(tagged, MAX_DELAY_STEPS) * REVEAL_STEP_MS}ms`);
        tagged += 1;
        const top = section.getBoundingClientRect().top;
        if (reduceMotion || observer === null || top < window.innerHeight * 0.96) {
          section.setAttribute('data-hv-reveal', 'visible');
        } else {
          observer.observe(section);
        }
      }
    };

    if (!reduceMotion) root.classList.add('hv-motion-ready');
    processSections();

    // Page content can arrive after loading.tsx resolves; tag those sections too.
    const mutation = typeof MutationObserver === 'undefined' ? null : new MutationObserver(processSections);
    mutation?.observe(root, { childList: true, subtree: true });

    const fallback = window.setTimeout(() => {
      for (const section of root.querySelectorAll<HTMLElement>('[data-hv-reveal="true"]')) section.setAttribute('data-hv-reveal', 'visible');
      observer?.disconnect();
    }, 6000);

    return () => {
      window.clearTimeout(fallback);
      mutation?.disconnect();
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}

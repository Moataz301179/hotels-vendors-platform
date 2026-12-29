'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const REVEAL_SELECTOR = 'section, [data-hv-reveal]';
const MAX_DELAY_STEPS = 5;
const REVEAL_STEP_MS = 38;

/**
 * One runtime for page, section, scroll, cursor and media transitions.
 *
 * - Route navigations restart a short enter transition on [data-route-root]
 *   without re-mounting the persistent shell.
 * - Top-level sections reveal as they enter the viewport, including sections
 *   that arrive after a loading boundary resolves.
 * - A thin scroll-progress line shows reading position.
 * - Fine pointers get subtle magnetic buttons and media tilt/parallax.
 * - Reduced motion disables movement; content is visible immediately.
 * - No layout, colour, typography or markup of the page itself is changed.
 */
export function MotionDirector() {
  const pathname = usePathname();
  const progressRef = useRef<HTMLDivElement>(null);

  // Scroll-progress indicator (window scroll; workspace shell grows with content).
  useEffect(() => {
    const bar = progressRef.current;
    if (!bar) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.setProperty('--hv-scroll-progress', value.toFixed(4));
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Cursor interactions + media-showcase parallax (fine pointers only, reduced motion off).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduceMotion || !finePointer) return;

    let activeMagnetic: HTMLElement | null = null;
    let activeTilt: HTMLElement | null = null;
    let activeMedia: HTMLElement | null = null;
    let frame = 0;

    const reset = (element: HTMLElement | null, names: string[]) => {
      if (!element) return;
      for (const name of names) element.style.removeProperty(name);
    };
    const setMagnetic = (element: HTMLElement, x: number, y: number) => {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dx = Math.max(-4, Math.min(4, ((x - rect.left) / rect.width - 0.5) * 8));
      const dy = Math.max(-3, Math.min(3, ((y - rect.top) / rect.height - 0.5) * 6));
      element.style.setProperty('--hv-pull-x', `${dx.toFixed(2)}px`);
      element.style.setProperty('--hv-pull-y', `${dy.toFixed(2)}px`);
    };
    const setTilt = (element: HTMLElement, x: number, y: number) => {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const ry = Math.max(-1.6, Math.min(1.6, ((x - rect.left) / rect.width - 0.5) * 3.2));
      const rx = Math.max(-1.6, Math.min(1.6, ((y - rect.top) / rect.height - 0.5) * -3.2));
      element.style.setProperty('--hv-tilt-x', `${rx.toFixed(2)}deg`);
      element.style.setProperty('--hv-tilt-y', `${ry.toFixed(2)}deg`);
    };

    const onPointerMove = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const magnetic = target?.closest<HTMLElement>('.btn, [data-hv-magnetic], a[class*="cta"], button[class*="cta"], .tabs button, .arrows button, .mobile-release-actions a, .mobile-release-actions button') ?? null;
      if (magnetic !== activeMagnetic) {
        reset(activeMagnetic, ['--hv-pull-x', '--hv-pull-y']);
        activeMagnetic = magnetic;
      }
      if (magnetic) setMagnetic(magnetic, event.clientX, event.clientY);

      const tilt = target?.closest<HTMLElement>('[data-hv-tilt]') ?? null;
      if (tilt !== activeTilt) {
        reset(activeTilt, ['--hv-tilt-x', '--hv-tilt-y']);
        activeTilt = tilt;
      }
      if (tilt) setTilt(tilt, event.clientX, event.clientY);

      const media = target?.closest<HTMLElement>('[data-hv-media]') ?? null;
      if (media !== activeMedia) {
        reset(activeMedia, ['--hv-media-tilt-x', '--hv-media-tilt-y']);
        activeMedia = media;
      }
      if (media) {
        const rect = media.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const ry = Math.max(-2.4, Math.min(2.4, ((event.clientX - rect.left) / rect.width - 0.5) * 4.8));
          const rx = Math.max(-1.8, Math.min(1.8, ((event.clientY - rect.top) / rect.height - 0.5) * -3.6));
          media.style.setProperty('--hv-media-tilt-x', `${rx.toFixed(2)}deg`);
          media.style.setProperty('--hv-media-tilt-y', `${ry.toFixed(2)}deg`);
        }
      }
    };
    const onPointerLeave = () => {
      reset(activeMagnetic, ['--hv-pull-x', '--hv-pull-y']);
      reset(activeTilt, ['--hv-tilt-x', '--hv-tilt-y']);
      reset(activeMedia, ['--hv-media-tilt-x', '--hv-media-tilt-y']);
      activeMagnetic = activeTilt = activeMedia = null;
    };

    const updateMediaParallax = () => {
      frame = 0;
      const media = document.querySelectorAll<HTMLElement>('[data-hv-media-parallax], [data-hv-media]');
      for (const element of media) {
        const rect = element.getBoundingClientRect();
        const viewport = window.innerHeight || 1;
        const progress = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - viewport / 2) / (viewport / 2 + rect.height / 2)));
        element.style.setProperty('--hv-media-parallax', `${(progress * -12).toFixed(2)}px`);
      }
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateMediaParallax);
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    updateMediaParallax();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      onPointerLeave();
    };
  }, []);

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

  return <div className="hv-scroll-progress" aria-hidden="true" ref={progressRef} />;
}

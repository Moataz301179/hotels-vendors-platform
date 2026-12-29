'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const REVEAL_SELECTOR = 'section, [data-hv-reveal]';
const MAX_DELAY_STEPS = 5;
const REVEAL_STEP_MS = 38;
const MAGNET_SELECTOR = '.btn, [data-hv-magnetic], a[class*="cta"], button[class*="cta"], .tabs button, .arrows button, .mobile-release-actions a, .mobile-release-actions button';
const TILT_SELECTOR = '[data-hv-tilt], .app-shell a.card, .app-shell .ops-metric, [class*="productCard"]';
const RIPPLE_SELECTOR = '.btn, a[class*="cta"], button[class*="cta"], .ops-chip, .tabs button, .arrows button, .mobile-release-actions a, .mobile-release-actions button';

/**
 * One runtime for page, section, scroll, cursor and media transitions.
 *
 * - Route navigations restart a short enter transition on [data-route-root]
 *   without re-mounting the persistent shell.
 * - Top-level sections reveal as they enter the viewport, including sections
 *   that arrive after a loading boundary resolves.
 * - A scroll-progress line and a soft pointer aura give continuous feedback.
 * - Fine pointers get magnetic CTAs, card tilt, media tilt/parallax and click ripples.
 * - Reduced motion disables movement; content is visible immediately.
 * - No layout, colour, typography or markup of the page itself is changed.
 */
export function MotionDirector() {
  const pathname = usePathname();
  const progressRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);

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

  // Cursor aura + magnetic/tilt/media parallax + ripples (fine pointers only, reduced motion off).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduceMotion || !finePointer) return;

    const aura = auraRef.current;
    let activeMagnetic: HTMLElement | null = null;
    let activeTilt: HTMLElement | null = null;
    let activeMedia: HTMLElement | null = null;
    let frame = 0;
    let auraFrame = 0;
    let auraTargetX = window.innerWidth / 2;
    let auraTargetY = window.innerHeight / 2;
    let auraX = auraTargetX;
    let auraY = auraTargetY;

    const reset = (element: HTMLElement | null, names: string[]) => {
      if (!element) return;
      for (const name of names) element.style.removeProperty(name);
    };
    const setMagnetic = (element: HTMLElement, x: number, y: number) => {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dx = Math.max(-7, Math.min(7, ((x - rect.left) / rect.width - 0.5) * 14));
      const dy = Math.max(-5, Math.min(5, ((y - rect.top) / rect.height - 0.5) * 10));
      element.style.setProperty('--hv-pull-x', `${dx.toFixed(2)}px`);
      element.style.setProperty('--hv-pull-y', `${dy.toFixed(2)}px`);
    };
    const setTilt = (element: HTMLElement, x: number, y: number) => {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const ry = Math.max(-2.8, Math.min(2.8, ((x - rect.left) / rect.width - 0.5) * 5.6));
      const rx = Math.max(-2.2, Math.min(2.2, ((y - rect.top) / rect.height - 0.5) * -4.4));
      element.style.setProperty('--hv-tilt-x', `${rx.toFixed(2)}deg`);
      element.style.setProperty('--hv-tilt-y', `${ry.toFixed(2)}deg`);
    };

    const animateAura = () => {
      auraFrame = 0;
      if (!aura) return;
      auraX += (auraTargetX - auraX) * 0.18;
      auraY += (auraTargetY - auraY) * 0.18;
      aura.style.setProperty('--hv-cursor-x', `${auraX.toFixed(1)}px`);
      aura.style.setProperty('--hv-cursor-y', `${auraY.toFixed(1)}px`);
      if (Math.abs(auraTargetX - auraX) > 0.5 || Math.abs(auraTargetY - auraY) > 0.5) {
        auraFrame = window.requestAnimationFrame(animateAura);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      auraTargetX = event.clientX;
      auraTargetY = event.clientY;
      if (aura) {
        aura.dataset.active = 'true';
        if (!auraFrame) auraFrame = window.requestAnimationFrame(animateAura);
      }

      const target = event.target instanceof Element ? event.target : null;
      const magnetic = target?.closest<HTMLElement>(MAGNET_SELECTOR) ?? null;
      if (magnetic !== activeMagnetic) {
        reset(activeMagnetic, ['--hv-pull-x', '--hv-pull-y']);
        activeMagnetic = magnetic;
      }
      if (magnetic) setMagnetic(magnetic, event.clientX, event.clientY);

      const tilt = target?.closest<HTMLElement>(TILT_SELECTOR) ?? null;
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
          const ry = Math.max(-3.6, Math.min(3.6, ((event.clientX - rect.left) / rect.width - 0.5) * 7.2));
          const rx = Math.max(-2.6, Math.min(2.6, ((event.clientY - rect.top) / rect.height - 0.5) * -5.2));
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
      if (aura) aura.dataset.active = 'false';
    };

    const updateMediaParallax = () => {
      frame = 0;
      const media = document.querySelectorAll<HTMLElement>('[data-hv-media-parallax], [data-hv-media]');
      for (const element of media) {
        const rect = element.getBoundingClientRect();
        const viewport = window.innerHeight || 1;
        const progress = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - viewport / 2) / (viewport / 2 + rect.height / 2)));
        element.style.setProperty('--hv-media-parallax', `${(progress * -22).toFixed(2)}px`);
      }
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateMediaParallax);
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const host = target?.closest<HTMLElement>(RIPPLE_SELECTOR) ?? null;
      if (!host || host.matches(':disabled')) return;
      host.classList.add('hv-ripple-host');
      const rect = host.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const ripple = document.createElement('span');
      ripple.className = 'hv-ripple';
      ripple.setAttribute('aria-hidden', 'true');
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
      host.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 620);
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    updateMediaParallax();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      if (auraFrame) window.cancelAnimationFrame(auraFrame);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('pointerdown', onPointerDown);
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

  return (
    <>
      <div className="hv-scroll-progress" aria-hidden="true" ref={progressRef} />
      <div className="hv-cursor-aura" aria-hidden="true" ref={auraRef} data-active="false" />
    </>
  );
}

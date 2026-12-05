"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import styles from "./home-deck.module.css";

/**
 * The five-card deck: one sticky 100vh stage inside a 5 x 100vh track.
 *
 * As the reader scrolls the track the deck advances one card per 100vh. The card
 * on screen moves up and out while the next comes up from below at the same
 * speed, so it reads as one stack sliding up. Each card holds still for the
 * first and last 15 percent of its beat and moves through the middle 70. Only
 * the card stack moves: the stage, the page header and any indicator stay put.
 *
 * Under prefers-reduced-motion nothing pins and nothing transforms: the five
 * cards become five stacked sections in the same order.
 */
export function HomeDeck({
  cards,
  label,
}: {
  cards: ReactNode[];
  label?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0);
  const [active, setActive] = useState(0);
  const seen = useRef<Set<number>>(new Set([0]));
  const beats = Math.max(cards.length - 1, 1);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;

    let frame = 0;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const scrolled = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
      const raw = total > 0 ? scrolled / total : 0;
      const at = raw * beats;
      const index = Math.min(Math.floor(at), beats - 1 < 0 ? 0 : Math.max(beats - 1, 0));
      const frac = at - index;
      const HOLD = 0.15;
      let eased: number;
      if (frac <= HOLD) eased = 0;
      else if (frac >= 1 - HOLD) eased = 1;
      else eased = (frac - HOLD) / (1 - 2 * HOLD);
      const next = index + eased;
      setPos(next);
      const nearest = Math.round(next);
      setActive(nearest);
      if (!seen.current.has(nearest)) seen.current.add(nearest);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [beats]);

  return (
    <section className={styles.root} aria-label={label}>
      <div className={styles.track} ref={trackRef} style={{ height: `calc(${cards.length} * 100vh)` }}>
        <div className={styles.stage}>
          {cards.map((card, index) => (
            <div
              key={index}
              className={styles.card}
              data-active={index === active ? "true" : undefined}
              data-entered={seen.current.has(index) ? "true" : undefined}
              aria-hidden={index === active ? undefined : true}
              style={{ transform: `translate3d(0, ${(index - pos) * 100}%, 0)` }}
            >
              <div className={styles.frame}>{card}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

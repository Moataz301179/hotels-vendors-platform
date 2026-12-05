"use client";

/**
 * Section 6 of the homepage: the scroll shell for the purchase-record flow.
 *
 * The five states themselves live in home-record-flow.tsx, which is the single
 * source for that markup and its copy. This file owns only the mechanics: a
 * tall track, a sticky frame inside it, the scroll listener that turns scroll
 * position into progress, and the reduced-motion branch that renders the same
 * component statically instead of animating it.
 *
 * `progress` renders a fixed state without a scroll listener (tests, stills).
 */

import { useEffect, useRef, useState } from "react";
import { HomeRecordFlow, type Locale, type Media } from "./home-record-flow";
import styles from "./home-advantage-panels.module.css";

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function HomeAdvantagePanels({
  locale = "en",
  progress,
  media,
}: {
  locale?: Locale;
  progress?: number;
  media?: Media;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrolled, setScrolled] = useState(0);
  const [staticMode, setStaticMode] = useState(false);

  useEffect(() => {
    if (progress !== undefined) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStaticMode(true);
      return;
    }
    let frame = 0;
    const read = () => {
      frame = 0;
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      setScrolled(distance > 0 ? clamp01(-rect.top / distance) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [progress]);

  const p = progress !== undefined ? clamp01(progress) : scrolled;
  const sectionProps = {
    className: styles.root,
    dir: locale === "ar" ? ("rtl" as const) : ("ltr" as const),
    lang: locale,
    "aria-label": locale === "ar" ? "ما تحمله المنصة" : "What the record covers",
  };

  if (staticMode) {
    return (
      <section {...sectionProps} data-shell="static">
        <HomeRecordFlow locale={locale} staticMode media={media} />
      </section>
    );
  }

  return (
    <section {...sectionProps}>
      <div className={styles.track} ref={trackRef} data-progress={p.toFixed(3)}>
        <div className={styles.frame}>
          <HomeRecordFlow locale={locale} progress={p} media={media} />
        </div>
      </div>
    </section>
  );
}

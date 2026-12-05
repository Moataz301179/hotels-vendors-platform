"use client";

/**
 * Holds the solver cycle clip.
 *
 * The clip is the whole cycle, not one beat: the request going in, the
 * comparison across the suppliers that answer, the award, and the record it
 * leaves. There are two encodes per locale, one framed at 1440 and one at 390,
 * each with a poster frame of the finished record.
 *
 * The motion is the point of the clip, so a reader who asked for reduced motion
 * gets the poster frame in the same box at the same size instead of a playing
 * video, and nothing is downloaded to play for them.
 *
 * The video and the poster both carry key={size}. The size is decided after
 * mount, and a video element does not re-read its source children when they are
 * swapped: without the key it keeps playing the encode it loaded first, which on
 * a phone is the 1440 file cropped into a 390 box. The key remounts the element
 * when the size changes, so the source and the element always agree.
 */

import { useEffect, useState } from "react";
import styles from "./solver-cycle-video.module.css";

export type Locale = "en" | "ar";

const ALT: Record<Locale, string> = {
  en: "The solver cycle: the request going in, the comparison across suppliers, the award, and the record it leaves.",
  ar: "دورة المحرك: الطلب الداخل، والمقارنة بين الموردين، والترسية، والسجل الذي تتركه.",
};

export function SolverCycleVideo({
  locale = "en",
  basePath = "/media/solver-cycle",
  compact,
  alt,
}: {
  locale?: Locale;
  basePath?: string;
  compact?: boolean;
  alt?: string;
}) {
  const [narrow, setNarrow] = useState(Boolean(compact));
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const width = window.matchMedia("(max-width: 640px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setNarrow(width.matches);
      setReduced(motion.matches);
    };
    sync();
    width.addEventListener("change", sync);
    motion.addEventListener("change", sync);
    return () => {
      width.removeEventListener("change", sync);
      motion.removeEventListener("change", sync);
    };
  }, []);

  const size = narrow ? "390" : "1440";
  const stem = `${basePath}/solver-cycle-${locale}-${size}`;
  const label = alt ?? ALT[locale];

  if (reduced) {
    return (
      <figure className={styles.frame} data-size={size}>
        <img key={size} className={styles.media} src={`${stem}-poster.png`} alt={label} />
      </figure>
    );
  }

  return (
    <figure className={styles.frame} data-size={size}>
      <video
        key={size}
        className={styles.media}
        poster={`${stem}-poster.png`}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        disablePictureInPicture
        aria-label={label}
        role="img"
      >
        <source src={`${stem}.webm`} type="video/webm" />
        <source src={`${stem}.mp4`} type="video/mp4" />
      </video>
    </figure>
  );
}

export default SolverCycleVideo;

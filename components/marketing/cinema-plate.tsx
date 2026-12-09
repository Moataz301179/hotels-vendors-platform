"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import styles from "./cinema-plate.module.css";

/**
 * A photograph plate with a quiet cinema move: as a fine pointer travels
 * across the plate (and on to the next one), the image tilts a few degrees
 * in 3D and pans a few pixels inside its frame, like a camera drifting over
 * the scene. Touch input and reduced-motion preferences leave it still.
 */
export function CinemaPlate({
  src,
  alt = "",
  className,
  style,
  priority = false,
  sizes = "100vw",
  unoptimized = false,
  objectPosition,
}: {
  src: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  priority?: boolean;
  sizes?: string;
  unoptimized?: boolean;
  objectPosition?: string;
}) {
  const plateRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const reducedRef = useRef(false);

  useEffect(() => {
    reducedRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    const plate = plateRef.current;
    if (!plate || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            plate.dataset.seen = "1";
            io.disconnect();
          }
        }
      },
      { threshold: 0.15 },
    );
    io.observe(plate);
    return () => io.disconnect();
  }, []);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedRef.current) return;
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    const plate = plateRef.current;
    const img = imgRef.current;
    if (!plate || !img) return;
    const rect = plate.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    img.style.transform = `scale(1.03) rotateX(${(-py * 4).toFixed(2)}deg) rotateY(${(px * 5).toFixed(2)}deg) translate3d(${(-px * 10).toFixed(1)}px, ${(-py * 8).toFixed(1)}px, 0)`;
  };

  const onLeave = () => {
    if (imgRef.current) imgRef.current.style.transform = "scale(1.03)";
  };

  return (
    <div
      ref={plateRef}
      className={`${styles.plate} ${className ?? ""}`.trim()}
      style={style}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <Image ref={imgRef} src={src} alt={alt} fill priority={priority} sizes={sizes} unoptimized={unoptimized} className={styles.img} style={objectPosition ? { objectPosition } : undefined} />
    </div>
  );
}

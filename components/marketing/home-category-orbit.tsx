"use client";

import Image from "next/image";
import Link from "next/link";
import {
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ScrollHeading } from "./scroll-heading";
import { EditorialReveal } from "./motion-primitives";
import styles from "./home-category-orbit.module.css";

/* Hotel Supplies Categories — measured 3D orbital carousel.
   Rectangular cards (224x162): photography fills the top zone in full,
   the label sits in its own solid band below the image — text never
   overlays the picture. One shared angle MotionValue drives every card
   through useTransform (x/y ellipse, z depth, rotateY <= 16deg so every
   label stays upright). The ellipse is sized from the measured stage
   width, so cards never clip or collide at any viewport.
   Rotation eases to a stop when paused or while a card is active
   (hover/focus/click); the active card lifts in scale and z-index.
   Categories whose data carries no image reuse existing site pool
   photography already shipped with the homepage.
   All colour resolves through locked palette tokens. */

type Area = {
  code: string;
  shortTitle: string;
  subcategories: readonly string[];
  image: string;
  imageAlt: string;
};

const CARD_W = 274;
const CARD_H = 170; // rectangular overall (image zone + label band)
const RX_MAX = 490;
const RY_MAX = 334;
const RZ = 0;
const BASE_SPEED = 0.0075; // deg per ms (~48s per revolution), eased in/out

const POOL_FALLBACK: Record<string, { src: string; alt: string }> = {
  "03": { src: "/hero/source/kitchen-cold.jpeg", alt: "Commercial kitchen refrigeration" },
  "08": { src: "/poolside.jpg", alt: "Hotel pool deck with loungers" },
  "09": { src: "/hero/source/linen-store.jpeg", alt: "Hotel linen store with stacked towels and bed linen" },
  "10": { src: "/category-supplier-catalogue.png", alt: "Packaging and disposable supplies" },
};

function cardImage(area: Area): { src: string; alt: string } | null {
  if (area.image) return { src: area.image, alt: area.imageAlt || area.shortTitle };
  return POOL_FALLBACK[area.code] ?? null;
}

function CardFace({ area }: { area: Area }) {
  const img = cardImage(area);
  return (
    <>
      <span className={styles.media}>
        {img ? (
          <Image src={img.src} alt={img.alt} fill sizes="280px" className={styles.thumb} />
        ) : (
          <span className={styles.placeholder} aria-hidden="true">
            {area.code}
          </span>
        )}
      </span>
      <span className={styles.labelBar}>
        <span className={styles.code}>{area.code}</span>
        <span className={styles.name}>{area.shortTitle}</span>
      </span>
    </>
  );
}

type OrbitGeom = { rx: number; ry: number; cardW: number; cardH: number };

function OrbitCard({
  area,
  index,
  count,
  angle,
  geom,
  isActive,
  onActivate,
  onDeactivate,
}: {
  area: Area;
  index: number;
  count: number;
  angle: MotionValue<number>;
  geom: OrbitGeom;
  isActive: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
}) {
  const base = (index / count) * 360;
  const world = useTransform(angle, (a) => a + base);
  const rad = (a: number) => (a * Math.PI) / 180;

  const x = useTransform(world, (a) => Math.cos(rad(a)) * geom.rx - geom.cardW / 2);
  const y = useTransform(world, (a) => Math.sin(rad(a)) * geom.ry - geom.cardH / 2);
  const z = useTransform(world, (a) => Math.sin(rad(a)) * RZ);
  const rotateY = useTransform(world, (a) => -Math.cos(rad(a)) * 55);
  const rotateX = useTransform(world, () => 0);
  const opacity = useTransform(
    world,
    (a) => 0.78 + ((Math.sin(rad(a)) + 1) / 2) * 0.22,
  );

  const lift = useMotionValue(0);
  useEffect(() => {
    const controls = animate(lift, isActive ? 1 : 0, {
      duration: 0.35,
      ease: [0.16, 1, 0.3, 1],
    });
    return () => controls.stop();
  }, [isActive, lift]);

  const depthScale = useTransform(world, (a) => 0.97 + Math.sin(rad(a)) * 0.03);
  const scale = useTransform([depthScale, lift], ([d, h]) => (d as number) + (h as number) * 0.1);
  const zIndex = useTransform([world, lift], ([a, h]) =>
    Math.round(20 + Math.sin(rad(a as number)) * 18 + (h as number) * 80),
  );

  return (
    <motion.button
      type="button"
      className={`${styles.card} ${isActive ? styles.cardActive : ""}`}
      style={{
        width: geom.cardW,
        height: geom.cardH,
        x,
        y,
        z,
        rotateX,
        rotateY,
        scale,
        opacity,
        zIndex,
      }}
      onPointerEnter={onActivate}
      onPointerLeave={onDeactivate}
      onFocus={onActivate}
      onBlur={onDeactivate}
      onClick={onActivate}
      aria-label={`${area.code} ${area.shortTitle}: ${area.subcategories.join(", ")}`}
    >
      <CardFace area={area} />
    </motion.button>
  );
}

export function HomeCategoryOrbit({ areas }: { areas: readonly Area[] }) {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [stageW, setStageW] = useState(1180);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setStageW(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
    // Re-observe when crossing the narrow breakpoint (stage <-> grid swap).
  }, [stageW < 640]);

  // Fit the ellipse inside the measured stage: no clipping, no overlap
  // with the section edges at any viewport width.
  const s = Math.max(0.42, Math.min(1, stageW / 1180));
  const geom: OrbitGeom = {
    rx: RX_MAX * s,
    ry: RY_MAX * s,
    cardW: CARD_W * s,
    cardH: CARD_H * s,
  };
  const stageH = geom.ry * 2 + geom.cardH * 1.2 + 4 * s;

  const angle = useMotionValue(90); // start with a card front-centre
  const speedRef = useRef(reduce ? 0 : BASE_SPEED);

  useAnimationFrame((_, delta) => {
    const target = reduce || paused || activeId ? 0 : BASE_SPEED;
    speedRef.current += (target - speedRef.current) * 0.06;
    if (speedRef.current > 0.00001) {
      angle.set((angle.get() + speedRef.current * Math.min(delta, 50)) % 360);
    }
  });

  const count = areas.length;
  const narrow = stageW < 640;

  return (
    <section className={styles.root} aria-labelledby="cat-orbit-title">
      <EditorialReveal className={styles.head}>
        <ScrollHeading id="cat-orbit-title" className={styles.title} as="h2">
          Hotel supplies categories.
        </ScrollHeading>
        <p className={styles.lead}>
          Browse any product. Every supplier offer sits on the same list, with
          supplier identity masked until award.
        </p>
        <Link href="/catalog" className={styles.all}>
          Browse full catalogue →
        </Link>
      </EditorialReveal>

      {narrow ? (
        <div className={styles.grid} ref={stageRef}>
          {areas.map((area) => (
            <button
              key={area.code}
              type="button"
              className={styles.gridCard}
              aria-label={`${area.code} ${area.shortTitle}: ${area.subcategories.join(", ")}`}
            >
              <CardFace area={area} />
            </button>
          ))}
        </div>
      ) : (
        <div
          className={styles.stage}
          ref={stageRef}
          style={{ height: stageH, "--orbit-s": s } as CSSProperties}
        >
          <div className={styles.ring}>
            {areas.map((area, i) => (
              <OrbitCard
                key={area.code}
                area={area}
                index={i}
                count={count}
                angle={angle}
                geom={geom}
                isActive={activeId === area.code}
                onActivate={() => setActiveId(area.code)}
                onDeactivate={() => setActiveId(null)}
              />
            ))}
          </div>
        </div>
      )}

      {!reduce && !narrow ? (
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={paused}
          onClick={() => setPaused((v) => !v)}
        >
          {paused ? "RESUME ROTATION" : "PAUSE ROTATION"}
        </button>
      ) : null}
    </section>
  );
}

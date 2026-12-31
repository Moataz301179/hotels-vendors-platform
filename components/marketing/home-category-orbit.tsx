"use client";

import Image from "next/image";
import Link from "next/link";
import { ScrollHeading } from "./scroll-heading";
import { EditorialReveal } from "./motion-primitives";
import styles from "./home-category-orbit.module.css";

/* Hotel supplies categories — editorial mosaic.
   The previous 3D carousel rotated cards through an empty stage; the owner
   rejected it. This is a static, full-bleed mosaic: every tile carries real
   photography, the label sits in a solid band beneath it, and there is no
   empty ground. No fabricated prices, stock or supplier claims appear. */

type Area = {
  code: string;
  shortTitle: string;
  subcategories: readonly string[];
  image: string;
  imageAlt: string;
};

const POOL_FALLBACK: Record<string, { src: string; alt: string }> = {
  "03": { src: "/hero/source/kitchen-cold.jpeg", alt: "Commercial kitchen refrigeration" },
  "08": { src: "/poolside.jpg", alt: "Hotel pool deck with loungers" },
  "09": { src: "/hero/source/linen-store.jpeg", alt: "Hotel linen store with stacked towels and bed linen" },
  "10": { src: "/category-supplier-catalogue.png", alt: "Packaging and disposable supplies" },
};

/* Deliberate crop anchors: portrait plates carry their subject in the
   upper-middle band, so the tile crop keeps heads and product tops in frame
   instead of decapitating them at dead centre. */
const FOCUS: Record<string, string> = {
  "/hero/source/kitchen-cold.jpeg": "50% 48%",
  "/poolside.jpg": "50% 42%",
  "/hero/source/linen-store.jpeg": "50% 44%",
  "/category-supplier-catalogue.png": "50% 42%",
  "/hero/source/kitchen-brigade.jpg": "50% 46%",
  "/category-guest-supplies.webp": "50% 44%",
  "/category-engineering-ffe.webp": "50% 46%",
  "/category-furniture-fixtures-v2.jpg": "50% 46%",
};

function cardImage(area: Area): { src: string; alt: string } | null {
  if (area.image) return { src: area.image, alt: area.imageAlt || area.shortTitle };
  return POOL_FALLBACK[area.code] ?? null;
}

function Tile({ area, feature }: { area: Area; feature?: boolean }) {
  const img = cardImage(area);
  return (
    <Link
      href="/catalog"
      className={`${styles.tile} ${feature ? styles.feature : ""}`}
      aria-label={`${area.shortTitle}: ${area.subcategories.join(", ")}`}
    >
      <span className={styles.media}>
        {img ? (
          <Image
            src={img.src}
            alt={img.alt}
            fill
            sizes={feature ? "(max-width: 860px) 100vw, 50vw" : "(max-width: 860px) 50vw, 25vw"}
            className={styles.thumb}
            style={{ objectPosition: FOCUS[img.src] ?? "50% 45%" }}
          />
        ) : null}
      </span>
      <span className={styles.labelBar}>
        <span className={styles.code}>{area.code}</span>
        <span className={styles.name}>{area.shortTitle}</span>
        <span className={styles.subs}>{area.subcategories.slice(0, 3).join(" · ")}</span>
      </span>
    </Link>
  );
}

export function HomeCategoryOrbit({ areas }: { areas: readonly Area[] }) {
  const feature = areas[0];
  const rest = areas.slice(1);

  return (
    <section className={styles.root} aria-labelledby="cat-orbit-title">
      <EditorialReveal className={styles.head}>
        <ScrollHeading id="cat-orbit-title" className={styles.title} as="h2">
          Hotel supplies categories.
        </ScrollHeading>
        <p className={styles.lead}>
          Browse the categories hotels reorder every week. Supplier identity stays
          masked until award, and no price is published in public.
        </p>
        <Link href="/catalog" className={styles.all}>
          Browse full catalogue →
        </Link>
      </EditorialReveal>

      <div className={styles.mosaic}>
        {feature ? <Tile area={feature} feature /> : null}
        <div className={styles.secondary}>
          {rest.map((area) => (
            <Tile key={area.code} area={area} />
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "@/lib/motion/use-reduced-motion";
import styles from "./category-3d-orbit.module.css";

/* CATEGORY RAIL — interactive category showcase.
   The previous scroll-driven orbit read a Framer Motion MotionValue with
   Number(rotation), producing NaNdeg, so cards never positioned and the
   section rendered as an empty black void. Replaced with a deterministic,
   responsive, keyboard-accessible card rail. Reduced-motion honoured. */

type Category = { code: string; label: string; icon: string };

export function Category3DOrbit({ categories }: { categories: readonly Category[] }) {
  const reduceMotion = useReducedMotion();

  return (
    <section className={styles.root} aria-labelledby="category-rail-title">
      <div className={styles.head}>
        <p className={styles.eyebrow}>CATALOGUE COVERAGE</p>
        <h2 id="category-rail-title">Every supply category, one controlled list.</h2>
        <p className={styles.lead}>
          Eleven operating areas across food, housekeeping, engineering and capital equipment,
          drawn from the same verified catalogue.
        </p>
      </div>

      <div className={styles.grid} data-reduced={reduceMotion ? "1" : "0"}>
        {categories.map((cat) => (
          <Link
            key={cat.code}
            href="/catalog"
            className={styles.card}
            aria-label={`Browse ${cat.label}`}
          >
            <span className={styles.num} aria-hidden="true">{cat.code}</span>
            <span className={styles.iconBox}>
              <Image src={cat.icon} alt="" width={40} height={40} className={styles.icon} />
            </span>
            <span className={styles.label}>{cat.label}</span>
            <span className={styles.arrow} aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

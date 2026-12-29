import Image from "next/image";
import styles from "./hovin-page.module.css";

/**
 * Real captures from the built HOVIN iOS app (owner direction 2026-12-29).
 * No HTML phone UI is drawn here: each bezel only holds a screenshot image.
 * Captured from the HOVIN review build with sample data.
 */
const SHOTS = [
  {
    src: "/brand/hovin/screens/hotel-home.jpg",
    alt: "HOVIN hotel home screen showing a ready delivery for PO-1042",
    main: false,
  },
  {
    src: "/brand/hovin/screens/receive.jpg",
    alt: "HOVIN receiving screen recording received and accepted quantities",
    main: true,
  },
  {
    src: "/brand/hovin/screens/orders.jpg",
    alt: "HOVIN orders screen showing PO-1042 in transit",
    main: false,
  },
] as const;

export function HovinHeroShots() {
  return (
    <figure style={{ margin: 0 }}>
      <div className={styles.heroShots}>
        {SHOTS.map((shot) => (
          <div
            key={shot.src}
            className={`${styles.bezel} ${shot.main ? styles.bezelMain : styles.bezelSide}`}
          >
            <Image
              src={shot.src}
              alt={shot.alt}
              width={600}
              height={1304}
              priority={shot.main}
              sizes="(max-width: 680px) 32vw, 200px"
              className={styles.screen}
            />
          </div>
        ))}
      </div>
      <figcaption className={styles.caption}>
        Captured from the HOVIN iOS app (sample data): hotel home, receiving and orders.
      </figcaption>
    </figure>
  );
}

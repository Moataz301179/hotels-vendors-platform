import styles from "./hovin-page.module.css";
import { ApplePhone } from "./hovin-tour";

/**
 * Real captures from the built HOVIN iOS app (owner direction 2026-12-29),
 * placed in Apple iPhone device frames. No HTML phone UI is drawn here: each
 * frame only holds a screenshot image, captured with sample data.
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
          <ApplePhone
            key={shot.src}
            src={shot.src}
            alt={shot.alt}
            sizes="(max-width: 680px) 32vw, 196px"
            priority={shot.main}
            className={`${styles.heroDevice} ${shot.main ? styles.heroDeviceMain : styles.heroDeviceSide}`}
          />
        ))}
      </div>
      <figcaption className={styles.caption}>
        Captured from the HOVIN iOS app (sample data): hotel home, receiving and orders.
      </figcaption>
    </figure>
  );
}

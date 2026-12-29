"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import styles from "./hovin-page.module.css";

/**
 * Split-screen HOVIN tour (owner direction 2026-12-29).
 *
 * Each card carries the real capture of that app screen — no text-only cards.
 * Cards fade and lift into place while scrolling; the card that crosses the
 * middle of the viewport (or is clicked) becomes active, and the Apple iPhone
 * frame beside it springs to the matching screen.
 */

type IconName = "hotel" | "receiving" | "orders" | "catalog" | "supplier";

type TourScreen = {
  code: string;
  tab: string;
  icon: IconName;
  short: string;
  eyebrow: string;
  title: string;
  detail: string;
  facts: string[];
  shot: string;
  alt: string;
};

const SCREENS: TourScreen[] = [
  {
    code: "01",
    tab: "Hotel",
    icon: "hotel",
    short: "Work that is ready for the signed-in hotel account.",
    eyebrow: "Hotel workspace",
    title: "The hotel view shows work that is ready.",
    detail:
      "Assigned deliveries, recorded responses and open actions, scoped to the signed-in hotel account and the organisation it belongs to.",
    facts: ["Signed-in account and role shown", "Only this organisation's actions", "Private terms stay on the desk"],
    shot: "/brand/hovin/screens/hotel-home.jpg",
    alt: "HOVIN hotel home screen captured on iPhone",
  },
  {
    code: "02",
    tab: "Receiving",
    icon: "receiving",
    short: "Record quantities, acceptance and evidence at the dock.",
    eyebrow: "Receiving",
    title: "Record what arrived against the order.",
    detail:
      "Quantities, accepted units, batch and expiry notes and a receipt photo all attach to the same procurement record.",
    facts: ["Received and accepted quantities", "Batch, expiry and rejection notes", "Receipt photo evidence"],
    shot: "/brand/hovin/screens/receive.jpg",
    alt: "HOVIN receiving screen captured on iPhone",
  },
  {
    code: "03",
    tab: "Orders",
    icon: "orders",
    short: "Every order on the account with its live status.",
    eyebrow: "Orders",
    title: "Follow each order to the dock.",
    detail:
      "The order list stays honest about what it knows: a supplier is named only once an invoice exists against the record.",
    facts: ["Live order status", "Supplier named after invoice only", "Same record across desk and phone"],
    shot: "/brand/hovin/screens/orders.jpg",
    alt: "HOVIN orders screen captured on iPhone",
  },
  {
    code: "04",
    tab: "Catalogue",
    icon: "catalog",
    short: "Request a quote without naming a supplier.",
    eyebrow: "Hospitality catalogue",
    title: "Request a quote, not a supplier.",
    detail:
      "Hotel buyers browse the hospitality catalogue and request a quote; supplier identity and binding offers stay off the phone until an invoice exists.",
    facts: ["Hospitality categories", "Quantity first", "Supplier identity withheld before invoice"],
    shot: "/brand/hovin/screens/catalog.jpg",
    alt: "HOVIN catalogue screen captured on iPhone",
  },
  {
    code: "05",
    tab: "Supplier",
    icon: "supplier",
    short: "Requests granted to the supplier, in one handoff.",
    eyebrow: "Supplier workspace",
    title: "Supplier work, in one handoff.",
    detail:
      "The supplier phone answers requests granted to that supplier and shows the quantities to prepare; catalogue editing stays on the desk.",
    facts: ["Granted requests only", "Quantities to prepare", "No other supplier's terms"],
    shot: "/brand/hovin/screens/supplier-home.jpg",
    alt: "HOVIN supplier home screen captured on iPhone",
  },
];

const SPRING = { type: "spring" as const, stiffness: 380, damping: 32, mass: 0.9 };
const TAP = { type: "spring" as const, stiffness: 520, damping: 30 };

/** Direction-aware slide for the phone screen and its copy. */
const slideVariants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 42, scale: 0.96 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -34, scale: 0.97 }),
};

function TourIcon({ name }: { name: IconName }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (name === "hotel") {
    return (
      <svg {...common}>
        <path d="M4 20V6.5L12 3l8 3.5V20" />
        <path d="M2 20h20" />
        <path d="M9 20v-4h6v4" />
        <path d="M8 9h2M14 9h2M8 12.5h2M14 12.5h2" />
      </svg>
    );
  }
  if (name === "receiving") {
    return (
      <svg {...common}>
        <path d="M5 4h14v16H5z" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </svg>
    );
  }
  if (name === "orders") {
    return (
      <svg {...common}>
        <path d="M7 4h10l2 3v13H5V7z" />
        <path d="M9 11h6M9 15h4" />
      </svg>
    );
  }
  if (name === "catalog") {
    return (
      <svg {...common}>
        <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M3 7h11v9H3z" />
      <path d="M14 10h4l3 3v3h-7z" />
      <circle cx="7" cy="18" r="1.8" />
      <circle cx="17" cy="18" r="1.8" />
    </svg>
  );
}

/** Apple iPhone frame drawn in CSS around a real HOVIN capture. */
export function ApplePhone({
  src,
  alt,
  sizes,
  priority = false,
  className = "",
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`${styles.device} ${className}`}>
      <span className={styles.deviceLeftButton} aria-hidden="true" />
      <span className={styles.deviceRightButton} aria-hidden="true" />
      <div className={styles.deviceScreen}>
        <span className={styles.deviceIsland} aria-hidden="true" />
        <Image
          src={src}
          alt={alt}
          width={600}
          height={1304}
          sizes={sizes}
          priority={priority}
          className={styles.deviceShot}
        />
      </div>
    </div>
  );
}

function TourCard({
  screen,
  index,
  active,
  onSelect,
  onKeyDown,
  id,
  reduceMotion,
}: {
  screen: TourScreen;
  index: number;
  active: boolean;
  onSelect: (index: number) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, index: number) => void;
  id: string;
  reduceMotion: boolean | null;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  // The card crossing the middle band of the viewport becomes the active one,
  // so scrolling down the list plays the matching phone screen (owner
  // direction 2026-12-29).
  const inView = useInView(ref, { margin: "-42% 0px -42% 0px" });

  useEffect(() => {
    if (inView) onSelect(index);
  }, [inView, index, onSelect]);

  return (
    <motion.button
      ref={ref}
      id={`${id}-tab-${index}`}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={`${id}-panel`}
      tabIndex={active ? 0 : -1}
      className={`${styles.option} ${active ? styles.optionActive : ""}`}
      onClick={() => onSelect(index)}
      onKeyDown={(event) => onKeyDown(event, index)}
      initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-8%" }}
      whileTap={reduceMotion ? undefined : { scale: 0.975 }}
      transition={reduceMotion ? { duration: 0 } : SPRING}
    >
      {active ? (
        <motion.span
          layoutId={`${id}-highlight`}
          className={styles.optionHighlight}
          transition={reduceMotion ? { duration: 0 } : SPRING}
        />
      ) : null}
      <span className={styles.optionThumb}>
        <span className={styles.device}>
          <span className={styles.deviceScreen}>
            <Image
              src={screen.shot}
              alt=""
              width={600}
              height={1304}
              sizes="92px"
              className={styles.deviceShot}
            />
          </span>
        </span>
      </span>
      <span className={styles.optionBody}>
        <span className={styles.optionMeta}>
          <span className={styles.optionIndex}>{screen.code}</span>
          <span className={styles.optionIcon}>
            <TourIcon name={screen.icon} />
          </span>
        </span>
        <span className={styles.optionTitle}>{screen.tab}</span>
        <span className={styles.optionCopy}>{screen.short}</span>
      </span>
    </motion.button>
  );
}

export function HovinTour() {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);
  const id = useId();
  const reduceMotion = useReducedMotion();
  const screen = SCREENS[active];

  // Clicking or scrolling to a card slides the phone to that screen in the
  // direction of travel (owner direction 2026-12-29).
  const select = useCallback((next: number) => {
    setActive((prev) => {
      if (prev === next) return prev;
      setDirection(next > prev ? 1 : -1);
      return next;
    });
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % SCREENS.length;
    if (event.key === "ArrowLeft") next = (index - 1 + SCREENS.length) % SCREENS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = SCREENS.length - 1;
    select(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  }

  return (
    <section className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={styles.shell}>
        <header className={styles.sectionHead}>
          <div>
            <p className={styles.eyebrow}>HOVIN on the phone</p>
            <h2 id={`${id}-title`}>Five product views. One network.</h2>
          </div>
          <p>
            Scroll the cards or tap one: the iPhone shows that view from the built HOVIN app. Every screen is a real
            capture, not a drawing.
          </p>
        </header>

        <div className={styles.tourGrid}>
          <div className={styles.options} role="tablist" aria-label="HOVIN app views">
            {SCREENS.map((item, index) => (
              <TourCard
                key={item.code}
                screen={item}
                index={index}
                active={active === index}
                onSelect={select}
                onKeyDown={handleKeyDown}
                id={id}
                reduceMotion={reduceMotion}
              />
            ))}
          </div>

          <div
            id={`${id}-panel`}
            className={styles.panel}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${active}`}
            aria-live="polite"
          >
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={screen.code}
                className={styles.panelShot}
                custom={direction}
                variants={reduceMotion ? undefined : slideVariants}
                initial={reduceMotion ? false : "enter"}
                animate={reduceMotion ? { opacity: 1 } : "center"}
                exit={reduceMotion ? undefined : "exit"}
                transition={reduceMotion ? { duration: 0 } : SPRING}
              >
                <ApplePhone
                  src={screen.shot}
                  alt={screen.alt}
                  sizes="(max-width: 680px) 104px, 236px"
                  className={styles.panelDevice}
                />
              </motion.div>
            </AnimatePresence>

            <div className={styles.panelCopy}>
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.div
                  key={screen.code}
                  style={{ display: "grid", gap: 8 }}
                  custom={direction}
                  variants={reduceMotion ? undefined : slideVariants}
                  initial={reduceMotion ? false : "enter"}
                  animate={reduceMotion ? { opacity: 1 } : "center"}
                  exit={reduceMotion ? undefined : "exit"}
                  transition={reduceMotion ? { duration: 0 } : SPRING}
                >
                  <p className={styles.panelEyebrow}>{`${screen.code} · ${screen.eyebrow}`}</p>
                  <h3>{screen.title}</h3>
                  <p>{screen.detail}</p>
                  <ul className={styles.facts}>
                    {screen.facts.map((fact) => (
                      <li key={fact}>{fact}</li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

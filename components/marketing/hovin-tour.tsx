"use client";

import Image from "next/image";
import { useId, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import styles from "./hovin-page.module.css";

/**
 * Split-screen HOVIN tour (owner direction 2026-12-29).
 *
 * Medium widget cards in the HOVIN app palette select a real capture from the
 * built iOS app. Selection responds on press, the active card highlight and
 * the detail panel move with springs (interruptible, never locked), and
 * Reduce Motion swaps panels without travel.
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

function TourIcon({ name }: { name: IconName }) {
  const common = {
    width: 20,
    height: 20,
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

export function HovinTour() {
  const [active, setActive] = useState(0);
  const id = useId();
  const reduceMotion = useReducedMotion();
  const screen = SCREENS[active];

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % SCREENS.length;
    if (event.key === "ArrowLeft") next = (index - 1 + SCREENS.length) % SCREENS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = SCREENS.length - 1;
    setActive(next);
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
            Pick a card to open that view in the built app. Every screen below is a capture from the HOVIN iOS app,
            not a drawing.
          </p>
        </header>

        <div className={styles.tourGrid}>
          <div className={styles.options} role="tablist" aria-label="HOVIN app views">
            {SCREENS.map((item, index) => {
              const selected = active === index;
              return (
                <motion.button
                  id={`${id}-tab-${index}`}
                  key={item.code}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${id}-panel`}
                  tabIndex={selected ? 0 : -1}
                  className={`${styles.option} ${selected ? styles.optionActive : ""}`}
                  onClick={() => setActive(index)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  transition={TAP}
                >
                  {selected ? (
                    <motion.span
                      layoutId={`${id}-highlight`}
                      className={styles.optionHighlight}
                      transition={reduceMotion ? { duration: 0 } : SPRING}
                    />
                  ) : null}
                  <span className={styles.optionMeta}>
                    <span className={styles.optionIndex}>{item.code}</span>
                    <span className={styles.optionIcon}>
                      <TourIcon name={item.icon} />
                    </span>
                  </span>
                  <span className={styles.optionTitle}>{item.tab}</span>
                  <span className={styles.optionCopy}>{item.short}</span>
                </motion.button>
              );
            })}
          </div>

          <div
            id={`${id}-panel`}
            className={styles.panel}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${active}`}
            aria-live="polite"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={screen.code}
                className={styles.panelShot}
                initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -12, scale: 0.985 }}
                transition={reduceMotion ? { duration: 0 } : SPRING}
              >
                <div className={styles.panelBezel}>
                  <Image
                    src={screen.shot}
                    alt={screen.alt}
                    width={600}
                    height={1304}
                    sizes="(max-width: 680px) 70vw, 184px"
                    className={styles.screen}
                  />
                </div>
              </motion.div>
            </AnimatePresence>

            <div className={styles.panelCopy}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={screen.code}
                  style={{ display: "grid", gap: 10 }}
                  initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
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

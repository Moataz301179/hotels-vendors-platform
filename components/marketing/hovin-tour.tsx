"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import styles from "./hovin-page.module.css";

/**
 * HOVIN screen tour (owner direction 2026-12-31):
 *  - the six captures are real screens from the built HOVIN app, in app order:
 *    Catalogue → Orders → Hotel home → Receive → Supplier → Account;
 *  - a dark stage panel shows the active screen on the phone beside its copy;
 *  - the capture cards ride a horizontal scroll-snap rail under the stage —
 *    scrolling the rail, tapping a card or using the arrows all move the phone.
 */

type IconName = "catalog" | "orders" | "hotel" | "receiving" | "supplier" | "account";

type TourScreen = {
  code: string;
  label: string;
  icon: IconName;
  short: string;
  title: string;
  detail: string;
  facts: string[];
  shot: string;
  alt: string;
};

const SCREENS: TourScreen[] = [
  {
    code: "01",
    label: "Catalogue",
    icon: "catalog",
    short: "Request from the hotel catalogue. No supplier is named.",
    title: "The hotel builds the request from the catalogue.",
    detail:
      "Buyers search the hotel catalogue — dry store, housekeeping, guest amenities — and set the quantity. Every item is listed with no supplier name attached.",
    facts: ["Hospitality categories only", "Quantity set on the phone", "No supplier named on the item"],
    shot: "/brand/hovin/screens/catalog.jpg",
    alt: "HOVIN catalogue screen on iPhone listing Jasmine rice 5kg, a bath towel and a guest amenities kit with no supplier named",
  },
  {
    code: "02",
    label: "Orders",
    icon: "orders",
    short: "Every order with its live status.",
    title: "Every order on the account, with its live status.",
    detail:
      "PO-1042 sits in transit and PO-1008 is delivered. A supplier's name appears only because an invoice exists against the record.",
    facts: ["PO-1042 in transit", "Supplier named after invoice", "Same record on desk and phone"],
    shot: "/brand/hovin/screens/orders.jpg",
    alt: "HOVIN orders screen on iPhone showing PO-1042 in transit and PO-1008 delivered",
  },
  {
    code: "03",
    label: "Hotel home",
    icon: "hotel",
    short: "Inbound deliveries, recorded responses, open actions.",
    title: "Receiving starts at the point of delivery.",
    detail:
      "The hotel account opens on inbound deliveries, recorded responses and open actions. It checks the delivery against the order; it does not place the order.",
    facts: ["Inbound deliveries listed", "Recorded responses counted", "Open actions for this account"],
    shot: "/brand/hovin/screens/hotel-home.jpg",
    alt: "HOVIN hotel home screen on iPhone for the North Wing account showing inbound deliveries and open actions",
  },
  {
    code: "04",
    label: "Receive",
    icon: "receiving",
    short: "Counts, batch, expiry and a receipt photo.",
    title: "The dock records what arrived against the order.",
    detail:
      "Jasmine rice 5kg: still to receive, received and accepted counts, batch and expiry notes, a rejection reason and a receipt photo — all on the same record.",
    facts: ["Still to receive vs accepted", "Batch and expiry notes", "Receipt photo attaches here"],
    shot: "/brand/hovin/screens/receive.jpg",
    alt: "HOVIN receiving screen on iPhone showing received and accepted quantities for Jasmine rice 5kg",
  },
  {
    code: "05",
    label: "Supplier",
    icon: "supplier",
    short: "Granted requests and the quantities to answer.",
    title: "The supplier answers the granted request.",
    detail:
      "Delta Produce sees only requests granted to it: inbound deliveries, recorded responses and the open action to answer — Jasmine rice 5kg, quantity 40.",
    facts: ["Granted requests only", "Quantities to answer", "No other supplier's terms"],
    shot: "/brand/hovin/screens/supplier-home.jpg",
    alt: "HOVIN supplier home screen on iPhone for Delta Produce showing a granted request",
  },
  {
    code: "06",
    label: "Account",
    icon: "account",
    short: "The role on this account and what the phone may do.",
    title: "Each account sees only the work its role allows.",
    detail:
      "This account is a RECEIVING_CLERK for North Wing: browse the catalogue, compare responses, follow orders, receive and inspect deliveries, track assigned deliveries, show the delivery code, receive activity alerts. Approval stays with other roles.",
    facts: ["Role printed on the account", "Only permitted actions listed", "Approval belongs to other roles"],
    shot: "/brand/hovin/screens/account.jpg",
    alt: "HOVIN account screen on iPhone showing the RECEIVING_CLERK role and its permitted actions",
  },
];

const SPRING = { type: "spring" as const, stiffness: 380, damping: 32, mass: 0.9 };

/** Direction-aware slide for the phone screen and its copy. */
const slideVariants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 42, scale: 0.96 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -34, scale: 0.97 }),
};

function TourIcon({ name }: { name: IconName }) {
  const props = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  } as const;
  if (name === "hotel") {
    return (
      <svg {...props} aria-hidden="true">
        <path d="M4 20V6.5L12 3l8 3.5V20" />
        <path d="M2 20h20" />
        <path d="M9 20v-4h6v4" />
        <path d="M8 9h2M14 9h2M8 12.5h2M14 12.5h2" />
      </svg>
    );
  }
  if (name === "receiving") {
    return (
      <svg {...props} aria-hidden="true">
        <path d="M5 4h14v16H5z" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </svg>
    );
  }
  if (name === "orders") {
    return (
      <svg {...props} aria-hidden="true">
        <path d="M7 4h10l2 3v13H5V7z" />
        <path d="M9 11h6M9 15h4" />
      </svg>
    );
  }
  if (name === "catalog") {
    return (
      <svg {...props} aria-hidden="true">
        <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
      </svg>
    );
  }
  if (name === "account") {
    return (
      <svg {...props} aria-hidden="true">
        <circle cx="12" cy="8" r="3.6" />
        <path d="M4.5 20c1.4-3.6 4.2-5 7.5-5s6.1 1.4 7.5 5" />
      </svg>
    );
  }
  return (
    <svg {...props} aria-hidden="true">
      <path d="M3 7h11v9H3z" />
      <path d="M14 10h4l3 3v3h-7z" />
      <circle cx="7" cy="18" r="1.8" />
      <circle cx="17" cy="18" r="1.8" />
    </svg>
  );
}

/** Apple iPhone frame drawn in CSS around a real HOVIN capture (kept). */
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

export function HovinTour() {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);
  const id = useId();
  const reduce = useReducedMotion();
  const railRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const screen = SCREENS[active];

  const select = useCallback((next: number) => {
    setActive((prev) => {
      if (prev === next) return prev;
      setDirection(next > prev ? 1 : -1);
      return next;
    });
  }, []);

  // Scrolling the rail selects the card nearest the rail's centre.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const railRect = rail.getBoundingClientRect();
        const centre = railRect.left + railRect.width / 2;
        let best = 0;
        let bestDistance = Number.POSITIVE_INFINITY;
        tabRefs.current.forEach((tab, index) => {
          if (!tab) return;
          const rect = tab.getBoundingClientRect();
          const distance = Math.abs(rect.left + rect.width / 2 - centre);
          if (distance < bestDistance) {
            bestDistance = distance;
            best = index;
          }
        });
        setActive((prev) => (prev === best ? prev : (setDirection(best > prev ? 1 : -1), best)));
      });
    };
    rail.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      rail.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const scrollTabIntoView = (index: number) => {
    tabRefs.current[index]?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  };

  const onSelect = (index: number) => {
    select(index);
    scrollTabIntoView(index);
  };

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % SCREENS.length;
    if (event.key === "ArrowLeft") next = (index - 1 + SCREENS.length) % SCREENS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = SCREENS.length - 1;
    onSelect(next);
    tabRefs.current[next]?.focus();
  }

  const nudge = (step: number) => {
    const next = (active + step + SCREENS.length) % SCREENS.length;
    onSelect(next);
  };

  return (
    <section className={`${styles.section} ${styles.tourBand}`} aria-labelledby={`${id}-title`}>
      <div className={styles.shell}>
        <header className={styles.tourHead}>
          <div>
            <p className={styles.label}>HOVIN on the phone</p>
            <h2 id={`${id}-title`}>Six real screens. One record.</h2>
          </div>
          <p>
            Scroll the cards sideways or tap one: the phone beside them follows the
            screen you pick. Every screen is a real capture of the built HOVIN app.
          </p>
        </header>

        <div className={styles.tourStage}>
          <div className={styles.tourStageDevice}>
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={screen.code}
                custom={direction}
                variants={reduce ? undefined : slideVariants}
                initial={reduce ? false : "enter"}
                animate={reduce ? { opacity: 1 } : "center"}
                exit={reduce ? undefined : "exit"}
                transition={reduce ? { duration: 0 } : SPRING}
              >
                <ApplePhone
                  src={screen.shot}
                  alt={screen.alt}
                  sizes="(max-width: 1020px) 200px, 272px"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className={styles.tourStageCopy}>
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={screen.code}
                custom={direction}
                variants={reduce ? undefined : slideVariants}
                initial={reduce ? false : "enter"}
                animate={reduce ? { opacity: 1 } : "center"}
                exit={reduce ? undefined : "exit"}
                transition={reduce ? { duration: 0 } : SPRING}
              >
                <p className={styles.stageCount}>
                  {screen.code} / {String(SCREENS.length).padStart(2, "0")} · {screen.label}
                </p>
                <h3>{screen.title}</h3>
                <p>{screen.detail}</p>
                <ul className={styles.facts}>
                  {screen.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>

            <div className={styles.tourControls}>
              <p className={styles.tourHint}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M3 12h18M15 6l6 6-6 6" />
                </svg>
                Scroll the cards or tap one
              </p>
              <div className={styles.tourNav}>
                <button
                  type="button"
                  className={styles.railBtn}
                  onClick={() => nudge(-1)}
                  aria-label="Previous screen"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <span className={styles.tourCount} aria-live="polite">
                  {String(active + 1).padStart(2, "0")} / {String(SCREENS.length).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  className={styles.railBtn}
                  onClick={() => nudge(1)}
                  aria-label="Next screen"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            <div className={styles.tourProgress} aria-hidden="true">
              {SCREENS.map((item, index) => (
                <span key={item.code} data-on={index === active ? "1" : "0"} />
              ))}
            </div>
          </div>
        </div>

        <div
          ref={railRef}
          className={styles.rail}
          role="tablist"
          aria-label="HOVIN app views"
          aria-orientation="horizontal"
        >
          {SCREENS.map((item, index) => (
            <button
              key={item.code}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={`${id}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={active === index}
              aria-controls={`${id}-panel`}
              tabIndex={active === index ? 0 : -1}
              className={styles.tab}
              data-on={active === index ? "1" : "0"}
              onClick={() => onSelect(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span className={styles.tabThumb}>
                <span className={styles.device}>
                  <span className={styles.deviceScreen}>
                    <Image
                      src={item.shot}
                      alt=""
                      width={600}
                      height={1304}
                      sizes="72px"
                      className={styles.deviceShot}
                    />
                  </span>
                </span>
              </span>
              <span className={styles.tabBody}>
                <span className={styles.tabIndex}>
                  <span className={styles.tabNum}>{item.code}</span>
                  <TourIcon name={item.icon} />
                </span>
                <span className={styles.tabTitle}>{item.label}</span>
                <span className={styles.tabCopy}>{item.short}</span>
              </span>
            </button>
          ))}
        </div>

        <div id={`${id}-panel`} className={styles.tourPanelStatus} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} aria-live="polite">
          {screen.label}: {screen.short}
        </div>
      </div>
    </section>
  );
}

"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import styles from "./hovin-smart-layer.module.css";

/**
 * The smart layer: what HOVIN actually is, told by the record moving through
 * five moments. A real app capture drives the phone; callout chips name what
 * the screen is doing; the rail plays or steps. Reduced motion shows the
 * settled state with no travel and no autoplay.
 */

type Step = {
  id: string;
  label: string;
  title: string;
  body: string;
  shot: string;
  alt: string;
  chip: { key: string; value: string };
  callouts: [{ pos: "left" | "right"; text: string }, { pos: "left" | "right"; text: string }];
};

const STEPS: Step[] = [
  {
    id: "catalogue",
    label: "Catalogue",
    title: "The hotel builds the request from the catalogue.",
    body: "Buyers search the hotel catalogue — dry store, housekeeping, guest amenities — and set the quantity. Every item is listed with no supplier name attached.",
    shot: "/brand/hovin/screens/catalog.jpg",
    alt: "HOVIN catalogue screen on iPhone showing Jasmine rice 5kg with no supplier named",
    chip: { key: "Catalogue", value: "Jasmine rice 5kg · Qty 4" },
    callouts: [
      { pos: "left", text: "Items show no supplier name" },
      { pos: "right", text: "Quantity set on the phone" },
    ],
  },
  {
    id: "orders",
    label: "Orders",
    title: "Every order on the account, with its live status.",
    body: "PO-1042 sits in transit and PO-1008 is delivered. A supplier's name appears only because an invoice exists against the record.",
    shot: "/brand/hovin/screens/orders.jpg",
    alt: "HOVIN orders screen on iPhone showing PO-1042 in transit and PO-1008 delivered",
    chip: { key: "Orders", value: "PO-1042 · In transit" },
    callouts: [
      { pos: "left", text: "PO-1042 in transit" },
      { pos: "right", text: "Supplier named after invoice" },
    ],
  },
  {
    id: "hotel-home",
    label: "Hotel home",
    title: "Receiving starts at the point of delivery.",
    body: "The hotel account opens on inbound deliveries, recorded responses and open actions. It checks the delivery against the order; it does not place the order.",
    shot: "/brand/hovin/screens/hotel-home.jpg",
    alt: "HOVIN hotel home screen on iPhone for the North Wing account",
    chip: { key: "Hotel account", value: "North Wing · 2 inbound" },
    callouts: [
      { pos: "left", text: "Inbound deliveries listed" },
      { pos: "right", text: "Recorded responses and open actions" },
    ],
  },
  {
    id: "receive",
    label: "Receive",
    title: "The dock records what arrived against the order.",
    body: "Jasmine rice 5kg: still to receive, received and accepted counts, batch and expiry notes, a rejection reason and a receipt photo — all on the same record.",
    shot: "/brand/hovin/screens/receive.jpg",
    alt: "HOVIN receiving screen on iPhone showing received and accepted quantities with a receipt photo field",
    chip: { key: "Receiving", value: "Jasmine rice 5kg · 4 accepted" },
    callouts: [
      { pos: "left", text: "Still to receive vs accepted" },
      { pos: "right", text: "Receipt photo attaches here" },
    ],
  },
  {
    id: "supplier",
    label: "Supplier",
    title: "The supplier answers the granted request.",
    body: "Delta Produce sees only requests granted to it: inbound deliveries, recorded responses and the open action to answer — Jasmine rice 5kg, quantity 40.",
    shot: "/brand/hovin/screens/supplier-home.jpg",
    alt: "HOVIN supplier home screen on iPhone for Delta Produce",
    chip: { key: "Supplier account", value: "Delta Produce · Qty 40" },
    callouts: [
      { pos: "left", text: "Granted requests only" },
      { pos: "right", text: "Quantities to answer" },
    ],
  },
  {
    id: "account",
    label: "Role scope",
    title: "Each account sees only the work its role allows.",
    body: "This account is a RECEIVING_CLERK for North Wing: browse the catalogue, compare responses, follow orders, receive and inspect deliveries, track assigned deliveries, show the delivery code, receive activity alerts. Approval stays with other roles.",
    shot: "/brand/hovin/screens/account.jpg",
    alt: "HOVIN account screen on iPhone showing the RECEIVING_CLERK role and its permitted actions",
    chip: { key: "Account", value: "RECEIVING_CLERK · North Wing" },
    callouts: [
      { pos: "left", text: "Role printed on the account" },
      { pos: "right", text: "Only permitted actions listed" },
    ],
  },
];

const STEP_MS = 4200;
const SPRING = { type: "spring" as const, stiffness: 340, damping: 30, mass: 0.9 };

export function HovinSmartLayer() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] });
  const phoneY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [36, -36]);
  const step = STEPS[active];

  useEffect(() => {
    if (reduce) {
      setPlaying(false);
      return;
    }
    if (!playing || paused) return;
    const id = window.setTimeout(
      () => setActive((i) => (i + 1) % STEPS.length),
      STEP_MS,
    );
    return () => window.clearTimeout(id);
  }, [active, playing, paused, reduce]);

  const select = useCallback(
    (index: number) => {
      setActive(index);
      setPaused(false);
    },
    [],
  );

  return (
    <section ref={sectionRef} className={styles.root} aria-labelledby="hovin-smart-title">
      <div className={styles.shell}>
        <header className={styles.head}>
          <p className={styles.label}>What HOVIN is</p>
          <h2 id="hovin-smart-title">One record, six real screens.</h2>
          <p>
            From the catalogue to the dock to the supplier and the role that
            governs each step — the built HOVIN app, screen by screen. Watch the
            record move, or step through it.
          </p>
        </header>

        <div className={styles.stageGrid}>
          <motion.div className={styles.stage} style={{ y: phoneY }}>
            <div className={styles.orbit} aria-hidden="true" />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.id}
                className={styles.deviceShell}
                initial={reduce ? false : { opacity: 0, y: 22, rotateY: -10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: -16, rotateY: 8, scale: 0.98 }}
                transition={reduce ? { duration: 0 } : SPRING}
              >
                <span className={styles.deviceLeftButton} aria-hidden="true" />
                <span className={styles.deviceRightButton} aria-hidden="true" />
                <div className={styles.deviceScreen}>
                  <span className={styles.deviceIsland} aria-hidden="true" />
                  <Image
                    src={step.shot}
                    alt={step.alt}
                    width={600}
                    height={1304}
                    sizes="(max-width: 1020px) 280px, 320px"
                    priority={active === 0}
                    className={styles.deviceShot}
                  />
                </div>
              </motion.div>
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.id}
                className={styles.chip}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -8 }}
                transition={reduce ? { duration: 0 } : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                aria-live="polite"
              >
                <span className={styles.chipKey}>{step.chip.key}</span>
                <span className={styles.chipValue}>{step.chip.value}</span>
              </motion.div>
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              <motion.ul
                key={step.id}
                className={styles.callouts}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduce ? undefined : { opacity: 0 }}
                transition={reduce ? { duration: 0 } : { duration: 0.3 }}
                aria-label="What to notice on the screen"
              >
                {step.callouts.map((callout) => (
                  <motion.li
                    key={callout.text}
                    className={`${styles.callout} ${callout.pos === "right" ? styles.calloutRight : ""}`}
                    initial={reduce ? false : { opacity: 0, x: callout.pos === "right" ? 18 : -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={reduce ? { duration: 0 } : { ...SPRING, delay: 0.1 }}
                  >
                    <span className={styles.calloutDot} aria-hidden="true" />
                    {callout.text}
                  </motion.li>
                ))}
              </motion.ul>
            </AnimatePresence>
          </motion.div>

          <div className={styles.stepsCol}>
            <ol className={styles.steps} role="tablist" aria-label="HOVIN record steps" aria-orientation="vertical">
              {STEPS.map((item, index) => {
                const isActive = active === index;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls="hovin-smart-panel"
                      className={`${styles.stepBtn} ${isActive ? styles.stepBtnActive : ""}`}
                      onClick={() => select(index)}
                    >
                      <span className={styles.stepIndex}>{String(index + 1).padStart(2, "0")}</span>
                      <span className={styles.stepLabel}>{item.label}</span>
                      {isActive && !reduce ? (
                        <motion.span
                          layoutId="hovin-smart-rail"
                          className={styles.stepRail}
                          transition={SPRING}
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ol>

            <div id="hovin-smart-panel" className={styles.panel} role="tabpanel" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step.id}
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -10 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                >
                  <p className={styles.panelKicker}>
                    Step {active + 1} of {STEPS.length} · {step.chip.key}
                  </p>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </motion.div>
              </AnimatePresence>

              {!reduce ? (
                <div className={styles.controls}>
                  <button
                    type="button"
                    className={styles.controlBtn}
                    onClick={() => setPlaying((v) => !v)}
                    aria-pressed={playing}
                  >
                    {playing ? "Pause walkthrough" : "Play walkthrough"}
                  </button>
                  <div className={styles.progress} aria-hidden="true">
                    {STEPS.map((item, index) => (
                      <span key={item.id} data-on={index === active ? "1" : "0"} />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

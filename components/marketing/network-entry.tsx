"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Cable,
  LockKeyhole,
  PackageSearch,
  ScanLine,
} from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";

import styles from "./network-entry.module.css";

const roles = [
  {
    id: "hotel",
    index: "01",
    icon: Building2,
    label: "Hotels",
    title: "Turn purchasing demand into one accountable operating record.",
    detail: "Bring requirements, approvals, purchase orders and receiving evidence into a workspace built for hotel teams and their properties.",
    facts: ["Control demand and approval authority", "Compare supply without publishing private terms", "Follow the record through delivery and receipt"],
    href: "/hotels/signup",
    action: "Register your hotel",
  },
  {
    id: "supplier",
    index: "02",
    icon: PackageSearch,
    label: "Vendors",
    title: "Serve qualified demand without exposing your commercial position.",
    detail: "Maintain catalogue evidence and respond when relevant work is allocated. Supplier identity remains sealed until the authorized commercial stage.",
    facts: ["Receive qualified hospitality demand", "Attach catalogue and commercial evidence", "Respond inside the controlled workflow"],
    href: "/suppliers/signup",
    action: "Register as a vendor",
  },
  {
    id: "receiving",
    index: "03",
    icon: ScanLine,
    label: "Receiving",
    title: "Prove what arrived at the point of handoff.",
    detail: "HOVIN is the field path for delivery codes and goods-receipt evidence. The receiving team confirms quantity and condition before the record moves on.",
    facts: ["Confirm the assigned delivery handoff", "Capture goods-receipt evidence", "Keep the field action connected to the desk"],
    href: "/hovin",
    action: "See how HOVIN works",
  },
] as const;

type RoleId = (typeof roles)[number]["id"];

export function NetworkEntry() {
  const [activeId, setActiveId] = useState<RoleId>("hotel");
  const activeIndex = roles.findIndex((role) => role.id === activeId);
  const active = roles[activeIndex];
  const baseId = useId();
  const gridId = `${baseId.replaceAll(":", "")}-grid`;

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const backwards = event.key === "ArrowLeft" || event.key === "ArrowUp";
    const next = event.key === "Home"
      ? 0
      : event.key === "End"
        ? roles.length - 1
        : (index + (backwards ? -1 : 1) + roles.length) % roles.length;
    setActiveId(roles[next].id);
    document.getElementById(`${baseId}-role-${next}`)?.focus();
  }

  return (
    <section className={styles.join} aria-labelledby={`${baseId}-join-title`}>
      <div className={styles.shell}>
        <div className={styles.heading}>
          <h2 id={`${baseId}-join-title`}>Your role becomes a live connection into the commercial trail.</h2>
          <p>Choose the entry point that matches your operation. Hotels capture demand, vendors respond to qualified work, and HOVIN carries the receiving handoff back into the same protected record.</p>
        </div>

        <div className={styles.instrument}>
          <div className={styles.mapPanel}>
            <div className={styles.mapHead}>
              <div>
                <Cable size={16} aria-hidden="true" />
                <span>Role switchboard</span>
              </div>
              <span>Open entry points / 03</span>
            </div>

            <div className={styles.map} role="tablist" aria-label="Choose your network role">
              <svg className={styles.mapGrid} aria-hidden="true">
                <defs>
                  <pattern id={gridId} width="56" height="56" patternUnits="userSpaceOnUse">
                    <path d="M56 0H0V56" fill="none" stroke="currentColor" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill={`url(#${gridId})`} />
              </svg>
              <svg className={styles.lanes} viewBox="0 0 720 430" aria-hidden="true">
                <path className={styles.laneGhost} d="M360 215C235 215 205 84 92 84M360 215C485 215 515 84 628 84M360 215V354" />
                <path className={styles.laneHotel} data-active={activeId === "hotel" ? "true" : "false"} d="M360 215C235 215 205 84 92 84" />
                <path className={styles.laneSupplier} data-active={activeId === "supplier" ? "true" : "false"} d="M360 215C485 215 515 84 628 84" />
                <path className={styles.laneReceiving} data-active={activeId === "receiving" ? "true" : "false"} d="M360 215V354" />
              </svg>

              <div className={styles.coreNode} aria-hidden="true">
                <span>HV</span>
                <small>Network</small>
              </div>

              {roles.map(({ id, index, icon: Icon, label }, roleIndex) => (
                <button
                  className={styles.roleNode}
                  data-role={id}
                  data-active={activeId === id ? "true" : "false"}
                  id={`${baseId}-role-${roleIndex}`}
                  key={id}
                  onClick={() => setActiveId(id)}
                  onKeyDown={(event) => move(event, roleIndex)}
                  role="tab"
                  aria-selected={activeId === id}
                  aria-controls={`${baseId}-console`}
                  tabIndex={activeId === id ? 0 : -1}
                  type="button"
                >
                  <span className={styles.roleIcon}><Icon size={20} strokeWidth={1.6} aria-hidden="true" /></span>
                  <span>
                    <small>{index}</small>
                    <strong>{label}</strong>
                  </span>
                </button>
              ))}
            </div>

            <div className={styles.partnerRail}>
              <span><LockKeyhole size={14} aria-hidden="true" /> Carriers and funders enter through controlled partner onboarding.</span>
              <Link href="/contact">Partner enquiries <ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
          </div>

          <div className={styles.console} id={`${baseId}-console`} role="tabpanel" aria-labelledby={`${baseId}-role-${activeIndex}`}>
            <p className={styles.consoleIndex}>{active.index} / {active.label}</p>
            <h3>{active.title}</h3>
            <p className={styles.consoleDetail}>{active.detail}</p>
            <ol className={styles.facts}>
              {active.facts.map((fact, index) => <li key={fact}><span>{String(index + 1).padStart(2, "0")}</span><strong>{fact}</strong></li>)}
            </ol>
            <Link href={active.href} className={styles.action}>
              {active.action} <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className={styles.guideRow}>
          <span>Need the complete operating model before choosing a lane?</span>
          <Link href="/getting-started">Open the guided walkthrough <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}

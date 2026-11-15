"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CircleDotDashed,
  FileCheck2,
  PackageSearch,
  ScanLine,
} from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";

import styles from "./signal-folio.module.css";

const stages = [
  {
    id: "demand",
    index: "01",
    label: "Hotel demand",
    icon: Building2,
    title: "A controlled requirement enters the network.",
    summary: "The originating team records quantity, delivery context and approval authority before supplier identity is disclosed.",
    facts: [
      ["Source", "Hotel workspace"],
      ["Record", "Sealed requirement"],
      ["Next gate", "Commercial review"],
    ],
    href: "/platform",
    action: "Inspect the requirement path",
  },
  {
    id: "context",
    index: "02",
    label: "Supplier context",
    icon: PackageSearch,
    title: "Qualified supply context is attached to the demand.",
    summary: "Catalogue evidence, quantity breaks and lead-time context are compared without publishing private commercial terms.",
    facts: [
      ["Source", "Verified catalogue"],
      ["Identity", "Sealed until authorized"],
      ["Basis", "Recorded evidence"],
    ],
    href: "/marketplace",
    action: "Explore the sourcing atlas",
  },
  {
    id: "signal",
    index: "03",
    label: "Commercial finding",
    icon: CircleDotDashed,
    title: "The Virtual Shadow surfaces a reviewable variance.",
    summary: "A finding separates observed facts from inferred opportunity and keeps the final commercial decision with a human operator.",
    facts: [
      ["Signal", "Price variance"],
      ["Confidence", "Review required"],
      ["Boundary", "No automatic award"],
    ],
    href: "/solutions",
    action: "See how intelligence works",
  },
  {
    id: "action",
    index: "04",
    label: "Human action",
    icon: ScanLine,
    title: "A person decides, then the trail continues to receipt.",
    summary: "Approval, delivery evidence and the receiving handoff stay connected to the same accountable operating record.",
    facts: [
      ["Decision", "Human-owned"],
      ["Handoff", "HOVIN receiving"],
      ["Record", "Evidence attached"],
    ],
    href: "/hovin",
    action: "Open the HOVIN field path",
  },
] as const;

const marketItems = [
  ["Rice", "25 kg"],
  ["Sunflower oil", "1 L"],
  ["Laundry chemicals", "20 L"],
  ["Guest amenities", "case"],
] as const;

export function SignalFolio() {
  const [activeId, setActiveId] = useState<(typeof stages)[number]["id"]>("demand");
  const activeIndex = stages.findIndex((stage) => stage.id === activeId);
  const active = stages[activeIndex];
  const baseId = useId();
  const gridId = `${baseId.replaceAll(":", "")}-grid`;

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home"
      ? 0
      : event.key === "End"
        ? stages.length - 1
        : (index + (event.key === "ArrowRight" ? 1 : -1) + stages.length) % stages.length;
    setActiveId(stages[next].id);
    document.getElementById(`${baseId}-stage-${next}`)?.focus();
  }

  return (
    <section className={styles.folio} aria-labelledby={`${baseId}-folio-title`}>
      <div className={styles.folioHead}>
        <div>
          <p className={styles.folioTitle} id={`${baseId}-folio-title`}>Signal Folio</p>
          <p className={styles.folioNote}>Illustrative network scenario</p>
        </div>
        <div className={styles.folioState}>
          <span className={styles.liveMark} aria-hidden="true" />
          <span>Evidence path / four connected stages</span>
        </div>
      </div>

      <div className={styles.signalField}>
        <svg className={styles.signalGrid} aria-hidden="true">
          <defs>
            <pattern id={gridId} width="49" height="49" patternUnits="userSpaceOnUse">
              <path d="M49 0H0V49" fill="none" stroke="currentColor" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${gridId})`} />
        </svg>
        <svg className={styles.signalLine} viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">
          <path className={styles.signalPathGhost} d="M70 82H1130" />
          <path className={styles.signalPath} d="M70 82H1130" />
        </svg>
        {stages.map(({ id, index, label, icon: Icon }, stageIndex) => {
          const selected = id === activeId;
          return (
            <button
              className={styles.stage}
              data-active={selected ? "true" : "false"}
              id={`${baseId}-stage-${stageIndex}`}
              key={id}
              onClick={() => setActiveId(id)}
              onKeyDown={(event) => move(event, stageIndex)}
              role="tab"
              aria-controls={`${baseId}-panel`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              type="button"
            >
              <span className={styles.stageNumber}>{index}</span>
              <span className={styles.stageNode} aria-hidden="true">
                <Icon size={20} strokeWidth={1.6} />
              </span>
              <span className={styles.stageLabel}>{label}</span>
            </button>
          );
        })}
      </div>

      <div
        className={styles.detail}
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-stage-${activeIndex}`}
      >
        <div className={styles.detailStory} aria-live="polite">
          <p className={styles.detailIndex}>{active.index} / {active.label}</p>
          <h2>{active.title}</h2>
          <p>{active.summary}</p>
          <Link href={active.href} className={styles.detailAction}>
            {active.action} <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className={styles.evidence}>
          <div className={styles.evidenceHead}>
            <span>Evidence ledger</span>
            <FileCheck2 size={17} aria-hidden="true" />
          </div>
          {active.facts.map(([label, value], index) => (
            <div className={styles.evidenceRow} key={label}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.marketWatch} aria-label="Daily hospitality market watch">
        <div className={styles.marketLead}>
          <span className={styles.marketPulse} aria-hidden="true" />
          <div>
            <strong>Daily market watch</strong>
            <span>Awaiting verified supplier feeds</span>
          </div>
        </div>
        <div className={styles.marketViewport}>
          <div className={styles.marketTrack}>
            {[0, 1].map((copy) => (
              <div className={styles.marketSet} aria-hidden={copy === 1 ? "true" : undefined} key={copy}>
                {marketItems.map(([commodity, unit]) => (
                  <div className={styles.marketItem} key={`${copy}-${commodity}`}>
                    <span>{commodity}</span>
                    <b>—</b>
                    <small>{unit} · verification pending</small>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

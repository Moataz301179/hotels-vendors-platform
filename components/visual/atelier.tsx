import type { ReactNode } from "react";
import styles from "./atelier.module.css";

export type Status = "Live" | "Planned" | "Illustrative";

export function StatusTag({ status, label }: { status: Status; label?: string }) {
  return <span className={styles.tag} data-status={status}>{label ?? status}</span>;
}

export function VisualFrame({ children, caption }: { children: ReactNode; caption: string }) {
  return (
    <figure className={styles.frame}>
      <div className={styles.frameInner}>{children}</div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** Horizontal flow of blocks joined by a line. */
export function FlowLine({ steps, activeCount = 0 }: { steps: string[]; activeCount?: number }) {
  return (
    <ol className={styles.flow}>
      {steps.map((step, index) => (
        <li key={step} data-on={index < activeCount ? "1" : "0"}>
          <i aria-hidden="true" />
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

/** Two or more labelled bars, drawn to a stated share, no money values. */
export function SplitBar({ rows }: { rows: { label: string; share: number; tone?: "dark" | "light" }[] }) {
  return (
    <div className={styles.split}>
      {rows.map((row) => (
        <div key={row.label} className={styles.splitRow}>
          <span>{row.label}</span>
          <div className={styles.splitTrack}><b data-tone={row.tone ?? "dark"} style={{ width: `${row.share}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export function CompareTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <table className={styles.table}>
      <thead><tr>{head.map((cell) => <th key={cell}>{cell}</th>)}</tr></thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

export function DiagramBlocks({ blocks, join }: { blocks: { title: string; note?: string }[]; join?: string }) {
  return (
    <div className={styles.blocks}>
      {blocks.map((block, index) => (
        <div key={block.title} className={styles.blockWrap}>
          <div className={styles.block}><strong>{block.title}</strong>{block.note ? <small>{block.note}</small> : null}</div>
          {index < blocks.length - 1 ? <span className={styles.join} aria-hidden="true">{join ?? ""}</span> : null}
        </div>
      ))}
    </div>
  );
}

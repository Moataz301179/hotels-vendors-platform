"use client";

/**
 * Evidence counts, read at request time from the live catalogue database via
 * /api/v1/public-counts. Nothing is rendered until the read lands, and no
 * figure is ever hardcoded: if the read fails, the block stays empty.
 */

import { useEffect, useState } from "react";
import styles from "./home-evidence-counts.module.css";

type Counts = {
  products: number;
  suppliersWithStock: number;
  areas: number;
  readAt: string;
};

export function HomeEvidenceCounts() {
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/v1/public-counts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive && data && typeof data.products === "number") setCounts(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const readLabel = counts
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Africa/Cairo",
        timeZoneName: "short",
      }).format(new Date(counts.readAt))
    : "";

  return (
    <div className={styles.root}>
      {counts ? (
        <>
          <dl className={styles.grid}>
            <div>
              <dt>Products listed</dt>
              <dd>{counts.products.toLocaleString("en-US")}</dd>
            </div>
            <div>
              <dt>Suppliers with stock</dt>
              <dd>{counts.suppliersWithStock.toLocaleString("en-US")}</dd>
            </div>
            <div>
              <dt>Areas of supply</dt>
              <dd>{counts.areas.toLocaleString("en-US")}</dd>
            </div>
          </dl>
          <p className={styles.caption}>Counted live from the catalogue database · Read {readLabel}</p>
        </>
      ) : null}
    </div>
  );
}

"use client";

/**
 * Client refresh for the evidence counts: starts from the server-rendered
 * figures and re-reads them at request time from /api/v1/public-counts.
 */

import { useEffect, useState } from "react";
import styles from "./home-evidence-counts.module.css";
type PublicCounts = {
  products: number;
  registrySuppliers: number;
  suppliersWithCatalogueRows: number;
  catalogueSuppliers: number;
  areas: number;
  groups: string[];
  readAt: string;
};

export function HomeEvidenceCountsClient({ initial }: { initial: PublicCounts }) {
  const [counts, setCounts] = useState<PublicCounts>(initial);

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

  const readLabel = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Cairo",
    timeZoneName: "short",
  }).format(new Date(counts.readAt));

  return (
    <div className={styles.root}>
      <dl className={styles.grid}>
        <div>
          <dt>Products listed</dt>
          <dd>{counts.products.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt>Suppliers in the registry</dt>
          <dd>{counts.registrySuppliers.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt>Suppliers with catalogue products</dt>
          <dd>{counts.suppliersWithCatalogueRows.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt>Areas of supply</dt>
          <dd>{counts.areas.toLocaleString("en-US")}</dd>
        </div>
      </dl>
      <p className={styles.caption}>Counted from the catalogue and the supplier registry · Read {readLabel}</p>
    </div>
  );
}

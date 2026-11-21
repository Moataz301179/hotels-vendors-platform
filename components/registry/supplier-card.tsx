import Image from "next/image";
import type { RegistryEntry } from "@/lib/registry/supplier-registry";
import { REGISTRY_CATEGORY_META, REGISTRY_VERIFICATION_META, registryHost } from "@/lib/registry/supplier-registry";
import styles from "./supplier-card.module.css";

type Props = {
  entries: RegistryEntry[];
  onOpen: (entry: RegistryEntry) => void;
  activeId?: string | null;
};

/**
 * The supplier card: a presentable, clickable registry tile.
 *
 * Visual system: HV editorial — porcelain field, ink type, one restrained
 * ice-blue signal. Motion is a slow parallax drift on the product family strip
 * so the card reads as a living supplier shelf rather than a static tile. It
 * honours prefers-reduced-motion in the stylesheet.
 *
 * The monogram mark is HV-authored (initials on a tonal field). It is used
 * because third-party logo hosts are not proxied yet — the codebase rule is no
 * browser requests to third-party hosts until a first-party media proxy exists.
 * When a first-party logo asset is present it renders instead.
 */
export function SupplierCard({ entries, onOpen, activeId }: Props) {
  return (
    <ul className={styles.grid} aria-label="Supplier references">
      {entries.map((entry) => {
        const meta = REGISTRY_CATEGORY_META[entry.category];
        const host = registryHost(entry.website);
        const verification = REGISTRY_VERIFICATION_META[entry.verification];
        const toneClass =
          verification.tone === "positive"
            ? styles.verifyPositive
            : verification.tone === "negative"
              ? styles.verifyNegative
              : styles.verifyNeutral;
        const isActive = activeId === entry.id;
        const initials = entry.name
          .split(/\s+/)
          .filter((word) => /[\p{L}\p{N}]/u.test(word))
          .slice(0, 2)
          .map((word) => word[0]?.toUpperCase())
          .join("");

        return (
          <li key={entry.id} className={styles.item}>
            <button
              type="button"
              className={`${styles.card}${isActive ? ` ${styles["is-active"]}` : ""}`}
              onClick={() => onOpen(entry)}
              aria-label={`Open ${entry.name} — ${verification.label}`}
              aria-expanded={isActive}
            >
              {/* Own-site imagery: when the supplier's own hero/product shot was
                  captured, show it full-width. Otherwise fall back to the generic
                  first-party family strip so no third party is hotlinked. */}
              {entry.heroImage ? (
                <span className={`${styles.strip} ${styles.stripSingle}`} aria-hidden="true">
                  <span className={styles.stripCell}>
                    <Image
                      src={entry.heroImage}
                      alt=""
                      fill
                      sizes="(max-width: 760px) 100vw, 360px"
                      className={styles.stripImage}
                      loading="lazy"
                    />
                  </span>
                </span>
              ) : (
                <span className={styles.strip} aria-hidden="true">
                  {meta.families.map((family, index) => (
                    <span
                      className={styles.stripCell}
                      key={family}
                      style={{ ["--drift" as string]: `${index * 1.4}s` }}
                    >
                      <Image
                        src={meta.image}
                        alt=""
                        fill
                        sizes="(max-width: 760px) 90px, 110px"
                        className={styles.stripImage}
                        loading="lazy"
                      />
                      <span className={styles.stripLabel}>{family}</span>
                    </span>
                  ))}
                </span>
              )}

              <span className={styles.body}>
                <span className={styles.head}>
                  <span className={`${styles.mark}${entry.logo ? ` ${styles["has-logo"]}` : ""}`} aria-hidden="true">
                    {entry.logo ? (
                      <Image
                        src={entry.logo}
                        alt=""
                        fill
                        sizes="72px"
                        className={styles.logoImage}
                        loading="lazy"
                      />
                    ) : (
                      initials || "—"
                    )}
                  </span>
                  <span className={styles.identity}>
                    <span className={styles.name}>{entry.name}</span>
                    <span className={styles.host}>{host ?? entry.website}</span>
                  </span>
                </span>

                <span className={styles.category}>{meta.label}</span>

                {entry.note ? <span className={styles.note}>{entry.note}</span> : null}

                <span className={styles.foot}>
                  <span
                    className={`${styles.verify} ${toneClass}`}
                    title={verification.detail}
                  >
                    <span className={styles.verifyDot} aria-hidden="true" />
                    {verification.label}
                  </span>
                  {entry.city ? <span className={styles.city}>{entry.city}</span> : null}
                  <span className={styles.open}>Visit site</span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

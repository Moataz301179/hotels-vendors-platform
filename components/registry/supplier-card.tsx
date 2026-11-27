import Image from "next/image";
import type { RegistryEntry } from "@/lib/registry/supplier-registry";
import { REGISTRY_CATEGORY_META, registryHost } from "@/lib/registry/supplier-registry";
import styles from "./supplier-card.module.css";
import { SupplierLogo } from './supplier-logo';
import { useLanguage } from "@/lib/i18n/language-context";

const AREA_INDEX: Record<string, string> = {
  FOOD_BEVERAGE_DRY_GOODS: '01', FOOD_BEVERAGE_BEVERAGES: '01', FOOD_BEVERAGE_CHILLED_FROZEN: '01',
  COMMERCIAL_KITCHEN: '01', TABLEWARE_BUFFET: '01', PACKAGING_DISPOSABLES: '01',
  HOUSEKEEPING_CLEANING_CHEMICALS: '02', HOUSEKEEPING_PAPER_DISPOSABLES: '02', LINEN_TEXTILES: '02',
  GUEST_AMENITIES: '03', IN_ROOM_EQUIPMENT: '03', FFE_FURNITURE: '05', OUTDOOR_POOL: '05', STAFF_UNIFORMS: '07',
};

type Props = {
  entries: RegistryEntry[];
  onOpen: (entry: RegistryEntry) => void;
  activeId?: string | null;
};

/**
 * Public supplier card. The card intentionally exposes only commercial
 * identity: normalised logo, supplier name, hospitality category, city and
 * website. Crawler notes and verification workflow evidence stay internal.
 */
export function SupplierCard({ entries, onOpen, activeId }: Props) {
  const { t, tx } = useLanguage();
  return (
    <ul className={styles.grid} aria-label={t("registry.references")}>
      {entries.map((entry) => {
        const meta = REGISTRY_CATEGORY_META[entry.category];
        const host = registryHost(entry.website);
        const isActive = activeId === entry.id;
        return (
          <li key={entry.id} className={styles.item}>
            <article className={`${styles.card}${isActive ? ` ${styles["is-active"]}` : ""}`}>
              <button
                type="button"
                className={styles.openButton}
                onClick={() => onOpen(entry)}
                aria-label={`${t("registry.browse")}: ${entry.name}`}
                aria-expanded={isActive}
              >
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
                <span className={styles.specification} aria-hidden="true">
                  <span>{AREA_INDEX[entry.category]}</span>
                  <strong>{tx(meta.label)}</strong>
                </span>
              )}

                <span className={styles.body}>
                  <span className={styles.head}>
                  <SupplierLogo name={entry.name} src={entry.logo} className={`${styles.mark}${entry.logo ? ` ${styles["has-logo"]}` : ""}`} imageClassName={styles.logoImage} />
                  <span className={styles.identity}>
                    <span className={styles.name}>{entry.name}</span>
                    <span className={styles.host}>{host ?? entry.website}</span>
                  </span>
                </span>

                  <span className={styles.category}>{AREA_INDEX[entry.category]} · {tx(meta.label)}</span>
                </span>
              </button>

              <span className={styles.foot}>
                <span className={styles.city} aria-label={`${t("registry.location")}: ${tx(entry.city ?? "Egypt")}`}>{tx(entry.city ?? "Egypt")}</span>
                <a
                  className={styles.open}
                  href={entry.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  {t("registry.visit")}
                </a>
              </span>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

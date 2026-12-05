"use client";

/**
 * Section 2 of the reordered deck: the workspace.
 *
 * One screen, six names, and nothing else. No counts, no charts, no status
 * chips: the copy names the six things a hotel wants to see and the layout
 * carries only those names.
 *
 * The photo slot takes a real photograph of an employee at the laptop when one
 * lands. Until then there is no placeholder and no stock image: the dashboard
 * simply takes the full stage. Pass `photo` and it renders at a fixed aspect
 * ratio beside the dashboard at 1440 and above it at 390.
 */

import styles from "./home-workspace.module.css";

type Locale = "en" | "ar";

const COPY = {
  en: {
    title: "Every open item on one screen.",
    line: "Approvals, deliveries, invoices to match and stock below par appear in one list, ordered by urgency.",
    names: [
      "Pending approvals",
      "Deliveries today",
      "Unmatched invoices",
      "Stock below par",
      "Cost against contract",
      "Funding requests",
    ],
  },
  ar: {
    title: "كل بند مفتوح على شاشة واحدة.",
    line: "الاعتمادات والتسليمات والفواتير التي تحتاج مطابقة والمخزون تحت الحد تظهر في قائمة واحدة مرتبة حسب الأولوية.",
    names: [
      "اعتمادات معلقة",
      "تسليمات اليوم",
      "فواتير غير مطابقة",
      "مخزون تحت الحد",
      "التكلفة مقابل العقد",
      "طلبات تمويل",
    ],
  },
};

export function HomeWorkspace({
  locale = "en",
  photo,
}: {
  locale?: Locale;
  photo?: { src: string; alt: string };
}) {
  const t = COPY[locale];

  return (
    <section
      className={styles.root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      aria-labelledby="workspace-title"
      data-photo={photo ? "true" : "false"}
    >
      <div className={styles.shell}>
        <div className={styles.copy}>
          <h2 id="workspace-title" className={styles.title}>
            {t.title}
          </h2>
          <p className={styles.line}>{t.line}</p>
        </div>

        <div className={styles.stage}>
          {photo ? (
            <figure className={styles.photo}>
              <img src={photo.src} alt={photo.alt} />
            </figure>
          ) : null}

          <div className={styles.dash}>
            <ul className={styles.tiles}>
              {t.names.map((name) => (
                <li className={styles.tile} key={name}>
                  <span className={styles.mark} aria-hidden="true" />
                  <span className={styles.name}>{name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

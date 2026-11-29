import type { BuyerCatalogue } from "@/lib/marketplace-local/buyer-catalogue";
import { RFQ_LABEL } from "@/lib/marketplace-local/buyer-catalogue";
import styles from "./catalogue.module.css";

/**
 * Light Atelier preview. Card copy is fixed: name, real local photo, category,
 * unit and the RFQ text. No price, supplier, source URL or stock is rendered.
 */
export function LocalCatalogue({ catalogue }: { catalogue: BuyerCatalogue }) {
  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <p className={styles.eyebrow}>Local preview · pending photo rights</p>
        <h1>Hospitality sourcing, arranged by department</h1>
        <p className={styles.lead}>
          A fixed selection from each filled department. Every card asks for a
          quote; commercial terms are disclosed later.
        </p>
        <p className={styles.window}>Selection window: {catalogue.windowSeed}</p>
      </header>

      <div className={styles.shell}>
        <aside className={styles.sidebar} aria-label="Department navigation">
          <p className={styles.sidebarTitle}>Departments</p>
          <nav>
            {catalogue.sidebar.map((dept) => (
              <div key={dept.key} className={styles.sidebarGroup}>
                <a className={styles.sidebarLink} href={`#dept-${dept.key}`}>
                  <span>{dept.label}</span>
                  <span className={styles.sidebarCount}>{dept.productCount}</span>
                </a>
                {dept.sub.length > 0 && (
                  <ul className={styles.subList}>
                    {dept.sub.map((sub) => (
                      <li key={sub.label}>
                        <span>{sub.label}</span>
                        <span className={styles.sidebarCount}>{sub.productCount}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </nav>
        </aside>

        <div className={styles.content}>
          {catalogue.departments.length === 0 ? (
            <p className={styles.empty}>No department has a listed product with a local photo yet.</p>
          ) : (
            catalogue.departments.map((dept) => (
              <section key={dept.key} id={`dept-${dept.key}`} className={styles.group}>
                <div className={styles.groupHeading}>
                  <span className={styles.groupNumber}>{String(dept.displayOrder).padStart(2, "0")}</span>
                  <h2>{dept.label}</h2>
                </div>
                <div className={styles.grid}>
                  {dept.cards.map((card) => (
                    <article key={card.id} className={styles.card}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview only */}
                      <img className={styles.photo} src={card.photo} alt={card.name} />
                      <div className={styles.cardBody}>
                        <h3>{card.name}</h3>
                        <p className={styles.meta}>
                          <span>{card.category}</span>
                          {card.unit && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{card.unit}</span>
                            </>
                          )}
                        </p>
                        <p className={styles.rfq}>{RFQ_LABEL}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

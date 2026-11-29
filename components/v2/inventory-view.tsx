import type { InventoryRow, InventoryView } from "@/lib/procurement/inventory-view";
import styles from "./inventory-view.module.css";

function coverLabel(row: InventoryRow): string {
  return row.projectedDaysOfCover === null
    ? "Not available"
    : `${row.projectedDaysOfCover} days`;
}

/** Read-only inventory view. Pure and presentational: data arrives via props. */
export function InventoryViewPanel({ view }: { view: InventoryView }) {
  if (view.rows.length === 0) {
    return (
      <section className={styles.panel} aria-labelledby="inventory-view-title">
        <h2 id="inventory-view-title" className={styles.title}>Inventory position</h2>
        <p className={styles.noData}>{view.message ?? "No inventory data has been recorded yet."}</p>
      </section>
    );
  }

  return (
    <section className={styles.panel} aria-labelledby="inventory-view-title">
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Stock position</p>
          <h2 id="inventory-view-title" className={styles.title}>Inventory position</h2>
        </div>
        <p className={styles.aside}>On-hand and cover are read from recorded stock and demand history.</p>
      </div>
      {view.message && <p className={styles.noData}>{view.message}</p>}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className={styles.srOnly}>On-hand, reorder point and projected days of cover by product</caption>
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">SKU</th>
              <th scope="col" className={styles.numeric}>On hand</th>
              <th scope="col" className={styles.numeric}>Reorder point</th>
              <th scope="col" className={styles.numeric}>Days of cover</th>
              <th scope="col">Basis</th>
            </tr>
          </thead>
          <tbody>
            {view.rows.map((row) => (
              <tr key={row.productId}>
                <th scope="row" className={styles.product}>
                  <span>{row.name}</span>
                  <span className={styles.state}>
                    {row.needsReorder ? "At or below reorder point" : "Above reorder point"}
                  </span>
                </th>
                <td className={styles.mono}>{row.sku}</td>
                <td className={styles.numeric}>{row.onHand} {row.unitOfMeasure}</td>
                <td className={styles.numeric}>{row.reorderPoint} {row.unitOfMeasure}</td>
                <td className={styles.numeric}>{coverLabel(row)}</td>
                <td className={styles.basis}>
                  {row.coverBasis} <span className={styles.confidence}>{row.confidence.toLowerCase()} confidence</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

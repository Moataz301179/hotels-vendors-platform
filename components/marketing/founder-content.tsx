import Link from "next/link";
import styles from "./founder-content.module.css";

const pendingFields = [
  ["Founder name", "Pending owner input"],
  ["Portrait", "Neutral frame — no image supplied"],
  ["Biography", "Not added — pending owner input"],
  ["Credentials", "Not added — pending owner input"],
] as const;

export function FounderContent() {
  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-labelledby="founder-title">
        <div className={styles.container}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>THE FOUNDER</p>
            <p className={styles.status}>Placeholder · pending owner input</p>
            <h1 id="founder-title">Founder name pending owner input</h1>
            <p className={styles.lead}>
              This page is a structural placeholder. The founder name, portrait, biography, and credentials are intentionally not written here until the owner supplies them.
            </p>
            <div className={styles.actions}>
              <Link href="/about" className={styles.primary}>Back to About</Link>
              <Link href="/contact" className={styles.secondary}>Contact the team</Link>
            </div>
          </div>
          <figure className={styles.portrait}>
            <div
              className={styles.frame}
              role="img"
              aria-label="Portrait placeholder — pending owner input"
            >
              <span>Portrait</span>
              <strong>Pending owner input</strong>
              <small>Neutral frame — no image supplied</small>
            </div>
            <figcaption>Portrait placeholder · pending owner input</figcaption>
          </figure>
        </div>
      </section>

      <section className={styles.pending} aria-labelledby="pending-title">
        <div className={styles.container}>
          <div className={styles.heading}>
            <p className={styles.eyebrowDark}>PENDING OWNER INPUT</p>
            <h2 id="pending-title">Profile details are intentionally blank.</h2>
            <p>Nothing on this page should be read as a biography, title, credential, or endorsement. Each field stays marked until the owner provides approved content.</p>
          </div>
          <dl className={styles.list}>
            {pendingFields.map(([term, description]) => (
              <div key={term} className={styles.row}>
                <dt>{term}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={styles.closing} aria-labelledby="founder-closing-title">
        <div className={`${styles.container} ${styles.closingInner}`}>
          <div>
            <h2 id="founder-closing-title">How the founder profile gets filled.</h2>
            <p>Only owner-supplied material should replace these placeholders. Until then, the page keeps the structure visible without presenting unverified personal detail.</p>
          </div>
          <Link href="/about" className={styles.primary}>Return to About</Link>
        </div>
      </section>
    </main>
  );
}

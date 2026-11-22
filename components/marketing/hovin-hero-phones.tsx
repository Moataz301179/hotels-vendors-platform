import Image from "next/image";
import styles from "./hovin-hero-phones.module.css";

const productTiles = [
  { image: "/catalog/tea.jpg", label: "Arabia Tea" },
  { image: "/catalog/bath-towel.jpg", label: "Cotton Towels" },
  { image: "/catalog/coffee.jpg", label: "Coffee Service" },
  { image: "/catalog/guest-amenities.jpg", label: "Guest Amenities" },
] as const;

function CheckMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m3 8.5 3.1 3.1L13 4.8" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function PhoneShell({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className={styles.phone} aria-label={label}>
      <span className={styles.volumeButtons} aria-hidden="true" />
      <span className={styles.powerButton} aria-hidden="true" />
      <div className={styles.screen}>
        <div className={styles.dynamicIsland} aria-hidden="true" />
        <div className={styles.statusBar}>
          <span>9:41</span>
          <span>5G ▮</span>
        </div>
        <div className={styles.appHeader}>
          <span className={styles.wordmark}>
            <Image src="/brand/hovin/wordmark.jpg" alt="HOVIN" width={120} height={42} />
          </span>
          <span className={styles.verified}>VERIFIED</span>
        </div>
        {children}
        <div className={styles.homeIndicator} aria-hidden="true" />
      </div>
    </div>
  );
}

export function HovinHeroPhones() {
  return (
    <div className={styles.stage}>
      <div className={styles.phoneBack}>
        <PhoneShell label="HOVIN supplier workspace preview">
          <div className={styles.body}>
            <p className={styles.kicker}>SUPPLIER WORKSPACE</p>
            <h3>Respond and prepare.</h3>
            <div className={styles.requestCard}>
              <span>OPEN REQUEST</span>
              <strong>Linen & guest amenities</strong>
              <small>Authorized hotel context</small>
            </div>
            <div className={styles.statRow}>
              <div><strong>02</strong><span>Requests</span></div>
              <div><strong>01</strong><span>Preparing</span></div>
            </div>
            <div className={styles.checkRow}><CheckMark /><span>Dispatch record ready</span></div>
            <div className={styles.checkRow}><CheckMark /><span>Delivery handoff linked</span></div>
          </div>
          <div className={styles.nav}><span>Today</span><span>Requests</span><span>Track</span></div>
        </PhoneShell>
      </div>

      <div className={styles.phoneMain}>
        <PhoneShell label="HOVIN hotel receiving preview">
          <div className={styles.body}>
            <p className={styles.kicker}>HOTEL RECEIVING</p>
            <h3>Receiving is ready.</h3>
            <div className={styles.statRow}>
              <div><strong>03</strong><span>Ready</span></div>
              <div><strong>01</strong><span>Exception</span></div>
              <div><strong>48h</strong><span>Settlement</span></div>
            </div>
            <div className={styles.handoffCard}>
              <span>NEXT HANDOFF</span>
              <strong>Food & beverage delivery</strong>
              <small>Assigned · Payment guaranteed</small>
              <button type="button">Open receipt →</button>
            </div>
            <div className={styles.checkRow}><CheckMark /><span>Quantity confirmation</span></div>
            <div className={styles.checkRow}><CheckMark /><span>Photo evidence attached</span></div>
          </div>
          <div className={styles.nav}><span>Inbound</span><span>Scan</span><span>Handoff</span></div>
        </PhoneShell>
      </div>

      <div className={styles.phoneFront}>
        <PhoneShell label="HOVIN hospitality catalogue preview">
          <div className={styles.body}>
            <p className={styles.kicker}>HOSPITALITY CATALOGUE</p>
            <h3>Verified products.</h3>
            <div className={styles.search}>Search tea, linen, amenities…</div>
            <div className={styles.productGrid}>
              {productTiles.map((product) => (
                <div key={product.label} className={styles.productTile}>
                  <span><Image src={product.image} alt="" width={120} height={80} /></span>
                  <strong>{product.label}</strong>
                </div>
              ))}
            </div>
            <button type="button" className={styles.catalogueAction}>Browse catalogue →</button>
          </div>
          <div className={styles.nav}><span>Catalogue</span><span>Search</span><span>Request</span></div>
        </PhoneShell>
      </div>
    </div>
  );
}

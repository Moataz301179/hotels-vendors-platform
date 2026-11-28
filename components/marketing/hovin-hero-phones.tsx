"use client";

import Image from "next/image";
import { useLanguage } from "@/lib/i18n/language-context";
import styles from "./hovin-hero-phones.module.css";

type CatalogProduct = {
  image: string;
  label: string;
  supplier: string;
};

function CheckMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m3 8.5 3.1 3.1L13 4.8" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function ExampleChip() {
  const { t } = useLanguage();
  return <span className={styles.verified}>{t("hovin.example.chip")}</span>;
}

export function PhoneShell({ children, label, dark = false, set }: { children: React.ReactNode; label: string; dark?: boolean; set?: string }) {
  return (
    <div className={styles.phone} aria-label={label}>
      <span className={styles.volumeButtons} aria-hidden="true" />
      <span className={styles.powerButton} aria-hidden="true" />
      <div className={styles.screen} data-hovin-theme={dark ? "dark" : "light"} data-hovin-set={set}>
        <div className={styles.dynamicIsland} aria-hidden="true" />
        <div className={styles.statusBar}>
          <span>9:41</span>
          <span>5G ▮</span>
        </div>
        <div className={styles.appHeader}>
          <span className={styles.wordmark}>
            <Image src={set === "final" && !dark ? "/brand/hovin/app-icon-light-grey.png" : "/brand/hovin/app-icon-purple.png"} alt="HOVIN" width={22} height={23} />
          </span>
          <ExampleChip />
        </div>
        {children}
        <div className={styles.homeIndicator} aria-hidden="true" />
      </div>
    </div>
  );
}

/** Clearly synthetic placeholders used when no licensed product imagery is available. */
const EXAMPLE_IMG: Record<string, [string, string]> = {
  "hovin.example.tea": ["/catalog/tea.jpg", "50% 50%"],
  "hovin.example.linen": ["/catalog/bed-linen.jpg", "50% 50%"],
  "hovin.example.amenities": ["/catalog/guest-amenities.jpg", "50% 50%"],
  "hovin.example.cleaning": ["/catalog/cleaning-supplies.jpg", "50% 50%"],
};
const EXAMPLE_ITEMS = ["hovin.example.tea", "hovin.example.linen", "hovin.example.amenities", "hovin.example.cleaning"] as const;

export function HovinHeroPhones({ catalogProducts }: { catalogProducts: CatalogProduct[] }) {
  const { t } = useLanguage();
  return (
    <div className={styles.stage}>
      <div className={styles.phoneBack}>
        <PhoneShell label="HOVIN receiving camera scanning a delivered item">
          <div className={styles.cameraBody}>
            <div className={styles.cameraTopline}>
              <span>RECEIVING CAMERA</span>
              <strong>PO-0421</strong>
            </div>
            <div className={styles.cameraView}>
              <div className={styles.liveCameraScene} aria-hidden="true">
                <span className={styles.loadingBay} />
                <span className={styles.receivingCarton}><i /></span>
                <span className={styles.barcode} />
                <span className={styles.itemBottle} />
                <span className={styles.itemBox} />
              </div>
              <span className={styles.scanShade} aria-hidden="true" />
              <span className={styles.scanFrame} aria-hidden="true"><i /><i /><i /><i /></span>
              <span className={styles.scanLine} aria-hidden="true" />
              <p>Hold barcode inside frame</p>
            </div>
            <div className={styles.scanResult}>
              <span>ITEM IDENTIFIED</span>
              <strong>Guest-room amenities</strong>
              <small>Delivery line matched · Confirm quantity next</small>
            </div>
            <button type="button" className={styles.shutter} aria-label="Capture receiving evidence"><span /></button>
          </div>
          <div className={styles.nav}><span>Receipt</span><span>Camera</span><span>Evidence</span></div>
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
            <h3>Product references.</h3>
            <div className={styles.search}>Search tea, linen, amenities…</div>
            <div className={styles.productGrid}>
              {catalogProducts.length
                ? catalogProducts.map((product) => (
                    <div key={product.label} className={styles.productTile}>
                      <span><Image src={product.image} alt="" width={120} height={80} /></span>
                      <strong>{product.label}</strong>
                    </div>
                  ))
                : EXAMPLE_ITEMS.map((key) => (
                    <div key={key} className={styles.productTile}>
                      <span aria-hidden="true" style={{ position: "relative" }}><Image src={EXAMPLE_IMG[key][0]} alt="" fill sizes="120px" style={{ objectFit: "cover", objectPosition: EXAMPLE_IMG[key][1] }} /></span>
                      <strong>{t(key)}</strong>
                      <small>{t("hovin.example.item")}</small>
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

export function HovinScreenCamera() {
  return (
<PhoneShell label="HOVIN receiving camera scanning a delivered item">
          <div className={styles.cameraBody}>
            <div className={styles.cameraTopline}>
              <span>RECEIVING CAMERA</span>
              <strong>PO-0421</strong>
            </div>
            <div className={styles.cameraView}>
              <div className={styles.liveCameraScene} aria-hidden="true">
                <span className={styles.loadingBay} />
                <span className={styles.receivingCarton}><i /></span>
                <span className={styles.barcode} />
                <span className={styles.itemBottle} />
                <span className={styles.itemBox} />
              </div>
              <span className={styles.scanShade} aria-hidden="true" />
              <span className={styles.scanFrame} aria-hidden="true"><i /><i /><i /><i /></span>
              <span className={styles.scanLine} aria-hidden="true" />
              <p>Hold barcode inside frame</p>
            </div>
            <div className={styles.scanResult}>
              <span>ITEM IDENTIFIED</span>
              <strong>Guest-room amenities</strong>
              <small>Delivery line matched · Confirm quantity next</small>
            </div>
            <button type="button" className={styles.shutter} aria-label="Capture receiving evidence"><span /></button>
          </div>
          <div className={styles.nav}><span>Receipt</span><span>Camera</span><span>Evidence</span></div>
        </PhoneShell>
  );
}

export function HovinScreenReceiving() {
  return (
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
  );
}

export function HovinScreenCatalogue({ catalogProducts = [] }: { catalogProducts?: CatalogProduct[] }) {
  const { t } = useLanguage();
  return (
<PhoneShell label="HOVIN hospitality catalogue preview">
          <div className={styles.body}>
            <p className={styles.kicker}>HOSPITALITY CATALOGUE</p>
            <h3>Product references.</h3>
            <div className={styles.search}>Search tea, linen, amenities…</div>
            <div className={styles.productGrid}>
              {catalogProducts.length
                ? catalogProducts.map((product) => (
                    <div key={product.label} className={styles.productTile}>
                      <span><Image src={product.image} alt="" width={120} height={80} /></span>
                      <strong>{product.label}</strong>
                    </div>
                  ))
                : EXAMPLE_ITEMS.map((key) => (
                    <div key={key} className={styles.productTile}>
                      <span aria-hidden="true" style={{ position: "relative" }}><Image src={EXAMPLE_IMG[key][0]} alt="" fill sizes="120px" style={{ objectFit: "cover", objectPosition: EXAMPLE_IMG[key][1] }} /></span>
                      <strong>{t(key)}</strong>
                      <small>{t("hovin.example.item")}</small>
                    </div>
                  ))}
            </div>
            <button type="button" className={styles.catalogueAction}>Browse catalogue →</button>
          </div>
          <div className={styles.nav}><span>Catalogue</span><span>Search</span><span>Request</span></div>
        </PhoneShell>
  );
}


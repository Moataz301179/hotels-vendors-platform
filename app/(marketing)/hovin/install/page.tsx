import type { Metadata } from "next";
import Link from "next/link";
import { HovinInstallQR } from "@/components/marketing/hovin-install-qr";
import { publicPageMetadata } from "@/lib/seo";
import styles from "@/components/marketing/hovin-page.module.css";

const TITLE = "Install HOVIN | Direct install for iPhone";
const DESCRIPTION =
  "How to install HOVIN on your phone without the App Store: scan the QR code, install the app issued to your organisation, and sign in with your work account.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/hovin/install"),
  title: { absolute: TITLE },
};

export default function HovinInstallPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="hovin-install-title">
        <div className={styles.shell}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>Install HOVIN</p>
              <h1 id="hovin-install-title" className={styles.heroTitle}>
                Install HOVIN on your phone.
              </h1>
              <p className={styles.heroLead}>
                HOVIN is installed directly on iPhone — no App Store account and no store listing. Scan the QR code
                with your phone camera to bring this guide up on the phone, then follow the steps beside it.
              </p>
              <div className={styles.heroActions}>
                <Link href="/contact?topic=hovin-install" className={styles.ctaPrimary}>
                  Request an install link
                </Link>
                <Link href="/hovin" className={styles.ctaGhost}>
                  Back to HOVIN
                </Link>
              </div>
            </div>

            <div className={styles.qrCard}>
              <HovinInstallQR size={176} />
              <div className={styles.qrCopy}>
                <strong>Scan to open this guide on your phone</strong>
                <span>Point the iPhone camera at the code. No app is needed to scan it.</span>
                <span className={styles.qrUrl}>www.hotelsvendors.com/hovin/install</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="hovin-install-steps">
        <div className={styles.shell}>
          <header className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>Three steps</p>
              <h2 id="hovin-install-steps">From scan to signed in.</h2>
            </div>
            <p>
              HOVIN is rolling out to pilot hotel and supplier organisations. The team issues the install for the
              phone you will use, so the app is bound to your organisation from the first launch.
            </p>
          </header>

          <div className={styles.installGrid}>
            <div className={styles.steps}>
              <div className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">1</span>
                <p className={styles.widgetTitle}>Open this page on your iPhone</p>
                <p className={styles.widgetCopy}>
                  Scan the QR code with the iPhone camera. Safari opens this install guide on the phone you will use.
                </p>
              </div>
              <div className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">2</span>
                <p className={styles.widgetTitle}>Install the build issued to your phone</p>
                <p className={styles.widgetCopy}>
                  Tap <strong>Request an install link</strong> if you do not have one yet. The HotelsVendors team
                  registers the device and sends the direct install link for HOVIN. No App Store account is needed.
                </p>
              </div>
              <div className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">3</span>
                <p className={styles.widgetTitle}>Sign in with your work account</p>
                <p className={styles.widgetCopy}>
                  Use the account your hotel or supplier organisation registered. HOVIN opens the workspace that
                  your role allows — hotel receiving, supplier work, or the network desk.
                </p>
              </div>
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              <div className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">i</span>
                <p className={styles.widgetTitle}>What you need</p>
                <p className={styles.widgetCopy}>
                  iPhone on iOS 17 or later. A work account for a hotel or supplier organisation in the HOVIN pilot.
                  Supplier accounts use the same direct install.
                </p>
              </div>
              <div className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">A</span>
                <p className={styles.widgetTitle}>Android</p>
                <p className={styles.widgetCopy}>
                  An Android build is being prepared. Request the install link and the team will send the Android
                  package for your organisation when it is available.
                </p>
              </div>
              <div className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">?</span>
                <p className={styles.widgetTitle}>Install link not working?</p>
                <p className={styles.widgetCopy}>
                  Contact <a href="mailto:support@hotelsvendors.com" style={{ color: "var(--hg-ivory)" }}>support@hotelsvendors.com</a>{" "}
                  with the phone model and the account email. The team reissues the link for that device.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

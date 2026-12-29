import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { HovinHeroShots } from "@/components/marketing/hovin-hero-shots";
import { HovinInstallQR } from "@/components/marketing/hovin-install-qr";
import { Reveal, ScrollProgress } from "@/components/marketing/hovin-reveal";
import { HovinTour } from "@/components/marketing/hovin-tour";
import { publicPageMetadata } from "@/lib/seo";
import styles from "@/components/marketing/hovin-page.module.css";

const TITLE = "HOVIN App | Hotel Procurement App for Hotels & Suppliers";
const DESCRIPTION =
  "HOVIN by HotelsVendors keeps hotel order placement, authorised sign-off and receiving evidence together on one procurement record for hotels and suppliers.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/hovin"),
  title: { absolute: TITLE },
};

export default function HovinDownloadPage() {
  return (
    <div className={styles.page}>
      <ScrollProgress />
      <section className={styles.hero} aria-labelledby="hovin-brand-title">
        <Reveal>
        <div className={styles.shell}>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <Image
                src="/brand/hovin/hovin-logo.png"
                alt="HOVIN"
                width={280}
                height={86}
                className={styles.wordmark}
                priority
              />
              <p className={styles.eyebrow}>HOVIN · by HotelsVendors</p>
              <h1 id="hovin-brand-title" className={styles.heroTitle}>
                Order placement, sign-off and receiving.
              </h1>
              <p className={styles.heroLead}>
                HOVIN is the hotel procurement app for order placement, authorised sign-off and receiving. Every step
                is recorded against the same procurement record on the phone and the desk.
              </p>
              <div className={styles.heroActions}>
                <Link href="#install" className={styles.ctaPrimary}>
                  Get HOVIN
                </Link>
                <Link href="#tour" className={styles.ctaGhost}>
                  See the app
                </Link>
              </div>
              <div className={styles.heroFacts}>
                <div className={styles.fact}>
                  <strong>Direct install</strong>
                  <span>No App Store — a phone install link issued to your organisation.</span>
                </div>
                <div className={styles.fact}>
                  <strong>One record</strong>
                  <span>The phone and the web desk read the same order.</span>
                </div>
                <div className={styles.fact}>
                  <strong>Scoped by role</strong>
                  <span>Each account sees only the work its role allows.</span>
                </div>
              </div>
            </div>
            <HovinHeroShots />
          </div>
        </div>
        </Reveal>
      </section>

      <div id="tour">
        <Reveal>
          <HovinTour />
        </Reveal>
      </div>

      <section id="install" className={styles.section} aria-labelledby="hovin-install-title">
        <Reveal>
        <div className={styles.shell}>
          <header className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>Install HOVIN</p>
              <h2 id="hovin-install-title">Scan to install on your phone.</h2>
            </div>
            <p>
              HOVIN installs straight onto your phone — no App Store needed. The QR code opens the install guide with
              the steps and the current pilot roll-out.
            </p>
          </header>

          <div className={styles.installGrid}>
            <div className={styles.qrCard}>
              <HovinInstallQR size={148} />
              <div className={styles.qrCopy}>
                <strong>Scan with your phone camera</strong>
                <span>Opens the HOVIN install guide on your phone.</span>
                <span className={styles.qrUrl}>www.hotelsvendors.com/hovin/install</span>
              </div>
            </div>

            <div className={styles.steps}>
              <div className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">1</span>
                <p className={styles.widgetTitle}>Scan the QR code</p>
                <p className={styles.widgetCopy}>
                  Point the iPhone camera at the code. The install guide opens in Safari.
                </p>
              </div>
              <div className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">2</span>
                <p className={styles.widgetTitle}>Install the app directly</p>
                <p className={styles.widgetCopy}>
                  HOVIN is issued to pilot hotel and supplier organisations as a direct phone install. No App Store
                  account is required.
                </p>
              </div>
              <div className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">3</span>
                <p className={styles.widgetTitle}>Sign in with your work account</p>
                <p className={styles.widgetCopy}>
                  Use the account your organisation registered. The phone opens the workspace that role allows.
                </p>
              </div>
              <Link href="/hovin/install" className={styles.ctaGhost} style={{ width: "fit-content" }}>
                Open the install guide
              </Link>
            </div>
          </div>
        </div>
        </Reveal>
      </section>
    </div>
  );
}

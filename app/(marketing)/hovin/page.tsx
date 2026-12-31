import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { HovinHeroShots } from "@/components/marketing/hovin-hero-shots";
import { HovinInstallQR } from "@/components/marketing/hovin-install-qr";
import { Reveal, ScrollProgress, StaggerGroup, StaggerItem } from "@/components/marketing/hovin-reveal";
import { HovinTour } from "@/components/marketing/hovin-tour";
import { HovinSmartLayer } from "@/components/marketing/hovin-smart-layer";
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

      {/* 1 · Hero, black stage: the brand box and the phone crowd carry it */}
      <section className={styles.hero} aria-labelledby="hovin-brand-title">
        <div className={styles.shell}>
          <StaggerGroup className={styles.heroGrid} delay={0.04}>
            <div className={styles.heroCopy}>
              <StaggerItem>
                <div className={styles.brandMark}>
                  <Image
                    src="/brand/hovin/hovin-logo.png"
                    alt="HOVIN"
                    width={280}
                    height={86}
                    className={styles.wordmark}
                    priority
                  />
                </div>
              </StaggerItem>
              <StaggerItem>
                <h1 id="hovin-brand-title" className={styles.heroTitle}>
                  Order placement, sign-off and receiving.
                </h1>
              </StaggerItem>
              <StaggerItem>
                <p className={styles.heroLead}>
                  HOVIN is the hotel procurement app. Every step lands on one
                  procurement record, on the phone and on the desk.
                </p>
              </StaggerItem>
              <StaggerItem>
                <div className={styles.heroActions}>
                  <Link href="#install" className={styles.ctaPrimary}>
                    Get HOVIN
                  </Link>
                  <Link href="#tour" className={styles.ctaGhost}>
                    See the app
                  </Link>
                </div>
              </StaggerItem>
              <StaggerItem>
                <p className={styles.heroNote}>
                  Direct install to your organisation. No App Store. Each account
                  sees only the work its role allows.
                </p>
              </StaggerItem>
            </div>
            <StaggerItem>
              <HovinHeroShots />
            </StaggerItem>
          </StaggerGroup>
        </div>
      </section>

      {/* 2 · Smart layer: the record through five hands, annotated on the phone */}
      <HovinSmartLayer />

      {/* 3 · Tour: sideways rail drives the sticky phone */}
      <div id="tour">
        <HovinTour />
      </div>

      {/* 3 · Install: QR + three compact steps */}
      <section id="install" className={`${styles.section} ${styles.installBand}`} aria-labelledby="hovin-install-title">
        <div className={styles.shell}>
          <Reveal>
            <header className={styles.installHead}>
              <div>
                <p className={styles.label}>Install HOVIN</p>
                <h2 id="hovin-install-title">Scan to install on your phone.</h2>
              </div>
              <p>
                The QR opens the install guide with the steps and the current
                pilot roll-out. No App Store account is involved.
              </p>
            </header>
          </Reveal>

          <div className={styles.installGrid}>
            <Reveal delay={0.08} className={styles.qrCard}>
              <HovinInstallQR size={220} />
              <div className={styles.qrCopy}>
                <strong>Scan with your phone camera</strong>
                <span>Opens the HOVIN install guide on your phone.</span>
                <span className={styles.qrUrl}>www.hotelsvendors.com/hovin/install</span>
              </div>
            </Reveal>

            <StaggerGroup className={styles.steps}>
              <StaggerItem className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">1</span>
                <p className={styles.widgetTitle}>Scan the code</p>
                <p className={styles.widgetCopy}>
                  Point your iPhone camera at the QR code. The install guide
                  opens in Safari.
                </p>
              </StaggerItem>
              <StaggerItem className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">2</span>
                <p className={styles.widgetTitle}>Install directly</p>
                <p className={styles.widgetCopy}>
                  HOVIN is issued to pilot hotel and supplier organisations as a
                  direct phone install.
                </p>
              </StaggerItem>
              <StaggerItem className={styles.widget}>
                <span className={styles.widgetIcon} aria-hidden="true">3</span>
                <p className={styles.widgetTitle}>Sign in and start</p>
                <p className={styles.widgetCopy}>
                  Use the account your organisation registered. HOVIN opens the
                  work your role allows.
                </p>
              </StaggerItem>
            </StaggerGroup>
            <Reveal delay={0.12}>
              <Link href="/hovin/install" className={`${styles.ctaGhost} ${styles.installCta}`}>
                Open the install guide
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4 · Close, black: the honest ask and the human channel */}
      <section className={`${styles.section} ${styles.closeBand}`} aria-labelledby="hovin-close-title">
        <div className={styles.shell}>
          <Reveal className={styles.closeInner}>
            <h2 id="hovin-close-title">Rolling out to pilot organisations.</h2>
            <p>
              HOVIN is issued per organisation: the team registers the phone and
              sends the install link. Questions about your organisation go to a
              person, not a form.
            </p>
            <a className={styles.closeMail} href="mailto:support@hotelsvendors.com">
              support@hotelsvendors.com
            </a>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { HovinStoreBadges } from "@/components/marketing/hovin-store-badges";
import { HovinAppTabsPreview } from "@/components/marketing/hovin-app-tabs-preview";
import { HovinHeroPhones } from "@/components/marketing/hovin-hero-phones";
import { HovinAvailabilityNote } from "@/components/marketing/hovin-availability-note";
import { DownloadQR } from "@/components/marketing/download-qr";
import { getRealSupplierProducts } from "@/lib/catalog/real-supplier-catalog";

const androidUrl = process.env.NEXT_PUBLIC_ANDROID_DOWNLOAD_URL;
const iosUrl = process.env.NEXT_PUBLIC_IOS_DOWNLOAD_URL;

export const metadata = {
  title: "HOVIN mobile companion",
  description: "HOVIN by HotelsVendors. Order placement, authorised sign-off and receiving.",
};

export default function HovinDownloadPage() {
  const catalogProducts = getRealSupplierProducts(4, 1).map((product) => ({
    image: product.productImage,
    label: product.productTitle,
    supplier: product.supplierName,
  }));
  // Only a configured store link can be an install target. Never fall back to this page.
  const appDownloadUrl = iosUrl || androidUrl || null;

  return (
    <div className="mobile-release-page">
      <section className="hovin-brand-hero" aria-labelledby="hovin-brand-title">
        <div className="shell hovin-brand-hero-grid">
          <div className="hovin-brand-copy">
            <Image
              src="/brand/hovin/wordmark-purple.png"
              alt="HOVIN"
              width={280}
              height={86}
              className="hovin-brand-wordmark"
              priority
            />
            <p className="eyebrow">HOVIN · by HotelsVendors</p>
            <h1 id="hovin-brand-title">Order placement, sign-off and receiving.</h1>
            <p className="mobile-release-lead">
              HOVIN is the mobile companion for order placement, authorised sign-off and receiving. Each step
              is shown against the same procurement record.
            </p>
            <div className="mobile-release-actions">
              <Link href="/login?redirect_url=%2Forders%3Fview%3Dreceiving" className="btn btn-blue">
                Open receiving in the workspace
              </Link>
              <Link href="/about" className="btn btn-ghost">
                How an order is recorded
              </Link>
            </div>
            <div className="hovin-store-row">
              <Image
                src="/brand/hovin/app-icon-purple.png"
                alt="HOVIN app icon"
                width={64}
                height={67}
                className="hovin-app-icon"
              />
              <div>
                <p className="hovin-store-caption">Get the companion app</p>
                <HovinStoreBadges />
                <HovinAvailabilityNote available={Boolean(appDownloadUrl)} />
              </div>
              {appDownloadUrl ? (
                <div className="hovin-install-qr">
                  <DownloadQR value={appDownloadUrl} size={78} label="Scan to install" />
                </div>
              ) : null}
            </div>
          </div>
          <figure className="hovin-brand-visual">
            <HovinHeroPhones catalogProducts={catalogProducts} />
            <figcaption>
              HOVIN order, catalogue and receiving product views in iPhone Pro device frames.
            </figcaption>
          </figure>
        </div>
      </section>

      <HovinAppTabsPreview />

      <section className="hv-public-section">
        <div className="shell">
          <div className="hv-public-section-head">
            <div>
              <h2>
                Order placement.
                <br />
                <em>Sign-off and receiving.</em>
              </h2>
            </div>
            <p>
              HOVIN keeps the mobile steps of an authorised purchase together, from placement to sign-off and receiving evidence against the same record.
            </p>
          </div>
          <div className="hv-platform-principles">
            <div>
              <span>01</span>
              <strong>Order placement</strong>
              <p>A purchase is recorded against the same procurement record.</p>
            </div>
            <div>
              <span>02</span>
              <strong>Authorised sign-off</strong>
              <p>Sign-off is recorded against the same purchase record.</p>
            </div>
            <div>
              <span>03</span>
              <strong>Receiving check</strong>
              <p>Receiving records quantities and any differences against the same record.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { HovinStoreBadges } from "@/components/marketing/hovin-store-badges";
import { HovinAppTabsPreview } from "@/components/marketing/hovin-app-tabs-preview";
import { HovinHeroPhones } from "@/components/marketing/hovin-hero-phones";
import { DownloadQR } from "@/components/marketing/download-qr";
import { getRealSupplierProducts } from "@/lib/catalog/real-supplier-catalog";

const androidUrl = process.env.NEXT_PUBLIC_ANDROID_DOWNLOAD_URL;
const iosUrl = process.env.NEXT_PUBLIC_IOS_DOWNLOAD_URL;

export const metadata = {
  title: "HOVIN mobile companion",
  description: "HOVIN by HotelsVendors — intended mobile product scope for order placement, authorized sign-off and receiving. Illustrative product preview, not live functionality.",
};

export default function HovinDownloadPage() {
  const catalogProducts = getRealSupplierProducts(4, 1).map((product) => ({
    image: product.productImage,
    label: product.productTitle,
    supplier: product.supplierName,
  }));
  const appDownloadUrl = iosUrl || androidUrl || "https://www.hotelsvendors.com/hovin";

  return (
    <div className="mobile-release-page">
      <section className="hovin-brand-hero" aria-labelledby="hovin-brand-title">
        <div className="shell hovin-brand-hero-grid">
          <div className="hovin-brand-copy">
            <Image
              src="/brand/hovin/wordmark.jpg"
              alt="HOVIN"
              width={280}
              height={98}
              className="hovin-brand-wordmark"
              priority
            />
            <p className="eyebrow">HOVIN · by HotelsVendors</p>
            <h1 id="hovin-brand-title">Intended for order placement, sign-off and receiving.</h1>
            <p className="mobile-release-lead">
              HOVIN is intended as the mobile companion for order placement, authorized sign-off and receiving. Each step
              is shown against the same procurement record. This page is an illustrative product preview, not a live transaction.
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
                src="/brand/hovin/app-icon.jpg"
                alt="HOVIN app icon"
                width={64}
                height={64}
                className="hovin-app-icon"
              />
              <div>
                <p className="hovin-store-caption">Get the companion app</p>
                <HovinStoreBadges />
                <span className="mobile-release-status hovin-store-note">
                  {androidUrl || iosUrl
                    ? "Store links open the verified distribution path."
                    : "App Store and Google Play icons are ready. Signed release links appear here after verification."}
                </span>
              </div>
              <div className="hovin-install-qr">
                <DownloadQR value={appDownloadUrl} size={78} label="Scan to install" />
              </div>
            </div>
          </div>
          <figure className="hovin-brand-visual">
            <HovinHeroPhones catalogProducts={catalogProducts} />
            <figcaption>
              Illustrative HOVIN order, catalogue and receiving product views in iPhone Pro device frames.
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
                Intended for order placement.
                <br />
                <em>Intended for sign-off and receiving.</em>
              </h2>
            </div>
            <p>
              HOVIN is intended to keep the mobile steps of an authorized purchase together: placement, sign-off and
              receiving evidence against the same record. The exact mobile sign-off sequence is unresolved; these views
              are illustrative and are not a live transaction flow.
            </p>
          </div>
          <div className="hv-platform-principles">
            <div>
              <span>01</span>
              <strong>Order placement · intended</strong>
              <p>The intended scope records a purchase against the same procurement record. Mobile placement is not verified as live here.</p>
            </div>
            <div>
              <span>02</span>
              <strong>Authorized sign-off · intended</strong>
              <p>Sign-off is part of the intended scope. The precise mobile sequence is unresolved and is not presented as a live step.</p>
            </div>
            <div>
              <span>03</span>
              <strong>Receiving check · intended</strong>
              <p>The intended receiving view records quantities and any differences against the same record. Actual receiving links remain in the workspace.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

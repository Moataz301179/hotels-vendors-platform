import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  PackageCheck,
  PackageSearch,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";

import { HeroCarousel } from "@/components/marketing/hero-carousel";
import { NetworkEntry } from "@/components/marketing/network-entry";
import { SignalFolio } from "@/components/marketing/signal-folio";
import heroStyles from "./public-home-hero.module.css";
import styles from "./public-home.module.css";

const categories = [
  { title: "Restaurants & bars", body: "Ingredients, beverage operations, table service and kitchen needs.", image: "/category-food-beverage-v2.jpg", alt: "Hotel food and beverage operating area", group: "Restaurants & bars", icon: ShoppingBag },
  { title: "Housekeeping & laundry", body: "Cleaning consumables, linen, textile care and daily turnover.", image: "/category-housekeeping.png", alt: "Hotel housekeeping room with linen and cleaning supplies", group: "Housekeeping & laundry", icon: Sparkles },
  { title: "Guest rooms & amenities", body: "In-room amenities, replenishment and guest-facing operating supplies.", image: "/category-guest-supplies.png", alt: "Hotel guest amenities prepared for operational use", group: "Guest rooms & amenities", icon: PackageCheck },
  { title: "Engineering & maintenance", body: "Property systems, replacement parts, tools and planned maintenance.", image: "/category-engineering-ffe.png", alt: "Hotel engineering components on a workbench", group: "Engineering & maintenance", icon: Truck },
  { title: "Furniture, fixtures & outdoor", body: "Rooms, lobby, pool, beach and outdoor furnishing requirements.", image: "/category-furniture-fixtures-v2.jpg", alt: "Hotel lobby with sofa seating and fixtures", group: "Furniture, fixtures & outdoor", icon: PackageSearch },
  { title: "Hotel technology", body: "Guest-room controls, connectivity and property systems for reliable hotel operations.", image: "/category-hotel-technology.jpg", alt: "Hotel guest-room technology and connected property equipment", group: "Hotel technology", icon: ShieldCheck },
  { title: "Hotel services", body: "Specialist scopes for maintenance, compliance and operating support.", image: "/hv-workspace-team.webp", alt: "Hotel operations team coordinating service requirements", group: "Hotel services", icon: ShieldCheck },
];

export default function MarketingPage() {
  return (
    <main className={styles.home}>
      <section className={heroStyles.hero} aria-label="HotelsVendors platform introduction">
        <div className={heroStyles.media} aria-hidden="true">
          <Image src="/hero-clean.jpeg" alt="" fill priority sizes="100vw" />
        </div>
        <div className={heroStyles.shell}>
          <div className={heroStyles.topBand}>
            <div className={heroStyles.copy}>
              <p className={heroStyles.meta}>EGYPT · HOSPITALITY PROCUREMENT SOFTWARE</p>
              <h1>We are the full operating network for hotel procurement.</h1>
            </div>
            <div className={heroStyles.brief}>
              <p className={heroStyles.lead}>
                Source, approve, deliver and prove what arrived—on one sealed commercial trail your teams can trust.
              </p>
              <p className={heroStyles.funderOption}>
                A faster route to payment for suppliers: request settlement within 48 hours through an independent network funder, subject to its approval and terms.
              </p>
              <p className={heroStyles.funderOptionNote}>
                HotelsVendors does not lend.{" "}
                <Link href="/solutions/funders">How referrals work</Link>
              </p>
              <div className={heroStyles.actions}>
                <Link href="/platform" className={heroStyles.primary}>
                  See how it works <ArrowRight size={17} />
                </Link>
                <Link href="/hotels/signup" className={heroStyles.secondary}>
                  Register your hotel
                </Link>
              </div>
              <p className={heroStyles.trustLine}>Identity and commercial terms stay sealed until the authorized stage.</p>
            </div>
          </div>
        </div>
      </section>

      <div className={heroStyles.networkPreview}><div className={heroStyles.shell}><SignalFolio /></div></div>

      <section className={styles.carouselSection} aria-labelledby="journeys-title">
        <div className={styles.shell}>
          <Header index="01" title="Every operating area, one accountable path." text="Move from a visual product reference to a controlled requirement, an authorized decision and a verified receiving handoff." />
          <HeroCarousel />
        </div>
      </section>

      <section className={`${styles.section} ${styles.categories}`} aria-labelledby="categories-title">
        <div className={styles.shell}>
          <Header index="02" title="Begin with the operating area behind the request." text="Browse public product references by hotel use. Private Vendor identity, terms and availability stay protected until the authorized workflow permits disclosure." />
          <div className={styles.categoryGrid}>
            {categories.map(({ title, body, image, alt, group, icon: Icon }, index) => (
              <Link href={`/marketplace?category=${encodeURIComponent(group)}`} className={styles.categoryCard} key={title}>
                <figure><Image src={image} alt={alt} fill sizes="(max-width: 650px) 130px, 180px" /></figure>
                <div className={styles.categoryBody}><span><b>{String(index + 1).padStart(2, "0")}</b><Icon size={15} aria-hidden="true" /> Sourcing area</span><h3>{title}</h3><p>{body}</p><b className={styles.categoryAction}>Open area <ArrowRight size={15} /></b></div>
              </Link>
            ))}
          </div>

          <aside className={styles.requirement} aria-label="Sealed requirement">
            <div className={styles.requirementCopy}>
              <p className={styles.requirementEyebrow}>Sealed requirement</p>
              <h3>When the catalogue ends, keep the trail intact.</h3>
              <p>Capture quantity, delivery context and authority on one protected record—before vendor identity is disclosed.</p>
            </div>
            <Link href="/login?redirect_url=%2Fworkspace%2Fmarketplace" className={styles.requirementCta}>
              Open a sealed requirement <ArrowRight size={16} />
            </Link>
          </aside>
        </div>
      </section>

      <NetworkEntry />
    </main>
  );
}

function Header({ index, title, text }: { index: string; title: string; text: string }) {
  return (
    <div className={styles.sectionHeading}>
      <div>
        <span className={styles.sectionIndex}>{index}</span>
        <h2>{title}</h2>
      </div>
      <p>{text}</p>
    </div>
  );
}

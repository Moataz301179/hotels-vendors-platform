"use client";

import Image from "next/image";
import { useId, useState, type KeyboardEvent } from "react";
import { ArrowRight } from "@/components/ui/editorial-marks";
import styles from "./hovin-app-tabs-preview.module.css";

const products = [
  { name: "Arabia Tea", detail: "Food service pack", image: "/catalog/tea.jpg" },
  { name: "Guest Amenities", detail: "Room replenishment", image: "/catalog/guest-amenities.jpg" },
  { name: "Cotton Towels", detail: "Linen & textile", image: "/catalog/bath-towel.jpg" },
  { name: "Coffee Service", detail: "Hospitality supply", image: "/catalog/coffee.jpg" },
] as const;

const features = [
  "Assigned delivery handoffs",
  "Quantity confirmation",
  "Temperature recording",
  "Photo and receipt evidence",
  "Exception and variance notes",
  "Accounts-payable handoff",
] as const;

const screens = [
  {
    code: "01",
    tab: "Hotel",
    eyebrow: "Illustrative receiving workspace",
    title: "The intended hotel view shows work that is ready.",
    nav: ["Inbound", "Scan", "Exceptions", "Handoff"],
  },
  {
    code: "02",
    tab: "Products",
    eyebrow: "Illustrative hospitality catalogue",
    title: "Review product-reference examples.",
    nav: ["Catalogue", "Search", "Requests", "Account"],
  },
  {
    code: "03",
    tab: "Features",
    eyebrow: "Illustrative hotel controls",
    title: "Intended receiving controls stay visible.",
    nav: ["Overview", "Benefits", "Controls", "Support"],
  },
  {
    code: "04",
    tab: "Supplier",
    eyebrow: "Illustrative supplier workspace",
    title: "Intended response, preparation and handoff views.",
    nav: ["Today", "Requests", "Track", "Updates"],
  },
  {
    code: "05",
    tab: "Integration",
    eyebrow: "Illustrative web + mobile",
    title: "The intended record moves between desk and dock.",
    nav: ["Web desk", "HOVIN", "Shared", "Audit"],
  },
] as const;

function CheckMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m3 8.5 3.1 3.1L13 4.8" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function HovinAppTabsPreview() {
  const [active, setActive] = useState(0);
  const id = useId();
  const screen = screens[active];

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = event.key === "ArrowRight"
      ? (index + 1) % screens.length
      : (index - 1 + screens.length) % screens.length;
    setActive(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  }

  return (
    <section className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={styles.shell}>
        <header className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>Inside the intended HOVIN app</p>
            <h2 id={`${id}-title`}>Five illustrative product views. One intended network.</h2>
          </div>
          <p>
            Illustrative product preview of the intended scope: order placement, authorized sign-off, receiving,
            catalogue review and supplier fulfilment. No live order or supplier data.
          </p>
        </header>

        <div className={styles.layout}>
          <div className={styles.tabs} role="tablist" aria-label="HOVIN app screens">
            {screens.map((item, index) => (
              <button
                id={`${id}-tab-${index}`}
                key={item.code}
                type="button"
                role="tab"
                aria-selected={active === index}
                aria-controls={`${id}-panel`}
                tabIndex={active === index ? 0 : -1}
                className={styles.tab}
                onClick={() => setActive(index)}
                onKeyDown={(event) => handleKeyDown(event, index)}
              >
                <span>{item.code}</span>
                <strong>{item.tab}</strong>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>

          <div
            id={`${id}-panel`}
            className={styles.preview}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${active}`}
          >
            {active === 4 ? (
              <div className={styles.integrationScene}>
                <div className={styles.desktopFrame}>
                  <div className={styles.browserBar} aria-hidden="true">
                    <span className={styles.browserDots}><i /><i /><i /></span>
                    <span className={styles.browserUrl}>workspace.hotelsvendors.com/orders/receiving</span>
                    <span>SECURE</span>
                  </div>
                  <div className={styles.desktopApp}>
                    <div className={styles.desktopBrand}>
                      <strong>HOTELSVENDORS</strong>
                      <small>Procurement workspace</small>
                    </div>
                    <aside className={styles.desktopSidebar} aria-hidden="true">
                      <span>Overview</span><span>Requirements</span><span className={styles.sidebarActive}>Receiving</span><span>Invoices</span><span>Evidence</span>
                    </aside>
                    <main className={styles.desktopMain}>
                      <p>RECEIVING CONTROL</p>
                      <h3>PO-EG-0421</h3>
                      <div className={styles.desktopStages}>
                        <span>Purchase approved</span><span>In transit</span><span className={styles.desktopStageActive}>Receiving</span><span>AP handoff</span>
                      </div>
                      <div className={styles.desktopRecord}>
                        <div><span>Delivery</span><strong>Food & beverage</strong></div>
                        <div><span>Payment</span><strong>Example record</strong></div>
                        <div><span>Receiver</span><strong>HOVIN · Dock 02</strong></div>
                        <div><span>Evidence</span><strong>2 items attached</strong></div>
                      </div>
                    </main>
                  </div>
                </div>

                <div className={styles.syncBridge} aria-label="Illustrative shared record">
                  <span>ILLUSTRATIVE HANDOFF</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </div>

                <div className={styles.integratedPhone}>
                  <div className={styles.miniIsland} aria-hidden="true" />
                  <div className={styles.integratedStatus}><span>9:41</span><span>HOVIN</span></div>
                  <div className={styles.integratedHeader}>
                    <span className={styles.integratedWordmark}>
                      <Image src="/brand/hovin/wordmark-purple.png" alt="HOVIN" width={100} height={31} />
                    </span>
                    <span>PREVIEW</span>
                  </div>
                  <div className={styles.integratedBody}>
                    <p>WEB + MOBILE</p>
                    <h3>Intended shared record.</h3>
                    <div className={styles.integratedFact}><span>PO-EG-0421</span><strong>Illustrative</strong></div>
                    <div className={styles.integratedFact}><span>Receiving</span><strong>Example</strong></div>
                    <div className={styles.integratedFact}><span>Evidence</span><strong>Example</strong></div>
                    <button type="button">Preview only <ArrowRight size={13} /></button>
                  </div>
                </div>

                <div className={styles.integrationNotes}>
                  <span><CheckMark /> Web view shows intended approval</span>
                  <span><CheckMark /> HOVIN view shows intended receiving</span>
                  <span><CheckMark /> One intended shared record</span>
                </div>
              </div>
            ) : (
            <div className={styles.device}>
              <span className={styles.volumeButtons} aria-hidden="true" />
              <span className={styles.powerButton} aria-hidden="true" />
              <div className={styles.deviceScreen}>
                <div className={styles.dynamicIsland} aria-hidden="true" />
                <div className={styles.statusBar}>
                  <span>9:41</span>
                  <span className={styles.statusIcons} aria-hidden="true">5G&nbsp;&nbsp;▮</span>
                </div>

                <div className={styles.appHeader}>
                  <span className={styles.wordmark}>
                    <Image src="/brand/hovin/wordmark-purple.png" alt="HOVIN" width={160} height={49} />
                  </span>
                  <div className={styles.headerContext}>
                    <strong>{screen.eyebrow}</strong>
                    <small>HOTELSVENDORS NETWORK</small>
                  </div>
                  <span className={styles.secure}>Example</span>
                </div>

                <div className={styles.screenBody} key={screen.code}>
                  {active === 0 ? (
                    <div className={styles.hotelScreen}>
                      <p className={styles.stage}>GOOD MORNING · CAIRO</p>
                      <h3>Receiving view · illustrative.</h3>
                      <p className={styles.bodyCopy}>The intended view shows assigned handoffs, counted quantities and evidence against the same record.</p>
                      <div className={styles.metricRow}>
                        <div><strong>03</strong><span>Ready</span></div>
                        <div><strong>01</strong><span>Exception</span></div>
                        <div><strong>02</strong><span>Evidence</span></div>
                      </div>
                      <div className={styles.receiptCard}>
                        <span>NEXT HANDOFF</span>
                        <strong>Food & beverage delivery</strong>
                        <small>Illustrative · same record</small>
                        <button type="button">Preview receipt <ArrowRight size={15} /></button>
                      </div>
                      <div className={styles.activityRow}><span>Dock receiving</span><strong>09:30</strong></div>
                      <div className={styles.activityRow}><span>Temperature check</span><strong>Required</strong></div>
                    </div>
                  ) : null}

                  {active === 1 ? (
                    <div className={styles.productsScreen}>
                      <p className={styles.stage}>REVIEWED HOSPITALITY REFERENCES</p>
                      <h3>Hospitality products</h3>
                      <div className={styles.searchField}>Search tea, linen, amenities…</div>
                      <div className={styles.productGrid}>
                        {products.map((product) => (
                          <article key={product.name} className={styles.productCard}>
                            <div className={styles.productImage}>
                              <Image src={product.image} alt="" width={180} height={120} />
                            </div>
                            <strong>{product.name}</strong>
                            <span>{product.detail}</span>
                          </article>
                        ))}
                      </div>
                      <button type="button" className={styles.primaryAction}>Preview catalogue <ArrowRight size={15} /></button>
                    </div>
                  ) : null}

                  {active === 2 ? (
                    <div className={styles.featuresScreen}>
                      <p className={styles.stage}>INTENDED MOBILE ORDER + RECEIVING CONTROLS</p>
                      <h3>Intended controls for the hotel.</h3>
                      <p className={styles.bodyCopy}>Illustrative scope for order placement, authorized sign-off and receiving, with private commercial terms kept in the protected workspace.</p>
                      <div className={styles.featureList}>
                        {features.map((feature) => (
                          <div key={feature}><span className={styles.check}><CheckMark /></span><strong>{feature}</strong></div>
                        ))}
                      </div>
                      <div className={styles.securedNote}><CheckMark /><span>Intended scope · illustrative preview · organization-scoped</span></div>
                    </div>
                  ) : null}

                  {active === 3 ? (
                    <div className={styles.supplierScreen}>
                      <p className={styles.stage}>ILLUSTRATIVE SUPPLIER FULFILMENT</p>
                      <h3>Intended supplier work, in one handoff.</h3>
                      <div className={styles.supplierHero}>
                        <span>OPEN REQUEST</span>
                        <strong>Linen & guest amenities</strong>
                        <small>Values shown are illustrative; no private hotel identity is displayed.</small>
                        <button type="button">Preview request <ArrowRight size={15} /></button>
                      </div>
                      <div className={styles.supplierStats}>
                        <div><strong>02</strong><span>Requests</span></div>
                        <div><strong>01</strong><span>Preparing</span></div>
                      </div>
                      <div className={styles.activityRow}><span>Dispatch record</span><strong>Ready</strong></div>
                      <div className={styles.activityRow}><span>Delivery handoff</span><strong>Pending</strong></div>
                    </div>
                  ) : null}

                  <p className={styles.disclosure}>Illustrative app screens. No live order or supplier data.</p>
                </div>

                <div className={styles.appNav} aria-hidden="true">
                  {screen.nav.map((label, index) => (
                    <span key={label} className={index === 0 ? styles.activeNav : undefined}>{label}</span>
                  ))}
                </div>
                <div className={styles.homeIndicator} aria-hidden="true" />
              </div>
            </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

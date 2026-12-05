import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const hero = readFileSync("components/marketing/home-hero-portfolio.tsx", "utf8");
const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");
const network = readFileSync("components/marketing/network-entry.tsx", "utf8");
const css = readFileSync("components/marketing/network-entry.module.css", "utf8");
const homeCss = readFileSync("app/(marketing)/public-home.module.css", "utf8");

// LEGACY: the NetworkEntry component is no longer mounted on the homepage. Tests below that read
// network-entry.tsx / .module.css cover the unmounted component only, not current homepage coverage.
// Current coverage: HomepageEditorial mounts HomeHeroPortfolio role entry and the registry CTA here;
// the purchase-step and platform-slide tablists belong to their own mounted components.
describe("homepage network entry (legacy unmounted component)", () => {
  it("renders the connected role switchboard instead of three marketing cards", () => {
    expect(page).toContain("HomepageEditorial");
    expect(editorial).toContain("<HomeHeroPortfolio");
    // The seven-slide carousel was removed from the page on purpose (release 82224445).
    expect(editorial).not.toContain("<HomeSlideCarousel />");
    expect(editorial).toContain('aria-labelledby="supplier-network-title"');
    expect(editorial).toContain('href="/suppliers/registry"');
    expect(editorial).toContain('t("home.browseRegistry")');
    expect(editorial).not.toContain('role="tablist"');
    expect(editorial).not.toContain("Choose your network role");
    expect(hero).toContain("data-hero-portfolio");
    expect(hero).toContain('aria-labelledby="home-hero-title"');
    // Approved hero copy (Mozi, 2026-11-29/30): exact title and two lines, no eyebrow.
    expect(hero).toContain('T("The full procurement system built for Egyptian hotels.", "نظام المشتريات الكامل المبني للفنادق المصرية.")');
    expect(hero).toContain('T("Approve your orders in one tap from your mobile app.", "اعتمد طلباتك بلمسة واحدة من تطبيق الموبايل.")');
    expect(hero).toContain('T("Integrated with your ERP.", "متكامل مع نظام الـ ERP لديك.")');
    expect(hero).not.toContain("HOTEL PURCHASING, CONSIDERED");
    expect(hero).not.toContain("Hotel purchasing, considered");
    // Approved flip hero: scroll-linked vertical 3D flip from lobby photo to dashboard + HOVIN phone.
    // marketing pages render no supplier-owned or unlicensed photography
    expect(hero).not.toContain("/atelier-lobby.jpg");
    expect(hero).not.toContain("/assets/suppliers/");
    expect(hero).not.toContain("/catalog-approved/");
    expect(hero).not.toMatch(/<Image[^>]*sup\.image/);
    expect(hero).toContain('<Link href="/solutions/hotels" className={styles.ctaPrimary}>{T("Hotels", "الفنادق")}</Link>');
    expect(hero).toContain('<Link href="/solutions/suppliers" className={styles.ctaSecondary}>{T("Suppliers", "الموردون")}</Link>');
    // Role entry panels stay below the hero.
    expect(hero).toContain('aria-label={T("Who HotelsVendors is for", "لمن صُممت HotelsVendors")}');
    expect(hero).toContain('<p>{T("FOR HOTEL TEAMS", "لفرق الفنادق")}</p>');
    expect(hero).toContain('<Link href="/solutions/hotels">{T("Explore hotel workflows", "استكشف مسارات الفنادق")}</Link>');
    expect(hero).toContain('<p>{T("FOR THE SUPPLY NETWORK", "لشبكة التوريد")}</p>');
    expect(hero).toContain('<Link href="/solutions/suppliers">{T("Explore supplier workflows", "استكشف مسارات الموردين")}</Link>');
    // Fees section removed from the homepage (standing revenue-model rule, Mozi 2026-11-27 + 11-30).
    expect(editorial).not.toContain("planningSection");
    expect(editorial).not.toContain("fee-funding-title");
    // Supplier network heading is Mozi's line with no count prefix.
    expect(editorial).toContain('"Join the biggest supplier network for the hospitality sector in Egypt"');
    expect(hero).not.toContain("joinPath");
  });

  it("keeps self-serve destinations and controlled partner language", () => {
    expect(network).toContain('href: "/hotels/join"');
    expect(network).toContain('href: "/suppliers/signup"');
    expect(network).toContain('href: "/hovin"');
    expect(network).toContain("Carriers and funders enter through controlled partner onboarding.");
    // Sign-in and account creation stay reachable from the public header on every page.
    expect(nav).toContain('href="/login"');
    expect(nav).toContain('href="/register"');
    expect(nav).toContain('href="/auth/continue"');
  });

  it("uses a connected map, a selected-role console, and real keyboard interaction", () => {
    expect(network).toContain('role="tablist"');
    expect(network).toContain('role="tab"');
    expect(network).toContain("ArrowLeft");
    expect(network).toContain("ArrowRight");
    // Rewritten component: a tab strip, one selected-role console, facts list and action link.
    expect(css).toContain(".tabs");
    expect(css).toContain(".tab");
    expect(css).toContain(".console");
    expect(css).toContain(".facts");
    expect(css).toContain(".action");
    expect(network).toContain("styles.action");
  });

  it("keeps the sourcing atlas as editorial rows rather than boxed cards", () => {
    expect(homeCss).toMatch(/\.categoryGrid\s*\{[^}]*grid-template-columns: repeat\(2/s);
    const cardRule = homeCss.match(/\.categoryCard\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(cardRule).toContain("grid-template-columns");
    expect(cardRule).toContain("border-top: 1px solid var(--line)");
    expect(cardRule).not.toContain("border: 1px solid var(--line)");
    expect(cardRule).not.toContain("background: var(--paper-0)");
  });

  it("uses the Atelier mauve palette and none of the old cobalt, ice or OLED tokens", () => {
    // Atelier mauve ground: none of the old cobalt/ice/OLED chrome tokens may come back.
    expect(css).not.toMatch(/var\(--(chrome-oled|cobalt-\d+|ice-\d+)\)/);
    expect(css).toMatch(/#F7F4F6|var\(--hv-/i);
    expect(css).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
    expect(css).not.toMatch(/linear-gradient/i);
  });
});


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
    expect(editorial).toContain("<HomeHeroPortfolio />");
    expect(editorial).toContain("<HomeSlideCarousel />");
    expect(editorial).toContain('aria-labelledby="supplier-network-title"');
    expect(editorial).toContain('href="/suppliers/registry"');
    expect(editorial).toContain('t("home.browseRegistry")');
    expect(editorial).not.toContain('role="tablist"');
    expect(editorial).not.toContain("Choose your network role");
    expect(hero).toContain("data-hero-portfolio");
    expect(hero).toContain('aria-labelledby="home-hero-title"');
    expect(hero).toContain('aria-label={T("Who HotelsVendors is for", "لمن صُممت HotelsVendors")}');
    expect(hero).toContain('<p>{T("FOR HOTEL TEAMS", "لفرق الفنادق")}</p>');
    expect(hero).toContain('<Link href="/solutions/hotels">{T("Explore hotel workflows", "استكشف مسارات الفنادق")}</Link>');
    expect(hero).toContain('<p>{T("FOR THE SUPPLY NETWORK", "لشبكة التوريد")}</p>');
    expect(hero).toContain('<Link href="/solutions/suppliers">{T("Explore supplier workflows", "استكشف مسارات الموردين")}</Link>');
    expect(hero).toContain('<Link href="/platform" className={styles.ctaPrimary}>{T("See the platform", "شاهد المنصة")}</Link>');
    expect(hero).toContain('<Link href="/catalog" className={styles.ctaSecondary}>{T("Browse catalogue", "تصفح الكتالوج")}</Link>');
    expect(hero).toContain('aria-label={T("HOVIN mobile receiving screen. Sample data.", "شاشة الاستلام في تطبيق HOVIN. بيانات توضيحية.")}');
    expect(hero).not.toContain("joinPath");
  });

  it("keeps self-serve destinations and controlled partner language", () => {
    expect(network).toContain('href: "/hotels/signup"');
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

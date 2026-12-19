# HotelsVendors Design Baseline — 2026-12-19

Source revision: `446b16a7c8da9da067911bcfcc47741ceb3f3e52` (`main`, production at time of capture).

This record is transcribed from repository files at that revision. Values are literal source values; no screenshot-derived or remembered values are used.

## Palette tokens

| Token | Literal value | Defined in | Source-stated surface or section |
|---|---|---|---|
| `--pal-black` | `#111111` | `app/palette.css:5` | `Rich Black - dark ground, dark bands`; active code applies it to the cinematic hero ground (`components/marketing/home-cinematic-hero.module.css`, `.hero { background: var(--pal-black); }`), the HOVIN section ground (`components/marketing/home-hovin.module.css`, `.wrap { --hv-ground: var(--pal-black); background: var(--hv-ground); }`), and the category orbit root (`components/marketing/home-category-orbit.module.css`, `.root { background: var(--pal-black); }`). |
| `--pal-stone` | `#4A4A48` | `app/palette.css:6` | `Stone - hero ground (owner card 2026-12-10, replaces rich black behind the hero only)`; consumed by `components/marketing/home-hero-portfolio.module.css` and `components/marketing/category-3d-orbit.module.css`. The active homepage hero component is `home-cinematic-hero.tsx`, whose CSS uses `--pal-black`. |
| `--pal-charcoal` | `#232323` | `app/palette.css:7` | `Charcoal - second dark, nav surface`; source comments apply it to panel/band surfaces, nav, solver board, phone chrome, and audience band. Active selectors include `components/marketing/public-nav.module.css`, `components/marketing/home-hovin.module.css`, and `components/marketing/hovin-hero-phones.module.css`. |
| `--pal-gray` | `#9B9A9A` | `app/palette.css:8` | `Warm Gray - muted text on dark`; active selectors include `components/marketing/home-hovin-screens.module.css`, `components/marketing/public-nav.module.css`, and `components/marketing/hovin-hero-phones.module.css`. |
| `--pal-taupe` | `#B4ACA1` | `app/palette.css:9` | `Stone Taupe - borders, muted text on ivory`; active selectors include `components/marketing/home-category-orbit.module.css`, `components/marketing/home-hovin.module.css`, and `components/marketing/home-cinematic-hero.module.css`. |
| `--pal-ivory` | `#F2EEE8` | `app/palette.css:10` | `Ivory - light ground, text on dark`; active selectors include `components/marketing/home-cinematic-hero.module.css`, `components/marketing/home-hovin.module.css`, and `components/marketing/home-category-orbit.module.css`. |
| `--pal-sage` | `#6E8A5E` | `app/palette.css:11` | `Sage Green - approved totals, ticks, awarded supplier`; active selectors include `components/marketing/home-solver-motion.module.css`, `components/marketing/home-advantage-panels.module.css`, and `components/marketing/hovin-hero-phones.module.css`. |
| `--pal-gold` | `#A67C1E` | `app/palette.css:12` | `Gold - selected navigation and nav hover only; wordmark square is taupe`; consuming files found in `components/marketing/public-nav.module.css`, `components/marketing/home-solver-motion.module.css`, and `components/marketing/home-cost-now.module.css`. |
| `--hovin-brand` | `#7A4E9C` | `app/palette.css:13` | `HOVIN only - the purple of the previous HOVIN wordmark tick (wordmark-purple.png); no other surface may use it`. No consumer was found in `app/` or `components/`; see UNRESOLVED. |
| `--status-ready` | `#6E8A5E` | `app/palette.css:14` | `status colour, only where the content shows the state`; no consumer was found in `app/` or `components/`; see UNRESOLVED. |

## Hero

### Component and assets

Component: `components/marketing/home-cinematic-hero.tsx`. CSS: `components/marketing/home-cinematic-hero.module.css`.

| Image asset | Literal source path | Caption string |
|---|---|---|
| `/hero-entrance.jpg` | `public/hero-entrance.jpg` | `Hotel entrance. Deliveries checked at the door.` |
| `/hero/source/buffet-line.jpeg` | `public/hero/source/buffet-line.jpeg` | `Compare every supplier against the same specification.` |
| `/hero/source/kitchen-cold.jpeg` | `public/hero/source/kitchen-cold.jpeg` | `Compete on clear hotel terms, not back-door undercutting.` |
| `/hero/source/linen-store.jpeg` | `public/hero/source/linen-store.jpeg` | `Pay only for what arrives at your dock.` |
| `/hero/source/amenity-tray.jpeg` | `public/hero/source/amenity-tray.jpeg` | `Turn verified deliveries into cash in 48 hours.` |
| `/hero/source/lobby-marble.jpeg` | `public/hero/source/lobby-marble.jpeg` | `One protected record from request to settlement.` |

### Tint and overlay literals

| Selector / property | Literal value | File |
|---|---|---|
| `.hero` / `background` | `var(--pal-black)` | `components/marketing/home-cinematic-hero.module.css` |
| `.image` / `filter` | `brightness(.48) saturate(.85) contrast(1.05)` | `components/marketing/home-cinematic-hero.module.css` |
| `.scrim` / `background-color` | `color-mix(in srgb, var(--pal-black) 68%, transparent)` | `components/marketing/home-cinematic-hero.module.css` |
| `.scrim` / first `background-image` layer | `radial-gradient(ellipse 85% 70% at 50% 48%, color-mix(in srgb, var(--pal-black) 80%, transparent) 0%, color-mix(in srgb, var(--pal-black) 55%, transparent) 55%, transparent 100%)` | `components/marketing/home-cinematic-hero.module.css` |
| `.scrim` / second `background-image` layer | `linear-gradient(180deg, color-mix(in srgb, var(--pal-black) 55%, transparent) 0%, transparent 35%, color-mix(in srgb, var(--pal-black) 78%, transparent) 100%)` | `components/marketing/home-cinematic-hero.module.css` |
| .hero .title / text-shadow | `0 2px 30px color-mix(in srgb, var(--pal-black) 60%, transparent)` | `components/marketing/home-cinematic-hero.module.css` |
| .hero .lead / text-shadow | `0 1px 18px color-mix(in srgb, var(--pal-black) 70%, transparent)` | `components/marketing/home-cinematic-hero.module.css` |

### Title and subtitle placement

| Selector / property | Literal value | File |
|---|---|---|
| `.hero` / `min-height` | `100svh` | `components/marketing/home-cinematic-hero.module.css` |
| `.hero` / `place-items` | `center` | `components/marketing/home-cinematic-hero.module.css` |
| `.content` / `width` | `min(1100px, calc(100% - 48px))` | `components/marketing/home-cinematic-hero.module.css` |
| `.content` / `padding` | `clamp(96px, 14vh, 160px) 0 clamp(140px, 20vh, 200px)` | `components/marketing/home-cinematic-hero.module.css` |
| `.content` / `text-align` | `center` | `components/marketing/home-cinematic-hero.module.css` |
| `.eyebrow` / `margin` | `0 0 clamp(22px, 3vh, 34px)` | `components/marketing/home-cinematic-hero.module.css` |
| `.hero .title` / `margin` | `0 0 clamp(18px, 2.5vh, 26px)` | `components/marketing/home-cinematic-hero.module.css` |
| `.hero .title` / `font-size` | `clamp(36px, 6.4vw, 80px)` | `components/marketing/home-cinematic-hero.module.css` |
| `.hero .title` / `line-height` | `1.04` | `components/marketing/home-cinematic-hero.module.css` |
| `.hero .lead` / `max-width` | `60ch` | `components/marketing/home-cinematic-hero.module.css` |
| `.hero .lead` / `font-size` | `clamp(16px, 1.6vw, 20px)` | `components/marketing/home-cinematic-hero.module.css` |
| `.hero .lead` / `line-height` | `1.6` | `components/marketing/home-cinematic-hero.module.css` |
| `@media (max-width: 640px)` `.content` / `width` | `calc(100% - 32px)` | `components/marketing/home-cinematic-hero.module.css` |
| `@media (max-width: 640px)` `.title` / `font-size` | `clamp(36px, 11vw, 56px)` | `components/marketing/home-cinematic-hero.module.css` |

### Motion and 3D settings

| Setting | Literal value | File |
|---|---|---|
| frame rotation interval | `6000` ms | `components/marketing/home-cinematic-hero.tsx` |
| frame crossfade transition | `1200ms cubic-bezier(.22,.61,.36,1)` | `components/marketing/home-cinematic-hero.module.css` |
| entrance transition | `700ms cubic-bezier(.22,.61,.36,1)` | `components/marketing/home-cinematic-hero.module.css` |
| entrance delays | `80ms`, `160ms`, `260ms`, `340ms`, `420ms` | `components/marketing/home-cinematic-hero.module.css` |
| starting transform | `translateY(22px)` | `components/marketing/home-cinematic-hero.module.css` |
| scroll cue animation | `cue 2.4s ease-in-out infinite` | `components/marketing/home-cinematic-hero.module.css` |
| 3D transform declarations in hero CSS | none | `components/marketing/home-cinematic-hero.module.css` |
| reduced motion behavior | frame transition disabled; content final state visible; scroll line animation `none` | `components/marketing/home-cinematic-hero.module.css` |

## Category band and orbit

Component: `components/marketing/home-category-orbit.tsx`. CSS: `components/marketing/home-category-orbit.module.css`.

### TypeScript literals

| Name | Literal value | File |
|---|---|---|
| `CARD_W` | `224` | `components/marketing/home-category-orbit.tsx` |
| `CARD_H` | `162` | `components/marketing/home-category-orbit.tsx` |
| `RX_MAX` | `465` | `components/marketing/home-category-orbit.tsx` |
| `RY_MAX` | `295` | `components/marketing/home-category-orbit.tsx` |
| `RZ` | `140` | `components/marketing/home-category-orbit.tsx` |
| `BASE_SPEED` | `0.0075` degrees per millisecond | `components/marketing/home-category-orbit.tsx` |
| initial `stageW` | `1180` | `components/marketing/home-category-orbit.tsx` |
| narrow threshold | `stageW < 640` | `components/marketing/home-category-orbit.tsx` |
| scale floor / cap | `Math.max(0.42, Math.min(1, stageW / 1180))` | `components/marketing/home-category-orbit.tsx` |
| initial orbit angle | `90` | `components/marketing/home-category-orbit.tsx` |
| speed easing factor | `0.06` | `components/marketing/home-category-orbit.tsx` |
| frame delta cap | `50` | `components/marketing/home-category-orbit.tsx` |
| rotateY maximum | `16` degrees | `components/marketing/home-category-orbit.tsx` |
| rotateX maximum | `3` degrees | `components/marketing/home-category-orbit.tsx` |
| opacity range | `0.62` to `1` | `components/marketing/home-category-orbit.tsx` |
| depth scale range | `0.97` to `1` | `components/marketing/home-category-orbit.tsx` |
| active lift duration / easing | `0.35`, `[0.16, 1, 0.3, 1]` | `components/marketing/home-category-orbit.tsx` |
| fallback image `03` | `/hero/source/kitchen-cold.jpeg` | `components/marketing/home-category-orbit.tsx` |
| fallback image `08` | `/poolside.jpg` | `components/marketing/home-category-orbit.tsx` |
| fallback image `09` | `/hero/source/linen-store.jpeg` | `components/marketing/home-category-orbit.tsx` |
| fallback image `10` | `/category-supplier-catalogue.png` | `components/marketing/home-category-orbit.tsx` |

### CSS literals

The complete base CSS file is reproduced byte-for-byte in the preservation appendix below. Principal literal declarations in that file include:

- `.root` padding: `clamp(56px, 7vw, 104px) clamp(16px, 4vw, 48px)` (`components/marketing/home-category-orbit.module.css`)
- `.root` background / color: `var(--pal-black)` / `var(--pal-ivory)` (`components/marketing/home-category-orbit.module.css`)
- `.head` width / margin: `min(1180px, 100%)` / `0 auto clamp(24px, 4vw, 40px)` (`components/marketing/home-category-orbit.module.css`)
- `.lead` color: `color-mix(in srgb, var(--pal-ivory) 72%, var(--pal-black))` (`components/marketing/home-category-orbit.module.css`)
- `.stage` width / perspective: `min(1180px, 100%)` / `1400px` (`components/marketing/home-category-orbit.module.css`)
- card border: `1px solid color-mix(in srgb, var(--pal-taupe) 35%, transparent)` (`components/marketing/home-category-orbit.module.css`)
- card radius / background: `10px` / `var(--pal-charcoal)` (`components/marketing/home-category-orbit.module.css`)
- label band minimum / padding: `max(48px, calc(56px * var(--orbit-s, 1)))` / `calc(8px * var(--orbit-s, 1)) 12px` (`components/marketing/home-category-orbit.module.css`)
- label band background / border: `var(--pal-black)` / `1px solid color-mix(in srgb, var(--pal-taupe) 25%, transparent)` (`components/marketing/home-category-orbit.module.css`)
- narrow grid: `grid-template-columns: 1fr 1fr; gap: 12px` (`components/marketing/home-category-orbit.module.css`)
- narrow card ratio: `4 / 3` (`components/marketing/home-category-orbit.module.css`)
- toggle radius / border: `999px` / `1px solid var(--pal-taupe)` (`components/marketing/home-category-orbit.module.css`)

## HOVIN section

Components: `components/marketing/home-hovin.tsx`, `components/marketing/home-hovin-screens.tsx`, `components/marketing/home-hovin-camera.tsx`, and phone shell `components/marketing/hovin-hero-phones.tsx`.

### Static image assets

| Source path | Repository path | Use |
|---|---|---|
| `/brand/hovin/wordmark-purple.png` | `public/brand/hovin/wordmark-purple.png` | HOVIN wordmark in homepage section |
| `/poolside.jpg` | `public/poolside.jpg` | copy-column plate |
| `/brand/hovin/app-icon-purple.png` | `public/brand/hovin/app-icon-purple.png` | phone shell icon |
| `/brand/hovin/app-icon-light-grey.png` | `public/brand/hovin/app-icon-light-grey.png` | phone shell icon when `set === "final"` and light theme |
| `/catalog/bed-linen.jpg` | `public/catalog/bed-linen.jpg` | catalogue demo tile |
| `/catalog/bath-towel.jpg` | `public/catalog/bath-towel.jpg` | catalogue demo tile |
| `/catalog/tea.jpg` | `public/catalog/tea.jpg` | catalogue demo tile |
| `/catalog/guest-amenities.jpg` | `public/catalog/guest-amenities.jpg` | catalogue demo tile |
| `/catalog/cleaning-supplies.jpg` | `public/catalog/cleaning-supplies.jpg` | `Catalogue_IMG` fallback |

### Phone mockup literals

| Declaration | Literal value | File |
|---|---|---|
| `.phone` final cascade width / max-width | `100%` / `264px` | `components/marketing/hovin-hero-phones.module.css` |
| `.phone` final cascade aspect-ratio | `264 / 560` | `components/marketing/hovin-hero-phones.module.css` |
| `.phone` final cascade padding / border / radius | `3px` / `1px solid var(--pal-gray)` / `26px` | `components/marketing/hovin-hero-phones.module.css` |
| `.phone` final cascade background | `var(--pal-charcoal)` | `components/marketing/hovin-hero-phones.module.css` |
| `.screen` final cascade radius | `23px` | `components/marketing/hovin-hero-phones.module.css` |
| `.dynamicIsland` | `inset-block-start: 11px; width: 58px; height: 17px` | `components/marketing/hovin-hero-phones.module.css` |
| `.statusBar` | `min-height: 36px; padding: 12px 20px 0` | `components/marketing/hovin-hero-phones.module.css` |
| `.homeIndicator` | `width: 66px; height: 4px; margin: 6px auto 8px` | `components/marketing/hovin-hero-phones.module.css` |
| `.wrap` base | `height: 240vh; --hv-ground: var(--pal-black); background: var(--hv-ground)` | `components/marketing/home-hovin.module.css` |
| `.band` final override | `background: var(--pal-ivory)` | `components/marketing/home-hovin.module.css` |

### HOVIN-only colour tokens

- `--hovin-brand` = `#7A4E9C`; defined at `app/palette.css:13`; consumer: none found in `app/` or `components/`.
- `--hovin-logo-blue` = `#B4ACA1`; defined at `app/globals.css:106` and `app/globals.css:6746`; consumer: `components/marketing/hovin-hero-phones.module.css` and `components/marketing/hovin-app-tabs-preview.module.css`.
- `--hovin-logo-blue-hover` = `#B3A1B5`; defined at `app/globals.css:107` and `app/globals.css:6747`; consumer: `components/marketing/hovin-app-tabs-preview.module.css`.

## Homepage section order

| Order | Section | Rendering component | File |
|---|---|---|---|
| 1 | Cinematic hero | `HomeCinematicHero` | `components/marketing/homepage-editorial.tsx` |
| 2 | Systems alignment strip | `HomeFitStrip` | `components/marketing/homepage-editorial.tsx` |
| 3 | HOVIN section | `HomeHovinSection` | `components/marketing/homepage-editorial.tsx` |
| 4 | Solver explanation | inline block in `HomepageEditorial` with `ScrollHeading` | `components/marketing/homepage-editorial.tsx` |
| 5 | Solver motion/showcase | `HomeSolverMotion` | `components/marketing/homepage-editorial.tsx` |
| 6 | What it costs you now | `HomeCostNow` | `components/marketing/homepage-editorial.tsx` |
| 7 | Advantage panels | `HomeAdvantagePanels` | `components/marketing/homepage-editorial.tsx` |
| 8 | Help line | `HomeHelpLine` | `components/marketing/homepage-editorial.tsx` |
| 9 | Registry finale heading | inline block in `HomepageEditorial` with `ScrollHeading` | `components/marketing/homepage-editorial.tsx` |
| 10 | Catalogue/registry evidence counts | `HomeEvidenceCounts` | `components/marketing/homepage-editorial.tsx` |
| 11 | Registered supplier strip | `HomeSupplierStrip` | `components/marketing/homepage-editorial.tsx` |
| 12 | Category orbit | `HomeCategoryOrbit` | `components/marketing/homepage-editorial.tsx` |

Page entry point: `app/(marketing)/page.tsx` renders `HomepageEditorial`; marketing chrome is rendered by `app/(marketing)/layout.tsx`.

## Approved-design image assets

Static asset paths verified in the repository:

- `public/hero-entrance.jpg`
- `public/hero/source/buffet-line.jpeg`
- `public/hero/source/kitchen-cold.jpeg`
- `public/hero/source/linen-store.jpeg`
- `public/hero/source/amenity-tray.jpeg`
- `public/hero/source/lobby-marble.jpeg`
- `public/poolside.jpg`
- `public/category-supplier-catalogue.png`
- `public/buffet-line.jpg`
- `public/solver-decision.jpg`
- `public/catalog/bed-linen.jpg`
- `public/catalog/bath-towel.jpg`
- `public/catalog/tea.jpg`
- `public/catalog/guest-amenities.jpg`
- `public/catalog/cleaning-supplies.jpg`
- `public/brand/hovin/wordmark-purple.png`
- `public/brand/hovin/app-icon-purple.png`
- `public/brand/hovin/app-icon-light-grey.png`

Dynamic image sources: `HomeSupplierStrip` receives supplier images from `supplierMarks[].logo` (`components/marketing/homepage-editorial.tsx` → `components/marketing/home-hero-portfolio.tsx`); `HomeCategoryOrbit` receives `operatingAreas[].image` from `app/(marketing)/page.tsx`. Their literal runtime paths and source chains are resolved below.

## Runtime image source resolution

Resolved read-only from the source at `446b16a7`; no database rows were read or written.

### `operatingAreas[].image`

Source: literal `operatingAreaDefinitions` array in `app/(marketing)/page.tsx`; passed through `buildOperatingAreas()` in the same file and rendered by `HomeCategoryOrbit` from `components/marketing/home-category-orbit.tsx`.

| Code | Area | Source literal image | Resolved image rendered | Repository path |
|---|---|---|---|---|
| 01 | Food and Beverage | /category-food-beverage-v2.jpg | /category-food-beverage-v2.jpg | public/category-food-beverage-v2.jpg |
| 03 | Kitchen equipment | "" | /hero/source/kitchen-cold.jpeg | public/hero/source/kitchen-cold.jpeg |
| 06 | Maintenance & engineering | /category-engineering-ffe.webp | /category-engineering-ffe.webp | public/category-engineering-ffe.webp |
| 07 | Furniture | /category-furniture-fixtures-v2.jpg | /category-furniture-fixtures-v2.jpg | public/category-furniture-fixtures-v2.jpg |
| 08 | Pool and outdoor | "" | /poolside.jpg | public/poolside.jpg |
| 09 | Linen | "" | /hero/source/linen-store.jpeg | public/hero/source/linen-store.jpeg |
| 10 | Packaging and disposables | "" | /category-supplier-catalogue.png | public/category-supplier-catalogue.png |
| 11 | Housekeeping | /category-housekeeping.png | /category-housekeeping.png | public/category-housekeeping.png |

The empty literals are intentional. They resolve through `POOL_FALLBACK` in `components/marketing/home-category-orbit.tsx`: `03` uses `/hero/source/kitchen-cold.jpeg`, `08` uses `/poolside.jpg`, `09` uses `/hero/source/linen-store.jpeg`, and `10` uses `/category-supplier-catalogue.png`.

### `supplierMarks[].logo` and supplier strip images

Source: `data/registry-supplier-logos.json`, filtered by the literal `CURATED_HOME_SUPPLIER_NAMES` list in `lib/registry/registry-supplier-logos.ts`, returned by `getHomepageCuratedSupplierMarks()`, passed as `supplierMarks` by `app/(marketing)/page.tsx`, mapped to `HomeSupplierStrip` in `components/marketing/homepage-editorial.tsx`, and rendered by `components/marketing/home-hero-portfolio.tsx`.

| Supplier name | Literal logo/image path | Repository path |
|---|---|---|
| SinaCola Soft Drinks Company | `/assets/suppliers/sinacola-soft-drinks-company.png` | `public/assets/suppliers/sinacola-soft-drinks-company.png` |
| Taiba Farms / Taiba Chicken | `/assets/suppliers/taiba-farms-taiba-chicken.png` | `public/assets/suppliers/taiba-farms-taiba-chicken.png` |
| Dainty Foods (Al-Tawheed Poultry Products) | `/assets/suppliers/dainty-foods-al-tawheed-poultry-products.png` | `public/assets/suppliers/dainty-foods-al-tawheed-poultry-products.png` |
| Al-Arabia Co. (Farm Freez) | `/assets/suppliers/al-arabia-co-farm-freez.webp` | `public/assets/suppliers/al-arabia-co-farm-freez.webp` |
| Foodina (Ismailia Food Industries Co.) | `/assets/suppliers/foodina-ismailia-food-industries-co.png` | `public/assets/suppliers/foodina-ismailia-food-industries-co.png` |
| El Marwa for Food Industries | `/assets/suppliers/el-marwa-for-food-industries.png` | `public/assets/suppliers/el-marwa-for-food-industries.png` |
| Regina Company for Pasta Industries | `/assets/suppliers/regina-company-for-pasta-industries.png` | `public/assets/suppliers/regina-company-for-pasta-industries.png` |
| Egyptian Swiss Group | `/assets/suppliers/egyptian-swiss-group.png` | `public/assets/suppliers/egyptian-swiss-group.png` |
| Wakalex for Industry and Trade Co. | `/assets/suppliers/wakalex-for-industry-and-trade-co.png` | `public/assets/suppliers/wakalex-for-industry-and-trade-co.png` |
| Arabian Milling & Food Industries | `/assets/suppliers/arabian-milling-food-industries.png` | `public/assets/suppliers/arabian-milling-food-industries.png` |
| Raya FMCG | `/assets/suppliers/raya-fmcg.png` | `public/assets/suppliers/raya-fmcg.png` |
| TCL Overseas (Technical Chemical Laboratories) | `/assets/suppliers/tcl-overseas-technical-chemical-laboratories.png` | `public/assets/suppliers/tcl-overseas-technical-chemical-laboratories.png` |
| Intercare Egypt | `/assets/suppliers/intercare-egypt.jpg` | `public/assets/suppliers/intercare-egypt.jpg` |
| Flora – Pyramids Paper Mills S.A.E | `/assets/suppliers/flora-pyramids-paper-mills-s-a-e.png` | `public/assets/suppliers/flora-pyramids-paper-mills-s-a-e.png` |
| Dandy Tissue | `/assets/suppliers/dandy-tissue.png` | `public/assets/suppliers/dandy-tissue.png` |
| Glory For Paper Tissues | `/assets/suppliers/glory-for-paper-tissues.png` | `public/assets/suppliers/glory-for-paper-tissues.png` |
| Amreya Linens | `/assets/suppliers/amreya-linens.png` | `public/assets/suppliers/amreya-linens.png` |
| Master Nile | `/assets/suppliers/master-nile.png` | `public/assets/suppliers/master-nile.png` |
| Fathy Mahmoud - Egyptian German Porcelain | `/assets/suppliers/fathy-mahmoud-egyptian-german-porcelain.png` | `public/assets/suppliers/fathy-mahmoud-egyptian-german-porcelain.png` |
| Compac Glass Engineering Industries S.A.E | `/assets/suppliers/compac-glass-engineering-industries-s-a-e.png` | `public/assets/suppliers/compac-glass-engineering-industries-s-a-e.png` |
| Cairo Marketing Company (CMC) | `/assets/suppliers/cairo-marketing-company-cmc.png` | `public/assets/suppliers/cairo-marketing-company-cmc.png` |
| KEF - Kitchen Equipment Factory | `/assets/suppliers/kef-kitchen-equipment-factory.png` | `public/assets/suppliers/kef-kitchen-equipment-factory.png` |
| Mayekawa Egypt (Mycom Egypt) | `/assets/suppliers/mayekawa-egypt-mycom-egypt.png` | `public/assets/suppliers/mayekawa-egypt-mycom-egypt.png` |
| Hanimex | `/assets/suppliers/hanimex.png` | `public/assets/suppliers/hanimex.png` |
| Hellen's Group | `/assets/suppliers/hellens.png` | `public/assets/suppliers/hellens.png` |
| Reef Food Industries | `/assets/suppliers/reef-food-industries.webp` | `public/assets/suppliers/reef-food-industries.webp` |

### Computed-but-not-rendered `listedSuppliers` chain

`app/(marketing)/page.tsx` also computes `listedSuppliers={getListedSupplierPhotos()}`. The current strip is not passed that value: `components/marketing/homepage-editorial.tsx` passes `supplierMarks.map(...)` to `HomeSupplierStrip`. For completeness, `getListedSupplierPhotos()` in `lib/registry/listed-supplier-photos.ts` reads `data/supplier-visuals-curated.json` and calls `supplierImageFor()` from `lib/registry/supplier-visuals.ts`, which reads the first image from `data/supplier-visuals.json` for rows with `decision: keep` and `strict: true`.

| Supplier name | Literal image path | Repository path |
|---|---|---|
| A2Z for Furniture | `/suppliers/reg-a2z-for-furniture-ffe-furnitur/hero-e4cff7cf6ad5.webp` | `public/suppliers/reg-a2z-for-furniture-ffe-furnitur/hero-e4cff7cf6ad5.webp` |
| Bubbly | `/suppliers/reg-bubbly-housekeeping/hero-d8aa61e73491.webp` | `public/suppliers/reg-bubbly-housekeeping/hero-d8aa61e73491.webp` |
| Chairs & Co | `/suppliers/reg-chairs-co-ffe-furnitur/hero-2092fd443075.webp` | `public/suppliers/reg-chairs-co-ffe-furnitur/hero-2092fd443075.webp` |
| Compac Glass Engineering Industries S.A.E | `/suppliers/reg-compac-glass-engineering-industries-s-a-e-tableware-bu/hero-f321a2a15fb4.webp` | `public/suppliers/reg-compac-glass-engineering-industries-s-a-e-tableware-bu/hero-f321a2a15fb4.webp` |
| Dark Solution Coffee | `/suppliers/reg-dark-solution-coffee-food-beverag/hero-14996b47b8c7.webp` | `public/suppliers/reg-dark-solution-coffee-food-beverag/hero-14996b47b8c7.webp` |
| El Laith For Packaging and Supplies (Ellaithpacking) | `/suppliers/reg-el-laith-for-packaging-and-supplies-ellaithpacking-packaging-di/hero-52f6c8c27b2c.webp` | `public/suppliers/reg-el-laith-for-packaging-and-supplies-ellaithpacking-packaging-di/hero-52f6c8c27b2c.webp` |
| Genius For Engineering and Plastic Industries | `/suppliers/reg-genius-for-engineering-and-plastic-industries-packaging-di/hero-63238ef77c6b.webp` | `public/suppliers/reg-genius-for-engineering-and-plastic-industries-packaging-di/hero-63238ef77c6b.webp` |
| Juno Pack | `/suppliers/reg-juno-pack-packaging-di/hero-c5058a5debb9.webp` | `public/suppliers/reg-juno-pack-packaging-di/hero-c5058a5debb9.webp` |
| KKE Chemicals | `/suppliers/reg-kke-chemicals-housekeeping/hero-02413f7dc2f7.webp` | `public/suppliers/reg-kke-chemicals-housekeeping/hero-02413f7dc2f7.webp` |
| Misr Elhegaz | `/suppliers/reg-misr-elhegaz-packaging-di/hero-5237a5090f3e.webp` | `public/suppliers/reg-misr-elhegaz-packaging-di/hero-5237a5090f3e.webp` |
| Mostafa Mahmoud Tableware | `/suppliers/reg-mostafa-mahmoud-tableware-packaging-di/hero-f287d4e76858.webp` | `public/suppliers/reg-mostafa-mahmoud-tableware-packaging-di/hero-f287d4e76858.webp` |
| Nabae El Neel (OuDek) | `/suppliers/reg-nabae-el-neel-oudek-food-beverag/hero-10f510d14fc5.webp` | `public/suppliers/reg-nabae-el-neel-oudek-food-beverag/hero-10f510d14fc5.webp` |
| Packhouse | `/suppliers/reg-packhouse-packaging-di/hero-4b7a8594789b.webp` | `public/suppliers/reg-packhouse-packaging-di/hero-4b7a8594789b.webp` |
| Zena Tex | `/suppliers/reg-zena-tex-linen-textil/hero-0d38e5a5b49c.webp` | `public/suppliers/reg-zena-tex-linen-textil/hero-0d38e5a5b49c.webp` |

### Removed image UNRESOLVED entries

The prior UNRESOLVED entries for `operatingAreas[].image`, `supplierMarks[].logo`, and supplier-strip images are resolved by the source chains above and are removed from the UNRESOLVED list.

## Preservation appendix: complete base CSS contents

Files below are existing CSS files changed or deleted by PR #130 at source revision `446b16a7`. Each code block is the complete file content from that revision.

### `components/marketing/home-advantage-panels.module.css`

````css
/* Section 6, the five advantage panels.
   Approved palette only: Paper var(--pal-ivory) · Surface var(--pal-ivory) · Ink var(--pal-black) ·
   Stone var(--pal-taupe) · Secondary var(--pal-gray) · Tint var(--pal-taupe).
   No white grounds, no blue, no gold, no dark-theme branch.
   Logical properties throughout: the Arabic layout is a real RTL layout. */

.root {
  --paper: var(--pal-ivory);
  --surface: var(--pal-ivory);
  --ink: var(--pal-black);
  --stone: var(--pal-taupe);
  --quiet: var(--pal-gray);
  --tint: var(--pal-taupe);
  --serif: var(--font-display, "Plus Jakarta Sans", "SF Pro Display", "SF Pro", sans-serif);
  --sans: "Plus Jakarta Sans", system-ui, sans-serif;

  background: var(--paper);
  color: var(--ink);
  font-family: var(--sans);
  border-block-start: 1px solid var(--stone);
}

/* The deck alternates as it moves down the page: dark, paper, dark, paper, dark.
   On each slide the card that carries the point sits on the opposite ground to
   the slide, so one thing stands out and everything secondary stays quiet. */
.panel {
  --ground: var(--paper);
  --ground-ink: var(--ink);
  --ground-quiet: var(--quiet);
  --ground-stone: var(--stone);
  --card-bg: var(--surface);
  --card-ink: var(--ink);
  --card-quiet: var(--quiet);
  --card-line: var(--stone);
  --card-hair: var(--pal-taupe);
  --card-track: var(--pal-taupe);
  --card-bar: var(--quiet);
  --card-held: var(--pal-taupe);
  --card-accent-bg: var(--ink);
  --card-accent-ink: var(--paper);
  --card-accent-quiet: var(--pal-ivory);

  background: var(--ground);
  color: var(--ground-ink);
}

.panel[data-tone="dark"] {
  --ground: var(--ink);
  --ground-ink: var(--paper);
  --ground-quiet: var(--pal-ivory);
  --ground-stone: var(--pal-ivory);
  --card-bg: var(--paper);
  --card-ink: var(--ink);
  --card-quiet: var(--quiet);
  --card-line: var(--stone);
  --card-hair: var(--pal-taupe);
  --card-track: var(--pal-taupe);
  --card-bar: var(--quiet);
  --card-held: var(--pal-taupe);
  --card-accent-bg: var(--ink);
  --card-accent-ink: var(--paper);
  --card-accent-quiet: var(--pal-ivory);
}

.panel[data-tone="paper"] {
  --card-bg: var(--ink);
  --card-ink: var(--paper);
  --card-quiet: var(--pal-ivory);
  --card-line: var(--pal-ivory);
  --card-hair: var(--pal-ivory);
  --card-track: var(--pal-ivory);
  --card-bar: var(--pal-ivory);
  --card-held: var(--pal-ivory);
  --card-accent-bg: var(--paper);
  --card-accent-ink: var(--ink);
  --card-accent-quiet: var(--pal-black);
}

.panelInner {
  width: min(1320px, 100%);
  margin-inline: auto;
  padding-inline: clamp(20px, 4.5vw, 64px);
  padding-block: clamp(40px, 4.4vw, 64px);
  display: grid;
  grid-template-columns: minmax(280px, 0.85fr) minmax(0, 1.15fr);
  gap: clamp(28px, 4.5vw, 72px);
  align-items: center;
  min-height: min(66svh, 620px);
}

.panel + .panel {
  border-block-start: 1px solid var(--pal-black);
}

/* ---------- text column ---------- */

.copy {
  min-width: 0;
}

.number {
  display: block;
  font-family: var(--serif);
  font-size: clamp(34px, 3.6vw, 54px);
  line-height: 1;
  color: var(--ground-stone);
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.h3 {
  /* globals.css sets a colour on every h3, which beats inheritance and left the
     headline ink-on-ink on the dark panels. Pin it to the panel ground ink. */
  color: var(--ground-ink);
  margin: 12px 0 0;
  font-family: var(--serif);
  font-weight: 600;
  font-size: clamp(28px, 2.9vw, 44px);
  line-height: 1.05;
  letter-spacing: -0.03em;
  max-width: 18ch;
}

.line {
  margin: 14px 0 0;
  font-size: 15.0px;
  line-height: 1.5;
  color: var(--ground-quiet);
  max-width: 42ch;
}

/* ---------- the card ---------- */

.stage {
  min-width: 0;
}

.card {
  background: var(--card-bg);
  color: var(--card-ink);
  border: 1px solid var(--card-line);
}

.cardHead {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 16px 20px;
  border-block-end: 1px solid var(--card-line);
}

.cardTitle {
  font-size: 14.0px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.cardMeta {
  margin-inline-start: auto;
  font-size: 11.5px;
  color: var(--card-quiet);
}

.cardFoot {
  padding: 12px 20px;
  background: var(--card-accent-bg);
  font-size: 12.0px;
  line-height: 1.45;
  color: var(--card-accent-quiet);
}

.cardState {
  padding: 13px 20px;
  background: var(--card-accent-bg);
  color: var(--card-accent-ink);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  text-align: center;
}

.check {
  flex: none;
  color: currentColor;
}

/* ---------- 01 offers ---------- */

.offerStack {
  padding-inline: 0;
}

/* the requirement sits in the header as one set of items; the rows below are
   three suppliers pricing that same set, with the delivered total on the dark */
.offerHead {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 112px 100px 168px;
  align-items: stretch;
  gap: 0;
  padding-inline: 0;
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--card-quiet);
}

.offerHead > span {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 10px 12px 8px;
}

.offerHead > span:nth-child(4) {
  padding-inline: 16px 20px;
  background: var(--card-accent-bg);
  color: var(--card-accent-quiet);
}

.offerRow {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 112px 100px 168px;
  align-items: stretch;
  gap: 0;
}

.offerGoods,
.offerDelivery {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-inline: 12px;
  font-size: 13.0px;
  font-variant-numeric: tabular-nums;
  border-block-end: 1px solid var(--card-hair);
}

.offerDelivery {
  color: var(--card-quiet);
}

.offerWho {
  display: grid;
  align-content: center;
  gap: 3px;
  min-width: 0;
  padding: 16px 20px;
  border-block-end: 1px solid var(--card-hair);
}

.offerRow:last-child .offerWho {
  border-block-end: 0;
}

.offerName {
  font-size: 14.0px;
  font-weight: 500;
}

.offerNote {
  font-size: 11.5px;
  color: var(--quiet);
  font-variant-numeric: tabular-nums;
}

.offerMoney {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 7px;
  padding-inline: 16px 20px;
  background: var(--card-accent-bg);
  color: var(--card-accent-ink);
  border-block-end: 1px solid var(--card-hair);
}

.offerRow:last-child .offerMoney {
  border-block-end: 0;
}

.offerMoney b {
  font-family: var(--serif);
  font-size: clamp(20px, 1.7vw, 26px);
  font-weight: 600;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.offerMoney span {
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--card-accent-quiet);
}

.offerState {
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--card-quiet);
  min-block-size: 1em;
}

/* the awarded row carries the whole card */
.offerRow[data-state="awarded"] {
  background: var(--card-accent-bg);
  color: var(--card-accent-ink);
}

.offerRow[data-state="awarded"] .offerWho,
.offerRow[data-state="awarded"] .offerGoods,
.offerRow[data-state="awarded"] .offerDelivery,
.offerRow[data-state="awarded"] .offerMoney {
  border-block-end-color: transparent;
}

.offerRow[data-state="awarded"] .offerGoods {
  color: var(--card-accent-ink);
}

.offerRow[data-state="awarded"] .offerDelivery {
  color: var(--card-accent-quiet);
}

.offerRow[data-state="awarded"] .offerMoney span,
.offerRow[data-state="awarded"] .offerState {
  color: var(--card-accent-quiet);
}

.offerRow[data-state="awarded"] .offerNote {
  color: var(--card-accent-quiet);
}

.offerRow[data-state="awarded"] .offerState {
  letter-spacing: 0.1em;
}

.offerRow[data-state="lowest"] .offerState {
  color: var(--card-ink);
  font-weight: 600;
}

/* ---------- 02 cost ---------- */

.costBody {
  padding: 0;
}

.costRows {
  display: grid;
}

.costRow {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 132px;
  align-items: stretch;
  border-block-end: 1px solid var(--card-hair);
}

.costRow:last-child {
  border-block-end: 0;
}

.costLabel {
  display: flex;
  align-items: center;
  padding: 13px 20px;
  font-size: 12.5px;
  color: var(--card-quiet);
}

.costValue {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-inline: 16px 20px;
  background: var(--card-accent-bg);
  color: var(--card-accent-ink);
  font-size: 15.0px;
  font-variant-numeric: tabular-nums;
}

.costRow[data-tone="flag"] .costValue {
  font-weight: 700;
}

.barRow {
  display: grid;
  grid-template-columns: 104px minmax(0, 1fr) 96px;
  align-items: stretch;
  gap: 0;
  font-size: 12.5px;
}

.barLabel {
  display: flex;
  align-items: center;
  padding: 10px 0 10px 20px;
  color: var(--card-quiet);
}

.barTrack {
  display: block;
  align-self: center;
  block-size: 18px;
  margin-inline: 14px;
  background: var(--card-track);
}

.barTrack > i {
  display: block;
  block-size: 100%;
  background: var(--card-bar);
}

.barRow[data-tone="flag"] .barTrack > i {
  background: var(--card-accent-bg);
}

.barValue {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-inline: 12px 20px;
  background: var(--card-accent-bg);
  color: var(--card-accent-ink);
  font-variant-numeric: tabular-nums;
  border-block-end: 1px solid var(--card-hair);
}

.barRow:last-of-type .barValue {
  border-block-end: 0;
}

.barRow[data-tone="flag"] .barValue {
  font-weight: 700;
}

.delta {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 16px 20px 18px;
  background: var(--card-accent-bg);
  color: var(--card-accent-ink);
}

.delta b,
.matchState {
  /* the face's word space closes up at small sizes, so "EGP 598" would read as
     "EGP598". Give every money string a real gap. */
  word-spacing: 0.14em;
}

.delta b {
  font-family: var(--serif);
  font-size: clamp(24px, 2.4vw, 34px);
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.delta span {
  font-size: 12.0px;
  line-height: 1.35;
  color: var(--card-accent-quiet);
  max-width: 18ch;
}

/* ---------- 03 matching ---------- */

/* the three documents read as one set of ids, not as tabs */
.docSet {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0;
  inline-size: 100%;
}

.doc {
  font-size: 11px;
  letter-spacing: 0.05em;
  color: var(--card-quiet);
  font-variant-numeric: tabular-nums;
}

[dir="rtl"] .docLatin {
  /* the Arabic conjunction sits flush against the id otherwise */
  margin-inline: 0.22em;
}

.doc:not(:last-child)::after {
  content: "·";
  margin-inline: 8px;
  color: var(--card-line);
}

.matchHead,
.matchRow {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) repeat(3, minmax(0, 52px)) minmax(0, 1fr);
  gap: 0;
  align-items: stretch;
  padding-inline: 20px;
}

.matchHead {
  padding-block: 0;
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--card-quiet);
}

.matchHead > span {
  display: flex;
  align-items: center;
  padding-block: 10px 8px;
}

.matchHead > span:not(:first-child):not(:last-child) {
  justify-content: flex-end;
  padding-inline: 4px;
  background: var(--card-accent-bg);
  color: var(--card-accent-quiet);
  text-align: end;
}

.matchRow {
  padding-block: 0;
  border-block-end: 1px solid var(--card-hair);
  font-size: 13.0px;
  font-variant-numeric: tabular-nums;
}

.matchRow:last-child {
  border-block-end: 0;
}

.matchItem {
  display: flex;
  align-items: center;
  padding: 13px 10px 13px 0;
  font-weight: 500;
}

.matchQty {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-inline: 6px;
  background: var(--card-accent-bg);
  color: var(--card-accent-ink);
  font-variant-numeric: tabular-nums;
}

.matchState {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 13px 0 13px 10px;
  text-align: end;
  font-size: 11.5px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--card-quiet);
}

/* The held row's tint is a band drawn inside the card, so it never meets the
   card's edge: the row keeps its rules full width and the tint sits 6px in. */
.matchRow[data-state="held"] {
  position: relative;
  isolation: isolate;
}

.matchRow[data-state="held"]::before {
  content: "";
  position: absolute;
  inset-block: 0;
  inset-inline: 6px;
  background: var(--card-held);
  z-index: -1;
}

.matchRow[data-state="held"] .matchState {
  color: var(--card-ink);
  font-weight: 700;
}

/* In the held row the three quantities read as one group, and the invoice
   figure that does not match the order and the receipt is the only one at full
   strength, so the value the panel is about is the value that stands out. */
.matchRow[data-state="held"] .matchQty {
  color: var(--card-accent-quiet);
}

.matchRow[data-state="held"] .matchQty[data-mismatch="true"] {
  color: var(--card-accent-ink);
  font-weight: 700;
}

/* ---------- 04 eta ---------- */

.checkList {
  padding: 8px 20px 4px;
}

.checkRow {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-block: 12px;
  border-block-end: 1px solid var(--card-hair);
  font-size: 13.0px;
}

.checkRow:last-child {
  border-block-end: 0;
}

.checkMark {
  display: inline-flex;
  color: var(--card-ink);
}

/* ---------- 05 funding ---------- */

.fundingAmount {
  padding: 18px 20px 4px;
  font-family: var(--serif);
  font-size: clamp(40px, 4vw, 58px);
  line-height: 1;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}

.attachRow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 16px 20px 20px;
}

.attach {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid var(--card-line);
  font-size: 11.5px;
  /* same narrow word space as the money strings: the Arabic label and the
     Latin id would otherwise touch */
  word-spacing: 0.14em;
}

.attachLabel {
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--card-quiet);
}

/* ---------- 390 ---------- */

@media (max-width: 900px) {
  .panelInner {
    grid-template-columns: minmax(0, 1fr);
    min-height: 0;
    padding-block: 40px;
    gap: 20px;
  }

  .h3 {
    max-width: 22ch;
  }

  .offerMoney b {
    font-size: 26.0px;
  }

  .barRow {
    grid-template-columns: 78px minmax(0, 1fr) 66px;
    gap: 6px;
    font-size: 11.5px;
  }

  .barValue {
    padding-inline: 6px;
    font-size: 11px;
  }

  .offerRow,
  .offerHead {
    grid-template-columns: minmax(0, 1fr) 74px 66px 92px;
  }

  .offerHead > span {
    padding-inline: 6px;
    font-size: 11px;
  }

  .offerHead > span:nth-child(4) {
    padding-inline: 10px;
  }

  .offerGoods,
  .offerDelivery {
    padding-inline: 6px;
    font-size: 11px;
  }

  .costRow {
    grid-template-columns: minmax(0, 1fr) 110px;
  }

  .costLabel {
    padding: 11px 14px;
    font-size: 11.5px;
  }

  .costValue {
    padding-inline: 10px;
    font-size: 13.0px;
  }

  .offerMoney {
    padding-inline: 10px;
  }

  .offerMoney b {
    font-size: 20.0px;
  }

  .matchHead,
  .matchRow {
    grid-template-columns: minmax(0, 1fr) repeat(3, 40px) minmax(0, 0.9fr);
    gap: 5px;
    padding-inline: 12px;
  }

  .matchHead {
    font-size: 11px;
    letter-spacing: 0.01em;
  }

  .matchHead > span:not(:first-child):not(:last-child) {
    padding-inline: 1px;
  }

  .matchState {
    font-size: 11px;
  }

  .cardHead,
  .costBody,
  .checkList,
  .attachRow,
  .cardFoot {
    padding-inline: 14px;
  }

  /* the head carries an item name and its unit line: let them stack at 390
     instead of squeezing the unit line into the last 60px */
  .cardHead {
    flex-wrap: wrap;
    row-gap: 3px;
  }

  .cardMeta {
    margin-inline-start: 0;
  }

  /* the requirement line is the proof that all three suppliers priced the same
     basket, so at 390 it gets a readable size and two lines instead of one
     line of 11px that nobody can read */
  .cardHead .doc {
    font-size: 11.5px;
    line-height: 1.5;
  }

  .cardHead .docSet {
    row-gap: 4px;
  }

  /* the offer rows run to the card edge so the money column reads as one
     dark block down the card, not as a floating panel */
  .offerStack {
    padding-inline: 0;
  }

  .fundingAmount {
    padding-inline: 14px;
  }

  /* the delta is the accent block of this card: it runs to both card edges and
     the money line gets the full width so it never breaks mid-figure */
  .costBody {
    padding-inline: 0;
  }

  .barLabel {
    padding-inline-start: 14px;
  }

  .delta {
    flex-wrap: wrap;
    gap: 4px 10px;
    padding: 14px 14px 16px;
  }

  .delta b {
    flex: 1 0 100%;
    font-size: 26.0px;
  }

  .delta span {
    max-width: none;
  }

  .doc {
    font-size: 11px;
  }

  /* at 390 the label would drop onto a line of its own under the chips, so it
     becomes a small label above the chips row instead */
  .attachLabel {
    order: -1;
    flex: 0 0 100%;
    margin-block-end: 2px;
  }
}


/* the phone layout of the offer table: one supplier block at a time, each
   money line on its own row with its own label, so the comparison survives */
.mLabel { display: none; font-style: normal; }

@media (max-width: 900px) {
  .offerHead { display: none; }
  .offerRow {
    grid-template-columns: minmax(0, 1fr);
    gap: 3px;
    padding-block: 12px;
    border-block-start: 1px solid var(--card-hair);
  }
  .offerWho { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .offerGoods,
  .offerDelivery,
  .offerMoney {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  .mLabel {
    display: inline;
    font-size: 11px;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--card-quiet);
  }
}

/* card 03: the headers inside the dark band need real contrast and must sit
   over their own columns */
.matchHead > span:not(:first-child):not(:last-child) {
  color: var(--pal-ivory);
  font-weight: 700;
}

/* Owner design application, 2026-12-08. */

.root { background:var(--pal-ivory); color:var(--pal-black); padding-block:64px; }
.deckShell { width:min(1200px,calc(100% - 40px)); margin-inline:auto; }
.panelInner { display:block; padding:24px; min-height:0; width:100%; box-sizing:border-box; --card-bg:var(--pal-charcoal); --card-ink:var(--pal-ivory); --card-quiet:var(--pal-gray); --card-line:var(--pal-gray); --card-hair:var(--pal-gray); --card-accent-bg:var(--pal-black); --card-accent-ink:var(--pal-sage); }
.line { color:var(--pal-black); font-size:15px; max-width:70ch; margin:0 0 24px; }
.stage { max-width:850px; margin-inline:auto; }
.offerMoney b { color:var(--pal-ivory); }
.offerRow[data-state="awarded"] .offerMoney b { color:var(--pal-sage); }
.cardState { color:var(--pal-sage); }
@media(max-width:720px) { .panelInner { padding:16px; } }

/* Owner pass 2026-12-09: buffet plate above the deck. */
.plateRow { display: flex; gap: 16px; margin: 14px 0 18px; }
.plate { flex: 1 1 0; height: clamp(170px, 26vh, 240px); }

.plateRow { justify-content: center; }
.plate { flex: 0 1 736px; width: min(736px, 100%); }
.plate { flex-basis: 720px; width: min(720px, 100%); }

.plate { flex: 0 0 auto; width: min(722px, 100%); }
.plate img { transform: none !important; }
.check path { stroke: var(--card-ink); fill: none; }

.check { fill: none; }

/* PM/QC pass 2026-12-10: the matching card explains its own process, fills
   its stage instead of floating in empty band, and its quantity columns
   stay centred under their headers at every width. */
.matchCard { display: flex; flex-direction: column; min-height: 420px; }
.matchCard .matchRow { flex: 1; }
.matchCard .cardFoot { margin-top: auto; }
.cardExplain { margin: 0; padding: 12px 20px 2px; font-size: 13px; line-height: 1.5; color: var(--card-quiet); }
.cardSummary { padding: 10px 20px; font-size: 12.5px; line-height: 1.45; color: var(--card-ink); border-block-start: 1px solid var(--card-hair); }
.matchHead, .matchRow { grid-template-columns: minmax(0, 1.2fr) repeat(3, 64px) minmax(0, 1fr); }
.matchHead > span:not(:first-child):not(:last-child), .matchQty { justify-content: center; text-align: center; }
.plate { height: clamp(140px, 20vh, 190px); }
@media (max-width: 720px) {
  .matchHead, .matchRow { grid-template-columns: minmax(0, 1fr) repeat(3, 42px) minmax(0, 0.85fr); gap: 3px; padding-inline: 10px; }
  .matchHead { font-size: 9px; letter-spacing: 0; }
  .matchHead > span:not(:first-child):not(:last-child) { padding-inline: 1px; }
  .matchQty { padding-inline: 2px; }
  .matchCard { min-height: 360px; }
  .cardExplain, .cardSummary { padding-inline: 14px; }
}

/* PM/QC round 2 (2026-12-10): the stack draws every card at the tallest
   panel height, so each panel stretches to fill it and its foot pins to
   the bottom instead of leaving an empty taupe band under the card. */
.panelInner { flex: 1; display: flex; flex-direction: column; }
.stage { flex: 1; display: flex; flex-direction: column; }
.stage .card { flex: 1; }
.cardFoot, .cardState { margin-top: auto; }
.matchCard { min-height: 0; }
@media (max-width: 720px) {
  .matchCard { min-height: 0; }
}

/* PM/QC round 3 (2026-12-10): stretch (not centre) the panel column, make
   every screen card a flex column, and spread each screen's rows over the
   card height so no card carries a dead band inside it. */
.panelInner { align-items: stretch; }
.stage .card { display: flex; flex-direction: column; }
.checkList { flex: 1; display: flex; flex-direction: column; }
.checkRow { flex: 1; align-items: center; }
.costBody { flex: 1; display: flex; flex-direction: column; }
.costRow { flex: 1; align-items: center; }
.delta { margin-top: auto; }
.fundingAmount { flex: 1; display: flex; align-items: center; }

/* PM/QC round 4 (2026-12-10): auto margins defeat flex stretch, so the
   stage takes an explicit capped width and every screen card is the same
   width. The cost rows spread over the card height. */
.stage { width: min(850px, 100%); }
.costRows { flex: 1; display: flex; flex-direction: column; }
.costRow { flex: 1; align-items: stretch; }

/* PM/QC round 5 (2026-12-10): long item names must never slide under the
   quantity columns at mobile widths. */
@media (max-width: 720px) {
  .matchRow { font-size: 12px; }
  .matchItem { padding-inline-end: 4px; overflow-wrap: anywhere; }
}
@media (max-width: 720px) {
  .matchHead, .matchRow { grid-template-columns: minmax(0, 1fr) repeat(3, 38px) minmax(0, 0.85fr); }
}

/* Executive governance suite (owner instruction, 2026-12-10): one heading,
   a 2x2 grid of margin/receiving/tax proof cards, then a full-width
   working-capital split showcase. Palette and card styling unchanged. */
.gridTitle { margin: 0 0 clamp(20px, 3vw, 32px); color: var(--pal-black); font-size: clamp(26px, 3vw, 40px); font-weight: 600; letter-spacing: -0.01em; }
.govGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(16px, 2vw, 28px); align-items: stretch; }
.govCell { display: flex; flex-direction: column; gap: 8px; padding: clamp(18px, 2.2vw, 28px); border: 1px solid var(--pal-taupe); border-radius: 10px; background: var(--pal-ivory); }
.govKicker { margin: 0; font-size: 12px; font-weight: 700; letter-spacing: 0.12em; color: var(--pal-gray); font-variant-numeric: tabular-nums; }
.govTitle { margin: 0; color: var(--pal-black); font-size: clamp(20px, 2vw, 27px); font-weight: 600; line-height: 1.15; letter-spacing: -0.01em; text-wrap: balance; }
.govCell .stage { flex: 1; display: flex; flex-direction: column; }
.fundingShowcase { margin-top: clamp(20px, 2.6vw, 36px); display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); gap: clamp(20px, 3vw, 44px); align-items: center; padding: clamp(22px, 3vw, 40px); border: 1px solid var(--pal-taupe); border-radius: 12px; background: var(--pal-charcoal); }
.fundingCopy { display: grid; gap: 12px; align-content: start; }
.fundingShowcase .govKicker { color: var(--pal-taupe); }
.fundingShowcase .govTitle { color: var(--pal-ivory); }
.fundingBenefit { margin: 0; color: var(--pal-taupe); font-size: 15px; line-height: 1.55; }
.fundingCta { justify-self: start; display: inline-flex; align-items: center; min-height: 46px; padding: 0 26px; margin-top: 6px; background: var(--pal-ivory); color: var(--pal-black); border: 1px solid var(--pal-ivory); font-size: 14px; font-weight: 700; text-decoration: none; }
.fundingCta:hover { background: var(--pal-taupe); border-color: var(--pal-taupe); }
@media (max-width: 900px) {
  .govGrid { grid-template-columns: 1fr; }
  .fundingShowcase { grid-template-columns: 1fr; }
}

/* Executive grid grounding (2026-12-10): the governance cells sit on the
   charcoal ground so the dark proof cards read as designed panels, not
   floating paper. The funding showcase keeps its ivory ground. */
.govGrid { padding: clamp(16px, 2vw, 28px); border-radius: 12px; background: var(--pal-charcoal); }
.fundingShowcase { background: var(--pal-ivory); }
.fundingShowcase .govKicker { color: var(--pal-gray); }
.fundingShowcase .govTitle { color: var(--pal-black); }
.fundingBenefit { color: var(--pal-charcoal); }
.fundingCta { background: var(--pal-black); color: var(--pal-ivory); border-color: var(--pal-black); }
.fundingCta:hover { background: var(--pal-charcoal); border-color: var(--pal-charcoal); color: var(--pal-ivory); }

/* Contrast on the executive grid (2026-12-10): cell grounds are ivory, so
   money values go black, match headers go charcoal, the sage state lines go
   charcoal, and the panel kickers go charcoal. Dark card internals keep
   their accent blocks. */
.govKicker { color: var(--pal-charcoal); }
.fundingShowcase .govKicker { color: var(--pal-charcoal); }
.govCell .offerMoney b { color: var(--pal-black); }
.govCell .offerRow[data-state="awarded"] .offerMoney b { color: var(--pal-black); }
.govCell .offerRow[data-state="awarded"] .offerMoney { background: var(--pal-taupe); }
.govCell .matchHead > span:not(:first-child):not(:last-child) { color: var(--pal-charcoal); }
.govCell .cardState { color: var(--pal-charcoal); }
.fundingShowcase .cardState { color: var(--pal-charcoal); }

/* Precision governance (2026-12-10): protected-amount callout and funding
   legal note. Card colours unchanged. */
.protectedCallout { margin: 12px 0 0; border: 1px solid var(--pal-charcoal); border-radius: 2px; background: var(--pal-taupe); color: var(--pal-black); font-size: 13.5px; font-weight: 700; line-height: 1.45; padding: 10px 14px; }
.fundingNote { margin: 0; font-size: 12.5px; color: var(--pal-gray); }

.fundingNote { color: var(--pal-charcoal); }

/* Governance card rhythm (owner screenshot, 2026-12-10): the earlier round
   spread every cost row and check row over the full card height, so a card
   holding two rows opened dead bands between "Contract rate" and "Quoted".
   Rows now keep their own height and the block centres inside the card,
   with the delta / cleared state pinned to the foot as before. */
.costRows { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.costRow { flex: 0 0 auto; min-height: 56px; align-items: stretch; }
.checkList { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.checkRow { flex: 0 0 auto; min-height: 52px; align-items: center; }

/* Governance ground (owner card, 2026-12-10): the owner's card sits on a
   taupe band with the charcoal proof card directly on it -- no ivory cell
   between. Sage stays on the money figures, which are large; the small
   state line goes ivory so it stays legible at 11.5px. */
.govGrid { background: var(--pal-taupe); }
.govCell { background: transparent; border-color: var(--pal-black); }
.govKicker { color: var(--pal-black); }
.govTitle { color: var(--pal-black); }
.govCell .line { color: var(--pal-black); }
.govCell .offerMoney b { color: var(--pal-ivory); }
.govCell .offerRow[data-state="awarded"] .offerMoney { background: var(--pal-black); }
.govCell .offerRow[data-state="awarded"] .offerMoney b { color: var(--pal-sage); }
.govCell .matchHead > span:not(:first-child):not(:last-child) { color: var(--pal-ivory); }
.govCell .cardState { color: var(--pal-ivory); }

/* The proof card keeps its own charcoal theme inside the cell, so it no
   longer depends on a wrapper that sets the card variables. Money figures
   sit on the black accent block in sage; labels are ivory; quiet text is
   taupe (6.6:1 on charcoal). */
.govCell .card {
  --card-bg: var(--pal-charcoal);
  --card-ink: var(--pal-ivory);
  --card-quiet: var(--pal-taupe);
  --card-line: var(--pal-charcoal);
  --card-hair: var(--pal-taupe);
  --card-accent-bg: var(--pal-black);
  --card-accent-ink: var(--pal-sage);
  --card-accent-quiet: var(--pal-taupe);
  background: var(--pal-charcoal);
  color: var(--pal-ivory);
  border-color: var(--pal-charcoal);
}
.govCell .cardHead { border-color: var(--pal-taupe); }
.govCell .cardState { color: var(--pal-ivory); }
.govCell .matchHead > span:not(:first-child):not(:last-child) { color: var(--pal-ivory); }

/* ---------- 03 / 04 state switches (owner round, 2026-12-11) ----------
   The panel's claim is that a short line waits and a mismatch is caught, so
   each panel now shows both sides of that claim. Two 44px switches, palette
   tokens only, and the failure marked by glyph and weight so it never depends
   on colour alone. */
.panelToggle {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 20px 6px;
}

.toggleBtn {
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid var(--card-ink);
  border-radius: 999px;
  background: transparent;
  color: var(--card-ink);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.toggleBtn[data-on="1"] {
  background: var(--card-ink);
  color: var(--card-bg);
}

.toggleBtn:focus-visible {
  outline: 2px solid var(--card-ink);
  outline-offset: 2px;
}

.checkRow[data-fail="true"] {
  font-weight: 700;
}

.checkRow[data-fail="true"] .checkMark {
  color: var(--card-ink);
}

.cardState[data-fail="true"] {
  color: var(--card-ink);
  font-weight: 700;
}

@media (prefers-reduced-motion: reduce) {
  .toggleBtn { transition: none; }
}
````

### `components/marketing/home-category-orbit.module.css`

````css
/* Hotel Supplies Categories — measured 3D orbital carousel.
   Rectangular cards: photography occupies the top zone in full; the
   category label sits in a solid band below the image and never
   overlays the picture. Type follows the DESIGN.md ramp.
   --orbit-s is set inline from the measured stage scale (1 on desktop,
   >0.42 when scaled down); label type carries documented floors. */

.root {
  position: relative;
  padding: clamp(56px, 7vw, 104px) clamp(16px, 4vw, 48px);
  background: var(--pal-black);
  color: var(--pal-ivory);
  overflow: hidden;
}

.head {
  width: min(1180px, 100%);
  margin: 0 auto clamp(24px, 4vw, 40px);
  text-align: center;
}

.title {
  margin: 0 0 16px;
  color: var(--pal-ivory);
  font-family: var(--font-display), sans-serif;
  font-size: clamp(34px, 4.2vw, 60px);
  font-weight: 500;
  line-height: 1.06;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

.lead {
  margin: 0 auto 24px;
  max-width: 62ch;
  color: color-mix(in srgb, var(--pal-ivory) 72%, var(--pal-black));
  font-size: 17px;
  line-height: 1.55;
  text-wrap: balance;
}

.all {
  display: inline-block;
  color: var(--pal-ivory);
  font-family: var(--font-display), sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-decoration: none;
  border-bottom: 1px solid var(--pal-taupe);
  padding-bottom: 4px;
}

.all:focus-visible {
  outline: 2px solid var(--pal-ivory);
  outline-offset: 3px;
}

/* ---- Stage: measured ellipse, perspective depth ---- */

.stage {
  position: relative;
  width: min(1180px, 100%);
  margin: 0 auto;
  perspective: 1400px;
}

.ring {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
}

/* ---- Rectangular card: image zone + solid label band below ---- */

.card,
.gridCard {
  display: flex;
  flex-direction: column;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--pal-taupe) 35%, transparent);
  border-radius: 10px;
  overflow: hidden;
  background: var(--pal-charcoal);
  cursor: pointer;
  text-align: start;
}

.card {
  position: absolute;
  left: 50%;
  top: 50%;
  transform-style: preserve-3d;
}

.cardActive {
  border-color: color-mix(in srgb, var(--pal-ivory) 85%, transparent);
}

.card:focus-visible,
.gridCard:focus-visible {
  outline: 2px solid var(--pal-ivory);
  outline-offset: 3px;
}

.gridCard:hover {
  border-color: color-mix(in srgb, var(--pal-ivory) 85%, transparent);
}

/* Image zone: the photography, fully visible, never covered by text. */
.media {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
}

.thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

/* Fallback tile when a category has no photography anywhere in the pool. */
.placeholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: var(--pal-charcoal);
  color: color-mix(in srgb, var(--pal-ivory) 55%, transparent);
  font-family: var(--font-display), sans-serif;
  font-size: max(20px, calc(30px * var(--orbit-s, 1)));
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.02em;
}

/* Label band: solid ground under the image, code over the name. */
.labelBar {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 2px;
  min-height: max(48px, calc(56px * var(--orbit-s, 1)));
  padding: calc(8px * var(--orbit-s, 1)) 12px;
  background: var(--pal-black);
  border-top: 1px solid color-mix(in srgb, var(--pal-taupe) 25%, transparent);
}

.code {
  font-family: var(--font-mono), monospace;
  font-size: max(11px, calc(13px * var(--orbit-s, 1)));
  font-weight: 500;
  line-height: 1.3;
  color: var(--pal-taupe);
  font-variant-numeric: tabular-nums;
}

.name {
  color: var(--pal-ivory);
  font-family: var(--font-display), sans-serif;
  font-size: max(12px, calc(15px * var(--orbit-s, 1)));
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
}

/* ---- Narrow screens: same rectangular cards, calm two-column grid ---- */

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  width: min(1180px, 100%);
  margin: 0 auto;
}

.gridCard {
  width: 100%;
  aspect-ratio: 4 / 3;
}

/* ---- Pause / Resume toggle ---- */

.toggle {
  display: block;
  margin: clamp(24px, 4vw, 40px) auto 0;
  padding: 12px 22px;
  border: 1px solid var(--pal-taupe);
  border-radius: 999px;
  background: transparent;
  color: var(--pal-ivory);
  font-family: var(--font-display), sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
}

.toggle:hover {
  background: var(--pal-charcoal);
}

.toggle:focus-visible {
  outline: 2px solid var(--pal-ivory);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .card { transition: none !important; }
}
````

### `components/marketing/home-cinematic-hero.module.css`

````css
/* Cinematic full-bleed hero. All colour comes from locked palette tokens:
   --pal-black (#111), --pal-ivory (#F2EEE8), --pal-taupe (#B4ACA1).
   No new colours, no gradients used as the primary surface. Motion is
   reduced-motion gated and the rotation is pausable. */

.hero {
  position: relative;
  isolation: isolate;
  width: 100%;
  min-height: 100svh;
  display: grid;
  place-items: center;
  overflow: clip;
  background: var(--pal-black);
  color: var(--pal-ivory);
}

/* ---- full-bleed rotating photography ---- */
.media { position: absolute; inset: 0; z-index: -2; overflow: hidden; }
.frame { position: absolute; inset: 0; opacity: 0; transition: opacity 1200ms cubic-bezier(.22,.61,.36,1); will-change: opacity; }
.frame[data-on="1"] { opacity: 1; }
/* Uniform brightness cap: every frame becomes a dark ground so ivory type is
   legible on the bright marble / kitchen plates as well as the dark ones. */
.image { object-fit: cover; object-position: 50% 50%; filter: brightness(.48) saturate(.85) contrast(1.05); }
.scrim {
  position: absolute;
  inset: 0;
  z-index: -1;
  /* Darken the whole frame so ivory type stays legible even on the bright
     marble / kitchen plates. A centred radial pool sits directly behind the
     headline; the vertical and horizontal layers keep the edges grounded.
     Every layer uses only the locked --pal-black token. */
  /* Flat base layer guarantees a dark ground under the type on every plate.
     Colour must be its own property; only gradients may be background layers. */
  background-color: color-mix(in srgb, var(--pal-black) 68%, transparent);
  background-image:
    radial-gradient(ellipse 85% 70% at 50% 48%, color-mix(in srgb, var(--pal-black) 80%, transparent) 0%, color-mix(in srgb, var(--pal-black) 55%, transparent) 55%, transparent 100%),
    linear-gradient(180deg, color-mix(in srgb, var(--pal-black) 55%, transparent) 0%, transparent 35%, color-mix(in srgb, var(--pal-black) 78%, transparent) 100%);
}

/* ---- centred editorial content ---- */
.content {
  width: min(1100px, calc(100% - 48px));
  margin: 0 auto;
  padding: clamp(96px, 14vh, 160px) 0 clamp(140px, 20vh, 200px);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 clamp(22px, 3vh, 34px);
  padding: 8px 16px;
  border: 1px solid color-mix(in srgb, var(--pal-taupe) 55%, transparent);
  border-radius: 999px;
  color: var(--pal-taupe);
  font-family: Montserrat, var(--font-display), sans-serif;
  font-size: clamp(10px, 1vw, 12px);
  font-weight: 700;
  letter-spacing: .16em;
  text-transform: uppercase;
}
.eyebrowMark { width: 6px; height: 6px; border-radius: 50%; background: var(--pal-taupe); flex: none; }

/* Two-class specificity beats the global `.hv-marketing-shell h1` (0,1,1). */
.hero .title {
  margin: 0 0 clamp(18px, 2.5vh, 26px);
  color: var(--pal-ivory);
  font-family: Montserrat, var(--font-display), sans-serif;
  font-size: clamp(36px, 6.4vw, 80px);
  font-weight: 700;
  line-height: 1.04;
  letter-spacing: -.01em;
  text-transform: uppercase;
  text-wrap: balance;
  text-shadow: 0 2px 30px color-mix(in srgb, var(--pal-black) 60%, transparent);
}
.hero .titleAccent { color: var(--pal-ivory); }

.hero .lead {
  margin: 0 0 clamp(28px, 4vh, 40px);
  max-width: 60ch;
  color: color-mix(in srgb, var(--pal-ivory) 88%, var(--pal-taupe));
  font-size: clamp(16px, 1.6vw, 20px);
  line-height: 1.6;
  text-wrap: balance;
  text-shadow: 0 1px 18px color-mix(in srgb, var(--pal-black) 70%, transparent);
}

.actions { display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; }
.ctaPrimary, .ctaGhost {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 54px; padding: 0 30px; border-radius: 4px;
  font-size: 15px; font-weight: 800; text-decoration: none;
  transition: background 180ms ease, color 180ms ease, border-color 180ms ease, transform 180ms ease;
}
.ctaPrimary { background: var(--pal-ivory); color: var(--pal-black); border: 1px solid var(--pal-ivory); }
.ctaPrimary:hover { background: var(--pal-taupe); border-color: var(--pal-taupe); transform: translateY(-2px); }
.ctaGhost { background: transparent; color: var(--pal-ivory); border: 1px solid color-mix(in srgb, var(--pal-ivory) 70%, var(--pal-taupe)); }
.ctaGhost:hover { background: color-mix(in srgb, var(--pal-ivory) 12%, transparent); border-color: var(--pal-ivory); transform: translateY(-2px); }
.hero a:focus-visible, .hero button:focus-visible { outline: 2px solid var(--pal-ivory); outline-offset: 4px; }

.proof {
  list-style: none; margin: clamp(30px, 4vh, 44px) 0 0; padding: 0;
  display: flex; flex-wrap: wrap; gap: 10px; justify-content: center;
}
.proof li {
  padding: 8px 14px; border: 1px solid color-mix(in srgb, var(--pal-taupe) 45%, transparent);
  border-radius: 3px; background: color-mix(in srgb, var(--pal-black) 45%, transparent);
  color: var(--pal-ivory); font-size: 12px; font-weight: 700; letter-spacing: .02em;
  backdrop-filter: blur(6px);
}

/* ---- frame navigation + pause ---- */
.frameNav {
  position: absolute; left: 50%; bottom: clamp(78px, 11vh, 110px); transform: translateX(-50%);
  display: flex; align-items: center; gap: 10px; z-index: 2;
}
.dot {
  width: 44px; height: 3px; padding: 0; border: 0; border-radius: 2px;
  background: color-mix(in srgb, var(--pal-ivory) 35%, transparent);
  cursor: pointer; transition: background 200ms ease, transform 200ms ease;
  transform: scaleX(0.59);
}
.dot[data-on="1"] { background: var(--pal-ivory); transform: scaleX(1); }
.pause {
  margin-inline-start: 10px; padding: 5px 12px; border: 1px solid color-mix(in srgb, var(--pal-taupe) 50%, transparent);
  border-radius: 999px; background: color-mix(in srgb, var(--pal-black) 40%, transparent);
  color: var(--pal-ivory); font-size: 11px; font-weight: 700; cursor: pointer;
  backdrop-filter: blur(6px);
}

/* ---- scroll cue ---- */
.scrollCue {
  position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%);
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  color: var(--pal-taupe); font-size: 10px; letter-spacing: .18em; text-transform: uppercase;
  z-index: 2;
}
.scrollLine { width: 1px; height: 34px; background: color-mix(in srgb, var(--pal-taupe) 70%, transparent); transform-origin: top; }

/* ---- entrance reveal ----
   Content is visible by default. @starting-style supplies the entrance only
   where supported; no script is required for anything to appear. */
.eyebrow, .title, .lead, .actions, .proof {
  opacity: 1; transform: none;
  transition: opacity 700ms cubic-bezier(.22,.61,.36,1), transform 700ms cubic-bezier(.22,.61,.36,1);
}
@starting-style {
  .eyebrow, .title, .lead, .actions, .proof { opacity: 0; transform: translateY(22px); }
}
.isRevealed .eyebrow { transition-delay: 80ms; }
.isRevealed .title { transition-delay: 160ms; }
.isRevealed .lead { transition-delay: 260ms; }
.isRevealed .actions { transition-delay: 340ms; }
.isRevealed .proof { transition-delay: 420ms; }
.isRevealed .scrollLine { animation: cue 2.4s ease-in-out infinite; }
.isRevealed .scrollCue:hover .scrollLine,
.isRevealed .scrollCue:focus-visible .scrollLine { animation-play-state: paused; }
@keyframes cue { 0%,100% { transform: scaleY(.4); opacity: .4; } 50% { transform: scaleY(1); opacity: 1; } }

/* ---- reduced motion: everything visible, nothing moving ---- */
@media (prefers-reduced-motion: reduce) {
  .frame { transition: none; }
  .eyebrow, .title, .lead, .actions, .proof { opacity: 1; transform: none; transition: none; }
  .scrollLine { animation: none; }
}

@media (max-width: 640px) {
  .content { width: calc(100% - 32px); padding-top: 88px; }
  .title { font-size: clamp(36px, 11vw, 56px); }
  .actions { flex-direction: column; width: 100%; }
  .ctaPrimary, .ctaGhost { width: 100%; }
}
````

### `components/marketing/home-cost-now.module.css`

````css
/* Block B: the leakage, stated as mechanism. Rich Black ground separated from
   the hero by a hairline; numbered rows with hairline rules. Gold appears only as the
   square marker before each numeral, on the dark ground. */

.root {
  background: var(--pal-black);
  color: var(--pal-ivory);
  border-block-start: 1px solid var(--pal-taupe);
  font-family: var(--font-sans, system-ui, sans-serif);
}

.shell {
  max-width: 1180px;
  margin: 0 auto;
  padding: clamp(36px, 4vw, 48px) clamp(20px, 4vw, 44px);
}

.root .title {
  margin: 0 0 24px;
  color: var(--pal-ivory);
  font-size: clamp(28px, 3.4vw, 44px);
  line-height: 1.08;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.rows {
  list-style: none;
  margin: 0;
  padding: 0;
}

.row {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: 16px;
  padding: 20px 0;
  border-top: 1px solid var(--pal-taupe);
}

.row:last-child {
  border-bottom: 1px solid var(--pal-taupe);
}

.num {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--pal-ivory);
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding-top: 5px;
}

.num::before {
  content: "";
  flex: none;
  width: 8px;
  height: 8px;
  background: var(--pal-gold);
}

.root .line {
  margin: 0;
  color: var(--pal-ivory);
  font-size: clamp(17px, 1.9vw, 22px);
  line-height: 1.45;
}

@media (max-width: 719px) {
  .row {
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 12px;
  }
}

/* Defect fix: bottom space trimmed so the tallest empty band inside the
   section stays at or under 48px at both widths. */
.shell { padding-block-end: 24px; }
@media (max-width: 719px) {
  .shell { padding-block-end: 16px; }
}

/* Executive grid (owner instruction, 2026-12-10): four leakage cards in a
   4-column desktop / 2-column tablet architectural grid, py rhythm kept. */
.shell { max-width: 1280px; padding-block: clamp(64px, 7vw, 96px); }
.rows { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.row { grid-template-columns: 1fr; align-content: start; gap: 12px; padding: clamp(20px, 2vw, 28px); border: 1px solid color-mix(in srgb, var(--pal-taupe) 45%, transparent); border-radius: 10px; background: color-mix(in srgb, var(--pal-charcoal) 55%, var(--pal-black)); }
.row:last-child { border-bottom: 1px solid color-mix(in srgb, var(--pal-taupe) 45%, transparent); }
@media (max-width: 1100px) { .rows { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .rows { grid-template-columns: 1fr; } }

/* Precision tags (2026-12-10): stakeholder tag + hard cost inside each
   leakage card. Grounds and numerals unchanged. */
.tag { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--pal-taupe); }
.cost { margin: 0; font-size: 14px; line-height: 1.5; color: var(--pal-gray); }

/* Allocation restoration: leakage cards are stone-taupe panels with ink
   type on the Rich Black band (original section ground preserved). */
.row { background: var(--pal-taupe); border: 1px solid var(--pal-taupe); }
.row .num { color: var(--pal-black); }
.row .tag { color: var(--pal-charcoal); }
.row .line { color: var(--pal-black); }
.row .cost { color: var(--pal-charcoal); }
````

### `components/marketing/home-evidence-counts.module.css`

````css
/* Evidence counts: live catalogue and registry figures on the dark ground.
   Server-rendered first paint, refreshed on the client. */

.root {
  padding: clamp(24px, 3vw, 36px) clamp(20px, 4vw, 64px) 0;
}

.grid {
  max-width: 1180px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: clamp(16px, 3vw, 40px);
}

.grid dt {
  margin: 0 0 6px;
  color: var(--pal-taupe);
  font-size: 13px;
  line-height: 1.4;
}

.grid dd {
  margin: 0;
  color: var(--pal-ivory);
  font-size: clamp(26px, 3vw, 38px);
  font-weight: 600;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.caption {
  max-width: 1180px;
  margin: 14px auto 0;
  color: var(--pal-gray);
  font-size: 13px;
  line-height: 1.5;
}

@media (max-width: 719px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .grid dd {
    font-size: 24px;
  }
}

/* Precision proof bar (2026-12-10): 1px hairline cells on the existing
   dark ground. Colours unchanged. */
.grid > div { border: 1px solid color-mix(in srgb, var(--pal-taupe) 55%, transparent); border-radius: 2px; padding: 16px 18px; background: color-mix(in srgb, var(--pal-charcoal) 45%, var(--pal-black)); }

/* Allocation restoration: counts read ink-on-ivory on stone-taupe cells
   with charcoal hairlines. */
.grid > div { background: var(--pal-taupe); border: 1px solid var(--pal-charcoal); }
.grid dt { color: var(--pal-charcoal); }
.grid dd { color: var(--pal-black); }
.caption { color: var(--pal-charcoal); }
````

### `components/marketing/home-hero-portfolio.module.css`

````css
.hero {
  --ink: var(--pal-black);
  --muted: var(--pal-gray);
  --line: var(--pal-taupe);
  --paper: var(--pal-ivory);
  --white: #F2EEE8fff;
  box-sizing: border-box;
  width: 100%;
  margin: 0;
  padding: 0;
  color: var(--ink);
}

/* ===== head: approved title + two lines + role CTAs (no eyebrow) ===== */
.head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 920px;
  margin: 0;
  padding: clamp(40px, 6vw, 72px) clamp(18px, 4vw, 34px) clamp(26px, 3.4vw, 40px);
  text-align: left;
}
.head h1 {
  margin: 0 0 16px;
  max-width: 880px;
  color: var(--ink);
  font-family: var(--hv-serif);
  font-size: clamp(38px, 5.6vw, 64px);
  font-weight: 400;
  letter-spacing: -0.04em;
  line-height: 1.05;
  text-wrap: balance;
}
.head h1 em { color: var(--muted); font-style: normal; font-weight: 600; }
.leadLine {
  margin: 0 0 6px;
  max-width: 640px;
  color: var(--ink);
  font-size: clamp(17px, 2vw, 22px);
  font-weight: 650;
  line-height: 1.4;
  text-wrap: balance;
}
.tagline {
  margin: 0;
  color: var(--muted);
  font-size: clamp(15px, 1.5vw, 18px);
  font-weight: 500;
  font-style: normal;
  letter-spacing: 0.01em;
}
.ctas { display: flex; gap: 12px; margin-top: 26px; flex-wrap: wrap; justify-content: center; }
.ctaPrimary, .ctaSecondary {
  display: inline-flex; align-items: center; justify-content: center; min-width: 150px; min-height: 50px; padding-inline: 26px;
  border: 1px solid var(--ink); font-size: 14.0px; font-weight: 800; text-decoration: none; border-radius: 6px;
  transition: background .2s, color .2s;
}
.ctaPrimary { background: var(--ink); color: var(--pal-ivory); }
.ctaPrimary:hover { background: var(--pal-black); }
.ctaSecondary { background: transparent; color: var(--ink); }
.ctaSecondary:hover { background: var(--white); }
.hero a:focus-visible { outline: 3px solid var(--ink); outline-offset: 4px; }

/* ===== book-cover hero: lobby cover flips up (rotateX, hinged at the top) to reveal the dashboard, then the HOVIN phone pops up beside it ===== */
.book { position: relative; height: 165vh; }
.stage { position: sticky; top: 0; height: 100vh; height: 100svh; width: 100%; max-width: none; margin: 0; padding: 0; overflow: hidden; perspective: 1800px; perspective-origin: 50% 0%; background: var(--pal-taupe); }
.dashLayer { position: absolute; inset: 0; display: grid; place-items: center; padding: 34px clamp(14px, 4vw, 40px) 40px; }
.dash {
  display: grid; grid-template-columns: 170px minmax(0, 1fr); width: min(1080px, 100%); max-height: 100%; overflow: hidden;
  background: var(--pal-ivory); border: 1px solid var(--pal-taupe); border-radius: 14px; will-change: transform;
  box-shadow: none;
}
.appSide { background: var(--pal-black); color: var(--pal-taupe); display: flex; flex-direction: column; gap: 4px; padding: 16px 12px; font-size: 12.5px; }
.appSide b { color: var(--pal-ivory); font-size: 13.0px; letter-spacing: .02em; margin-bottom: 12px; }
.appSide span { padding: 8px 10px; border-radius: 8px; }
.appSide span[data-on="1"] { background: var(--pal-charcoal); color: var(--pal-ivory); }
.dashMain { padding: 14px; background: var(--pal-taupe); min-width: 0; }

.webCard {
  background: var(--pal-ivory); border: 1px solid var(--line); border-radius: 16px; padding: 14px;
  box-shadow: none;
}
.webBar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 4px 4px 14px; }
.webBar strong { font-size: 15.0px; margin-inline-end: 6px; }
.pill { border: 1px solid var(--line); border-radius: 8px; padding: 5px 10px; font-size: 12.0px; color: var(--muted); }
.spacer { flex: 1; }
.demo { font-family: var(--font-mono), monospace; font-size: 11px; font-weight: 700; letter-spacing: 0; text-transform: none; background: var(--ink); color: var(--pal-ivory); padding: 5px 9px; border-radius: 6px; }
.appTag { font-size: 12.0px; font-weight: 700; border: 1px solid var(--line); border-radius: 8px; padding: 5px 10px; }

.chip { font-style: normal; font-family: var(--font-mono), monospace; font-size: 11px; font-weight: 800; letter-spacing: 0; text-transform: none; padding: 2px 7px; border-radius: 99px; white-space: nowrap; vertical-align: middle; }
.chip[data-status="Live"] { background: var(--pal-taupe); color: var(--pal-black); }
.chip[data-status="Partial"] { background: var(--pal-taupe); color: var(--pal-black); }
.chip[data-status="Planned"] { background: var(--pal-taupe); color: var(--pal-black); }

.kpis { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid var(--line); border-radius: 12px; }
.kpis > div { padding: 14px 18px; display: flex; flex-direction: column; gap: 6px; }
.kpis > div + div { border-inline-start: 1px solid var(--line); }
.kpis span { font-size: 12.0px; color: var(--muted); display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.kpis b { font-size: 24.0px; letter-spacing: -.02em; }
.kpis small { font-size: 11px; font-weight: 600; color: var(--muted); letter-spacing: 0; }
.kpiBar { display: block; height: 5px; width: 72%; border-radius: 3px; background: var(--pal-gray); }

.panels { display: grid; grid-template-columns: 1.05fr 1fr; gap: 12px; margin-top: 12px; }
.panelStack { display: grid; gap: 12px; }
.panel { border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; background: var(--white); }
.panel h3 { font-size: 13.0px; font-weight: 800; display: flex; gap: 8px; align-items: center; margin-bottom: 10px; flex-wrap: wrap; }
.rows, .watch { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.rows li { display: flex; justify-content: space-between; gap: 10px; font-size: 12.5px; }
.rows li span { color: var(--muted); }
.rows li b { font-weight: 700; text-align: end; }
.rows li b[data-ok="1"] { color: var(--pal-black); }
.watch li { font-size: 12.5px; padding-inline-start: 14px; position: relative; }
.watch li::before { content: ""; position: absolute; inset-inline-start: 0; top: .45em; width: 7px; height: 7px; border-radius: 50%; background: var(--pal-gray); }
.watch li[data-tone="warn"]::before { background: var(--pal-charcoal); }
.watch li[data-tone="mid"]::before { background: var(--pal-gray); }
.watch li[data-tone="ok"]::before { background: var(--pal-charcoal); }
.foot { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--line); font-size: 11.5px; color: var(--muted); }
.scanZone { margin-top: 14px; border: 1.5px dashed var(--pal-gray); border-radius: 10px; padding: 16px; display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 12.5px; color: var(--muted); }

.cover { background: var(--pal-ivory); border: 1px solid var(--pal-taupe); position: absolute; inset: 0; transform-origin: 50% 0%; backface-visibility: hidden; -webkit-backface-visibility: hidden; will-change: transform; z-index: 3; box-shadow: none; }
.coverPhoto { object-fit: cover; object-position: 50% 45%; }
.coverScrim { position: absolute; inset: 0; background: var(--pal-charcoal); }
.scrollHint {
  position: absolute; z-index: 1; left: 0; right: 0; bottom: 26px; margin: 0; text-align: center;
  font-family: var(--font-mono), monospace; font-size: 11px; letter-spacing: 0; text-transform: none; color: var(--muted);
}

/* phone pops up beside the dashboard, never covering its middle */
.phoneSlot { position: absolute; inset-inline-end: clamp(8px, 3vw, 40px); bottom: 7vh; transform: translateY(115%) scale(.82); opacity: 0; z-index: 2; display: grid; justify-items: center; gap: 8px; will-change: transform, opacity; }
.phoneCap { font-size: 11.5px; font-weight: 700; color: var(--pal-black); background: var(--pal-ivory); border: 1px solid var(--pal-taupe); border-radius: 99px; padding: 5px 12px; display: flex; gap: 8px; align-items: center; white-space: nowrap; }
.phoneCap span { color: var(--pal-gray); font-weight: 600; }
.legend { position: absolute; left: 0; right: 0; bottom: 14px; margin: 0; z-index: 1; padding-inline: 20px; text-align: center; font-size: 12.0px; color: var(--muted); }

/* ===== below the flip: role cards + ETA trust ===== */
.belowFold { width: min(1240px, 100%); margin: 0 auto; padding: clamp(34px, 5vw, 56px) clamp(18px, 4vw, 34px) clamp(30px, 4vw, 48px); }
.infoGrid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  max-width: 1120px;
  margin-inline: auto;
  border: 1px solid var(--line);
  border-radius: 16px;
  overflow: hidden;
  background: var(--line);
}
.infoPanel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px 24px;
  align-items: end;
  min-width: 0;
  padding: clamp(20px, 2.6vw, 30px);
  background: var(--pal-ivory);
}
.infoPanel p {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--muted);
  font-family: var(--font-mono), monospace;
  font-size: 11px;
  font-weight: 750;
  letter-spacing: .14em;
}
.infoPanel h2 {
  margin: 0;
  font-family: var(--hv-serif);
  font-size: clamp(24px, 2.4vw, 34px);
  font-weight: 400;
  line-height: 1.12;
  letter-spacing: -.03em;
  color: var(--pal-ivory); /* dark ground card: own colour, does not rely on the blanket heading rule */
}
.infoPanel span {
  grid-column: 1 / -1;
  max-width: 54ch;
  color: var(--muted);
  font-size: 14.0px;
  line-height: 1.65;
}
.infoPanel a {
  grid-column: 1 / -1;
  width: max-content;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  color: var(--ink);
  font-size: 13.0px;
  font-weight: 750;
  text-underline-offset: 5px;
  text-decoration-color: var(--muted);
}
.etaTrust { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 20px auto 0; color: var(--pal-charcoal); font-size: 0.8125rem; letter-spacing: 0.01em; }
.etaTrust img { display: block; width: 26px; height: 26px; }

@media (max-width: 860px) {
  .book { height: 360vh; }
  .dashLayer { padding: 74px 12px 120px; align-items: start; }
  .dash { grid-template-columns: 1fr; }
  .appSide { display: none; }
  .dashMain .panels { grid-template-columns: 1fr; }
  .dashMain .panelStack .panel:last-child, .dashMain .scanZone { display: none; }
  .dashMain .kpis > div { padding: 10px 10px; }
  .dashMain .kpis b { font-size: 17.0px; }
  .dashMain .kpis small { display: none; }
  .phoneSlot { inset-inline-end: 0; left: 0; right: 0; margin-inline: auto; width: max-content; bottom: 3.5vh; }
  .legend { bottom: 4px; font-size: 11px; }
  .infoGrid { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .head { padding-top: 40px; }
  .head h1 { font-size: clamp(34px, 10.5vw, 46px); line-height: 1.06; }
  .ctas { width: 100%; }
  .ctaPrimary, .ctaSecondary { flex: 1 1 145px; }
  .dashMain .kpis { grid-template-columns: repeat(3, 1fr); }
  .dashMain .kpis > div + div { border-inline-start: 1px solid var(--pal-taupe); border-top: 0; }
  .dashMain .kpis span { font-size: 11px; }
  .dashMain .webBar { gap: 5px; }
  .appTag { display: none; }
}

/* ===== Mozi's final dashboard colours (phonemsg-01M8H5GRWVF43RTENMEFRDEP1W), allocation per the picker mock source. Values exactly as given. ===== */
.stage { background: var(--pal-taupe); }
.dash {
  --d-page: var(--pal-black); --d-side: var(--pal-black); --d-side-text: var(--pal-ivory); --d-side-active: var(--pal-charcoal); --d-side-icon: var(--pal-taupe);
  --d-card: var(--pal-black); --d-border: var(--pal-taupe); --d-text: var(--pal-ivory); --d-muted: var(--pal-gray); --d-accent: var(--pal-black); --d-accent-text: var(--pal-ivory);
  --d-chart: var(--pal-charcoal); --d-grid: var(--pal-black); --d-s1: var(--pal-ivory); --d-s2: var(--pal-gray); --d-s3: var(--pal-charcoal);
  --d-ok: var(--pal-gray); --d-warn: var(--pal-gray); --d-bad: var(--pal-charcoal); --d-tab-idle: var(--pal-charcoal); --d-tab-active: var(--pal-black); --d-icon: var(--pal-taupe);
  --ic-cart: url("data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22black%22%20stroke-width=%221.8%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22%3E%3Cpath%20d=%22M3%204h2l2%2012h11l2-8H6M9%2020h.01M17%2020h.01%22/%3E%3C/svg%3E");
  --ic-check: url("data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22black%22%20stroke-width=%221.8%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22%3E%3Cpath%20d=%22M5%2012l5%205%209-10%22/%3E%3C/svg%3E");
  --ic-box: url("data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22black%22%20stroke-width=%221.8%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22%3E%3Cpath%20d=%22M3%207l9-4%209%204v10l-9%204-9-4zM12%2011v10%22/%3E%3C/svg%3E");
  --ic-doc: url("data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22black%22%20stroke-width=%221.8%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22%3E%3Cpath%20d=%22M6%203h9l4%204v14H6zM14%203v5h5M9%2013h7M9%2017h7%22/%3E%3C/svg%3E");
  --ic-users: url("data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22black%22%20stroke-width=%221.8%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22%3E%3Cpath%20d=%22M16%2020v-2a4%204%200%2000-4-4H7a4%204%200%2000-4%204v2M9.5%2010a3.5%203.5%200%20100-7%203.5%203.5%200%20000%207M21%2020v-2a4%204%200%2000-3-3.9%22/%3E%3C/svg%3E");
  background: var(--d-page); border-color: var(--d-border); color: var(--d-text);
}
.appSide { background: var(--d-side); color: var(--d-side-text); }
.appSide b { color: var(--d-side-text); }
.appSide span { display: flex; align-items: center; gap: 8px; }
.appSide span::before { content: ""; width: 16px; height: 16px; flex: none; background: var(--d-side-icon); -webkit-mask: var(--ic-cart) center / contain no-repeat; mask: var(--ic-cart) center / contain no-repeat; }
.appSide span:nth-of-type(2)::before { -webkit-mask-image: var(--ic-check); mask-image: var(--ic-check); }
.appSide span:nth-of-type(3)::before { -webkit-mask-image: var(--ic-box); mask-image: var(--ic-box); }
.appSide span:nth-of-type(4)::before { -webkit-mask-image: var(--ic-doc); mask-image: var(--ic-doc); }
.appSide span:nth-of-type(5)::before { -webkit-mask-image: var(--ic-users); mask-image: var(--ic-users); }
.appSide span[data-on="1"] { background: var(--d-side-active); color: var(--d-side-text); }
.dashMain { background: var(--d-page); }
.dashMain .webCard { background: transparent; border: 0; padding: 0; color: var(--d-text); box-shadow: none; }
.dashMain .webBar { row-gap: 0; padding: 0; }
.dashMain .webBar strong { order: 1; color: var(--d-text); margin-bottom: 10px; }
.dashMain .webBar .spacer { order: 2; margin-bottom: 10px; }
.dashMain .webBar .demo { order: 3; margin-bottom: 10px; }
.dashMain .webBar .appTag { order: 4; margin-bottom: 10px; }
.dashMain .webBar::before { content: ""; order: 5; flex-basis: 100%; height: 0; }
.dashMain .webBar .pill { order: 6; border: 0; border-radius: 0; background: transparent; padding: 8px 2px; margin-inline-end: 14px; color: var(--d-tab-idle); font-weight: 400; }
.dashMain .webBar .pill:nth-of-type(1) { color: var(--d-tab-active); font-weight: 600; box-shadow: none; }
.dashMain .webBar::after { content: ""; order: 8; flex-basis: 100%; height: 1px; background: var(--d-border); }
.dashMain .appTag { background: var(--d-accent); color: var(--d-accent-text); border: 0; }
.dashMain .demo { background: var(--d-accent); color: var(--d-accent-text); }
.dashMain .kpis { border: 0; gap: 10px; margin-top: 12px; }
.dashMain .kpis > div { background: var(--d-card); border: 1px solid var(--d-border); border-radius: 10px; }
.dashMain .kpis > div + div { border-inline-start: 1px solid var(--d-border); }
.dashMain .kpis > div::before { content: ""; width: 18px; height: 18px; background: var(--d-icon); -webkit-mask: var(--ic-check) center / contain no-repeat; mask: var(--ic-check) center / contain no-repeat; }
.dashMain .kpis > div:nth-child(2)::before { -webkit-mask-image: var(--ic-doc); mask-image: var(--ic-doc); }
.dashMain .kpis > div:nth-child(3)::before { -webkit-mask-image: var(--ic-box); mask-image: var(--ic-box); }
.dashMain .kpis b, .dashMain .panel h3, .dashMain .rows li b { color: var(--d-text); }
.dashMain .kpis span, .dashMain .kpis small, .dashMain .rows li span, .dashMain .foot, .dashMain .scanZone { color: var(--d-muted); }
.dashMain .kpiBar { background: var(--pal-charcoal); animation: kpiBreathe 3.2s ease-in-out 1 alternate; }
.dashMain .chartCard { margin-top: 10px; background: var(--d-chart); border: 1px solid var(--d-border); border-radius: 10px; padding: 8px 12px 4px; }
.dashMain .chartCard > span { display: block; font-size: 11px; color: var(--d-muted); }
.dashMain .chartCard svg { display: block; width: 100%; height: 64px; }
.dashMain .chartCard .g { stroke: var(--d-grid); stroke-width: 1; vector-effect: non-scaling-stroke; }
.dashMain .chartCard .l { fill: none; stroke-width: 2.5; vector-effect: non-scaling-stroke; stroke-linejoin: round; stroke-dasharray: 420; stroke-dashoffset: 420; animation: chartDraw 3.4s ease-out forwards; }
.dashMain .chartCard .l1 { stroke: var(--d-s1); stroke-width: 3; }
.dashMain .chartCard .l2 { stroke: var(--d-s2); stroke-width: 2; animation-delay: .45s; }
.dashMain .chartCard .l3 { stroke: var(--d-s3); stroke-width: 1.5; stroke-dasharray: 7 6; stroke-dashoffset: 0; animation: none; }
.dashMain .panel { background: var(--d-card); border-color: var(--d-border); }
.dashMain .foot { border-top-color: var(--d-border); }
.dashMain .scanZone { border-color: var(--d-muted); }
.dashMain .rows li b[data-tone] { border: 1px solid currentColor; border-radius: 99px; padding: 2px 10px; font-size: 11.5px; font-weight: 600; }
.dashMain .rows li b[data-tone="ok"] { color: var(--d-ok); }
.dashMain .rows li b[data-tone="warn"] { color: var(--d-warn); }
.dashMain .rows li b[data-tone="bad"] { color: var(--d-bad); }
.dashMain .watch li { color: var(--d-text); }
.dashMain .watch li::before { background: var(--d-muted); }
.dashMain .watch li[data-tone="warn"]::before { background: var(--d-bad); }
.dashMain .watch li[data-tone="mid"]::before { background: var(--d-warn); }
.dashMain .watch li[data-tone="ok"]::before { background: var(--d-ok); }
.dashMain .chip, .phoneCap .chip { background: transparent; border: 1px solid currentColor; }
.dashMain .chip[data-status="Live"] { color: var(--d-ok); }
.dashMain .chip[data-status="Partial"], .phoneCap .chip[data-status="Partial"] { color: var(--d-warn); }
.dashMain .chip[data-status="Planned"] { color: var(--d-muted); }
.phoneCap { background: var(--pal-black); border-color: var(--pal-taupe); color: var(--pal-ivory); }
.phoneCap span { color: var(--pal-gray); }
.legend { color: var(--pal-gray); }
@keyframes chartDraw { to { stroke-dashoffset: 0; } }
@keyframes kpiBreathe { from { opacity: .82; } to { opacity: 1; } }

@media (max-width: 560px) {
  .dashMain .chartCard { margin-top: 8px; padding: 6px 10px 2px; }
  .dashMain .chartCard svg { height: 26px; }
}

@media (prefers-reduced-motion: reduce) {
  .book { height: auto; }
  .stage { position: static; height: auto; overflow: visible; perspective: none; display: flex; flex-direction: column; }
  .cover { position: relative; inset: auto; height: 78vh; transform: none !important; order: 0; box-shadow: none; }
  .dashLayer { position: relative; inset: auto; order: 1; padding: 32px clamp(14px, 4vw, 40px) 24px; display: flex; flex-direction: column; align-items: center; gap: 24px; }
  .dash { transform: none !important; }
  .phoneSlot { position: static; transform: none !important; opacity: 1 !important; width: auto; }
  .legend { position: static; margin-top: 8px; }
  .dashMain .chartCard .l { animation: none; stroke-dashoffset: 0; }
  .dashMain .kpiBar { animation: none; }
  .ctaPrimary, .ctaSecondary { transition: none; }
}

/* ===== listed-supplier photo strip (moving marquee) ===== */
.strip { width: min(1240px, calc(100% - 48px)); margin: 0 auto clamp(62px, 8vw, 96px); padding-top: 22px; border-top: 1px solid var(--line); }
.stripLabel { text-align: center; font-size: 12.0px; font-weight: 700; letter-spacing: .02em; color: var(--muted); margin-bottom: 16px; }
.viewport { overflow: hidden; mask-image: var(--pal-black); }
.track { display: flex; gap: 10px; width: max-content; animation: heroMarquee 48s linear 1; }
.viewport:hover .track { animation-play-state: paused; }
.tile { flex: none; display: flex; align-items: center; justify-content: center; margin: 0; background: var(--pal-ivory); border-radius: 8px; padding: 10px 18px; }
.tilePhoto { display: block; width: auto; height: 40px; max-width: 150px; object-fit: contain; flex: none; }
.tile figcaption { font-size: 13.0px; font-weight: 800; line-height: 1.25; color: var(--ink); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
@keyframes heroMarquee { to { transform: translateX(-50%); } }
[dir="rtl"] .track { animation-name: heroMarqueeRtl; }
@keyframes heroMarqueeRtl { to { transform: translateX(50%); } }
@media (max-width: 560px) {
  .strip { width: calc(100% - 32px); }
}
@media (prefers-reduced-motion: reduce) {
  .track { animation: none; flex-wrap: wrap; width: auto; justify-content: center; }
  .tile[aria-hidden] { display: none; }
}

/* Mobile: one row, same fixed tile box at every width, height independent of image load */
@media (max-width: 640px) {
  .viewport { overflow-x: auto; overflow-y: hidden; mask-image: none; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
  .viewport::-webkit-scrollbar { display: none; }
  .track { flex-wrap: nowrap; width: max-content; justify-content: flex-start; gap: 8px; }
  .tile { flex: 0 0 132px; width: 132px; height: 64px; padding: 8px 10px; }
  .tilePhoto { height: 34px; max-width: 108px; }
  .tile figcaption { font-size: 11px; }
}
@media (max-width: 640px) and (prefers-reduced-motion: reduce) {
  .track { animation: none; }
}
@media (max-width: 640px) {
  .strip { padding-top: 16px; }
}

/* ===== Release: dark designed stage, two-column stage (phone beside dashboard), top bar = sidebar colour, frame cycling ===== */
.stage { background: var(--pal-charcoal); border-bottom: 1px solid var(--pal-charcoal); }
.dashLayer { grid-template-columns: minmax(0, 1fr) auto; gap: clamp(14px, 2.4vw, 32px); place-items: center; padding: 84px clamp(14px, 4vw, 40px) 56px; }
.dash { justify-self: end; width: min(1040px, 100%); border-color: var(--pal-charcoal); }
.phoneSlot { position: static; inset-inline-end: auto; bottom: auto; justify-self: start; z-index: 2; }
.legend { color: var(--pal-gray); }
.dashMain .webBar { background: var(--pal-charcoal); padding: 10px 14px 0; border-radius: 10px 10px 0 0; margin-bottom: 10px; }
.dashMain .webBar strong { color: var(--pal-ivory); }
.dashMain .webBar .pill { color: var(--pal-gray); }
.dashMain .webBar .pill:nth-of-type(1) { color: var(--pal-ivory); box-shadow: none; }
.dashMain .webBar::after { background: var(--pal-charcoal); height: 0; }
.dashMain .webBar .demo, .dashMain .webBar .appTag { margin-bottom: 10px; }
.dashMain .kpis > div, .dashMain .panel, .appSide span { transition: box-shadow .5s ease, background .5s ease; }
.dash[data-frame="0"] .kpis > div { box-shadow: none; }
.dash[data-frame="1"] .appSide span[data-on="1"] { background: transparent; }
.dash[data-frame="1"] .appSide span:nth-of-type(4) { background: var(--d-side-active); }
.dash[data-frame="1"] .panels > .panel:first-child { box-shadow: none; }
.dash[data-frame="2"] .appSide span[data-on="1"] { background: transparent; }
.dash[data-frame="2"] .appSide span:nth-of-type(5) { background: var(--d-side-active); }
.dash[data-frame="2"] .panelStack .panel { box-shadow: none; }
@media (max-width: 860px) {
  .dashLayer { grid-template-columns: 1fr; grid-template-rows: auto auto; align-content: start; align-items: start; justify-items: center; gap: 10px; padding: 70px 12px 40px; }
  .dash { justify-self: center; }
  .phoneSlot { justify-self: center; zoom: .62; }
  .phoneCap { display: none; }
}

/* remove grey-lilac page band: dashboard sits on the dark stage */
.dash, .dashMain { --d-page: var(--pal-black); background: var(--pal-black); }

@media (max-width: 860px) {
  .dashLayer { overflow: visible; }
  .dash { max-height: none; zoom: .62; width: min(640px, 160%); }
  .phoneSlot { zoom: .5; }
}

/* top areas = sidebar colour */
.dash, .dashMain { --d-page: var(--pal-charcoal); background: var(--pal-charcoal); }
.webBar { background: var(--pal-charcoal); }


/* ===== two-column hero top: type one side, tall portrait beside it, image at its own 720x900 ===== */
.top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 520px);
  gap: clamp(28px, 4vw, 52px);
  align-items: center;
  width: min(1240px, 100%);
  margin: 0 auto;
  padding: clamp(40px, 6vw, 72px) clamp(18px, 4vw, 34px) clamp(26px, 3.4vw, 40px);
}
.top .head { padding: 0; margin: 0; max-width: none; }
.portrait { margin: 0; justify-self: end; width: 100%; max-width: 520px; }
.portraitImg { display: block; width: 100%; height: auto; border-radius: 2px; }

@media (max-width: 900px) {
  .top { grid-template-columns: minmax(0, 1fr); gap: 26px; }
  .portrait { justify-self: stretch; max-width: 100%; }
}

/* Section 1: the plate settles once, 1.03 to 1 over one second. The headline never moves. */
.portraitImg { animation: heroPlateIn 1000ms cubic-bezier(.22,.61,.36,1) 1 both; }
@keyframes heroPlateIn { from { transform: scale(1.03); } to { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) {
  .portraitImg { animation: none; transform: none; }
}
/* Section 1, rebuilt to the owner's reference: matte dark ground, the marble lobby
   plate under a tint that is heavier on the left where the type sits. Gold appears
   once here, as the short rule above the headline. */
/* The hero follows the plate's own 8:5 ratio at desktop so the frame is never cut
   at the bottom: the knight and the rook stay whole. Narrow viewports drop the
   ratio and let the frame cover the width, cropping the sides only. */
.hero { position: relative; background-color: var(--pal-charcoal); background-size: cover; background-position: 50% 42%; background-repeat: no-repeat; color: var(--pal-ivory); overflow: hidden; aspect-ratio: 8 / 5; display: flex; flex-direction: column; }
/* Full-bleed: the photograph runs the whole width of the hero and the tint does the
   work of keeping the type legible. The file is 600x670, so it is served at its own
   size (unoptimized) and scaled by the browser rather than resampled up by the server. */
.ground { position: absolute; inset: 0; z-index: 0; perspective: 1600px; }
/* One frame is painted at a time: the img element is replaced on swap, so two
   plates can never be on screen together. The turn is a real 3D transform on that
   one element, and the type layer above it never moves. */
.frameImg {
  object-fit: cover;
  object-position: 50% 42%;
  animation: frameTurn 1.8s cubic-bezier(.4,0,.2,1) both;
}
@keyframes frameTurn {
  /* The outgoing frame is replaced at the swap, so exactly one image is ever in the
     DOM. The hand-over is the incoming frame coming up out of the dark ground over
     the first half of the turn while it settles from 1.06. */
  from { transform: rotateY(10deg) scale(1.06); opacity: .45; }
  50% { opacity: 1; }
  to { transform: rotateY(0deg) scale(1); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .frameImg { animation: none; transform: none; }
}
.frame[data-active="true"] { opacity: 1; transform: rotateY(0deg) scale(1); }
.frame[data-out="true"] { opacity: 0; transform: rotateY(-14deg) scale(.97); }
@media (prefers-reduced-motion: reduce) {
  .frame { transition: none; }
  .frame[data-active="false"] { opacity: 0; }
}
/* A glimpse of depth on the right only, on the frame that carries the knight:
   a masked, blurred copy of that frame, never a filter on the type. */
.frameBlur {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: 50% 42%;
  filter: none;
  transform: scale(1.02);
  -webkit-mask-image: var(--pal-black);
  mask-image: var(--pal-black);
  pointer-events: none;
}
.tint {
  position: absolute;
  inset: 0;
  /* Scrim behind the type block only: the plate keeps its own brightness and the
     darkening falls to nothing well before the right side, where the chess pieces
     and the reception sit. */
  /* The photograph keeps its own brightness. Only a light vignette at the top and
     bottom of the frame, so the header and the counters sit on something calm. */
  background:
    var(--pal-charcoal);
}
.inner {
  position: relative;
  z-index: 1;
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: clamp(48px, 6vw, 96px) clamp(20px, 4vw, 64px) clamp(24px, 2.6vw, 44px);
  display: grid;
  gap: clamp(28px, 4vw, 56px);
  align-content: end;
  justify-items: center;
  text-align: center;
}
.eyebrow {
  margin: 0;
  font-family: var(--font-mono), monospace;
  font-size: 11px;
  letter-spacing: 0;
  text-transform: none;
  color: var(--pal-gray);
}
.steps { list-style: none; margin: 0; padding: 0; display: grid; max-width: 560px; }
.step {
  display: grid;
  grid-template-columns: 34px 1fr;
  gap: 14px;
  padding: 14px 0;
  border-top: 1px solid var(--pal-taupe);
}
.step:last-child { border-bottom: 1px solid var(--pal-taupe); }
.num { font-family: var(--font-mono), monospace; font-size: 11px; letter-spacing: .12em; color: var(--pal-gray); }
.stepText { display: grid; gap: 4px; }
.stepText b {
  font-family: var(--font-mono), monospace;
  font-size: 11px;
  letter-spacing: .16em;
  font-weight: 700;
  color: var(--pal-ivory);
}
.stepText span { font-size: 13.5px; color: var(--pal-taupe); }
.base { position: relative; display: grid; gap: 14px; max-width: 900px; justify-items: center; margin-inline: auto; }
/* A soft-edged scrim sized to the type block: it sits behind the type and nothing
   else, and its edges fade to nothing so no panel edge is visible. */
/* The scrim that keeps the type legible is the ellipse on the .tint layer above.
   It covers the whole frame, so no box edge can show over the marble. */
.rule { display: block; width: 64px; height: 1px; background: var(--pal-taupe); margin-inline: auto; }
.base h1 {
  margin: 0;
  text-wrap: balance;
  font-size: clamp(26px, 2.8vw, 40px);
  line-height: 1.04;
  letter-spacing: -.015em;
  font-weight: 500;
  color: var(--pal-ivory);
}
.sub { margin: 0; max-width: 62ch; font-size: clamp(15px, 1.25vw, 18px); line-height: 1.55; color: var(--pal-taupe); text-wrap: balance; }
/* The top of the hero is the brand's moment: the same mark and wordmark the header
   uses, at about twice the header size, centred, with the gold square before it. */
.brandLockup {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding-top: clamp(20px, 4vh, 56px);
}
.brandLockup::before { content: ""; flex: none; display: block; width: 16px; height: 16px; background: var(--pal-taupe); }
.brandLockup :global(.hv-brand-lockup) { display: inline-flex; align-items: center; }
.brandLockup :global(.hv-brand-lockup > img) { width: auto; height: clamp(40px, 4.4vw, 84px); }
.brandLockup :global(.hv-brand-logo-ink) { display: none !important; }
.brandLockup :global(.hv-brand-logo-paper) { display: block !important; }

/* Per-frame title slot: it fades with the frame and never moves, rotates or blurs.
   Two lines are reserved so the block does not jump between frames. */
.frameTitle {
  margin: 4px 0 0;
  min-height: 2.6em;
  max-width: 60ch;
  color: var(--pal-ivory);
  font-size: clamp(15px, 1.15vw, 17px);
  line-height: 1.3;
  text-wrap: balance;
  transition: opacity .45s ease;
}
/* The three capability lines read as one tight group, not three paragraphs. */
.capabilities { list-style: none; margin: 2px 0 0; padding: 0; display: grid; gap: 2px; color: var(--pal-ivory); font-size: clamp(13px, 1.05vw, 15px); line-height: 1.45; }
.capabilities li { margin: 0; text-wrap: balance; }
.proof { margin: 6px 0 0; color: var(--pal-gray); font-size: clamp(13px, .95vw, 14px); }
.cta {
  display: inline-flex; align-items: center; justify-content: center; min-height: 46px; margin-top: 16px;
  padding: 0 26px; background: var(--pal-ivory); color: var(--pal-black); border: 1px solid var(--pal-ivory);
  font-size: 14.0px; font-weight: 700; text-decoration: none; letter-spacing: .01em;
}
.cta:hover { background: var(--pal-taupe); border-color: var(--pal-taupe); }
.micro { margin: 12px 0 0; max-width: 58ch; color: var(--pal-gray); font-size: clamp(11.5px, .9vw, 13px); line-height: 1.5; text-wrap: balance; }
/* Mono counter line along the bottom: PRODUCTS, SUPPLIERS, AREAS OF SUPPLY.
   The numbers are read from the live catalogue and the supplier registry. */
.counters {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px clamp(20px, 3vw, 44px);
  margin: 0;
  max-width: 1320px;
  padding: 0 clamp(20px, 4vw, 64px) clamp(28px, 3.4vw, 44px);
  font-family: var(--font-mono), monospace;
  justify-content: center;
  font-size: 12.0px;
  letter-spacing: 0;
  text-transform: none;
}
.counters > div { display: flex; align-items: baseline; gap: 8px; }
.counters dt { color: var(--pal-gray); }
.counters dd { margin: 0; color: var(--pal-ivory); letter-spacing: .1em; }
.counters::before { content: ""; position: absolute; inset: -60% -10%; z-index: -1; background: var(--pal-charcoal); pointer-events: none; }

@media (max-width: 900px) {
  .hero { aspect-ratio: auto; min-height: 92svh; }
  /* Narrow widths: the frame is taller and the type column sits lower, so the scrim
     under it is stronger than at desktop. Measured, not guessed: this is what keeps
     the subline and the proof line above 4.5:1 over the plate. */
  .tint { background:
    var(--pal-charcoal); }
  .inner { padding: 40px 20px 40px; }
  /* One deliberate arrangement at narrow widths: three label and value rows, aligned. */
  .counters { display: grid; gap: 0; max-width: 300px; margin-inline: auto; padding: 0 20px 26px; font-size: 12.0px; }
  .counters > div { display: flex; justify-content: space-between; gap: 18px; padding: 7px 0; border-top: 1px solid var(--pal-taupe); }
  .counters > div:first-child { border-top: 0; padding-top: 0; }
  /* Narrow widths: the control leaves the frame and sits under the counters, so it
     cannot land on top of the last counter row. */
  .hero .pauseToggle { position: static; display: block; margin: 14px auto 24px; }
}

/* Pause control for the rotation: visible, keyboard reachable, out of the type block. */
.pauseToggle {
  position: absolute;
  bottom: clamp(16px, 2.4vh, 28px);
  right: clamp(16px, 2.4vw, 32px);
  z-index: 3;
  font-family: var(--font-mono), monospace;
  font-size: 11px;
  letter-spacing: .03em;
  color: var(--pal-ivory);
  background: transparent;
  border: 1px solid var(--pal-ivory);
  padding: 6px 10px;
  cursor: pointer;
  transition: color .2s ease, border-color .2s ease;
}
.pauseToggle:hover { color: var(--pal-ivory); border-color: var(--pal-ivory); }
.pauseToggle:focus-visible { color: var(--pal-ivory); border-color: var(--pal-ivory); outline: 2px solid var(--pal-taupe); outline-offset: 3px; }

/* ===== Design pass 2026-12-08: one plate, one type plate =====================
   Rich black band. The owner's portrait plate (hero-entrance.jpg) sits right,
   capped at 736px so it can never stretch. The type sits on a charcoal plate that
   meets the photograph: solid fill, one 1px warm-gray edge, no scrim, no
   gradient, no blur. Gold is not used in this band. */
.hero {
  background: var(--pal-black);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: clamp(600px, 86svh, 880px);
  padding-block: clamp(20px, 4vh, 56px) clamp(24px, 4vh, 48px);
}
.ground { position: absolute; inset: 0 0 0 auto; width: min(736px, 62%); z-index: 0; }
.frameImg { object-position: 50% 50%; animation: none; }
.inner { align-items: flex-end; padding-inline: clamp(20px, 5vw, 64px); }
.base {
  max-width: 620px;
  justify-items: start;
  margin: 0;
  text-align: start;
  background: var(--pal-charcoal);
  border: 1px solid color-mix(in srgb, var(--pal-gray) 34%, var(--pal-charcoal));
  padding: clamp(22px, 3vw, 38px);
  gap: 14px;
}
.rule { margin-inline: 0; width: 48px; background: var(--pal-gray); }
.base h1 {
  color: var(--pal-ivory);
  font-size: clamp(30px, 3.4vw, 52px);
  line-height: 1.05;
  letter-spacing: -.03em;
  font-weight: 500;
}
.sub { color: var(--pal-gray); font-size: clamp(15px, 1.1vw, 17px); }
.frameTitle { color: var(--pal-ivory); }
.proof { color: var(--pal-gray); }
.cta {
  background: var(--pal-ivory); color: var(--pal-black);
  border: 1px solid var(--pal-ivory); border-radius: 0; font-weight: 600;
}
.cta:hover { background: var(--pal-taupe); border-color: var(--pal-taupe); color: var(--pal-black); }
.counters { padding-inline: clamp(20px, 5vw, 64px); }
.counters::before { display: none; }
.counters dt { color: var(--pal-gray); font-size: 11px; letter-spacing: .08em; text-transform: uppercase; }
.counters dd { color: var(--pal-ivory); font-variant-numeric: tabular-nums; }
.brandLockup { left: clamp(20px, 5vw, 64px); right: auto; top: clamp(16px, 3vh, 36px); justify-content: flex-start; }
.brandLockup::before { background: var(--pal-taupe); }

/* Band 5: the supplier registry. Ivory ground, static rows, no marquee. */
.strip {
  width: 100%; max-width: none; margin: 0;
  padding-block: clamp(48px, 6vw, 88px);
  background: var(--pal-ivory); color: var(--pal-black);
  border-top: 0;
}
.stripInner { width: min(1240px, 100%); margin-inline: auto; padding-inline: clamp(20px, 4.5vw, 64px); }
.stripTitle {
  margin: 0 0 10px; max-width: 24ch;
  font-size: clamp(26px, 3vw, 40px); font-weight: 500; line-height: 1.1;
  letter-spacing: -.02em; color: var(--pal-black); text-wrap: balance;
}
.stripLabel {
  margin: 0 0 clamp(22px, 3vw, 34px); text-align: start;
  font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase;
  color: var(--pal-charcoal);
}
.viewport { overflow: visible; mask-image: none; }
.track { animation: none; flex-wrap: wrap; width: auto; justify-content: flex-start; gap: 10px; }
.tile { background: var(--pal-ivory); border: 1px solid var(--pal-taupe); border-radius: 4px; padding: 10px 16px; }
.tilePhoto { filter: none; }

/* Band 6: who the network is for. Charcoal ground, open rows, no cards. */
.belowFold {
  width: 100%; max-width: none; margin: 0;
  padding-block: clamp(48px, 6vw, 88px);
  background: var(--pal-charcoal); color: var(--pal-ivory);
}
.infoGrid {
  width: min(1240px, 100%); max-width: none; margin-inline: auto;
  padding-inline: clamp(20px, 4.5vw, 64px);
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(28px, 4vw, 64px);
  border: 0; border-radius: 0; overflow: visible; background: transparent;
}
.infoPanel {
  display: block;
  padding: 22px 0 0;
  background: transparent;
  border: 0;
  border-top: 1px solid color-mix(in srgb, var(--pal-gray) 40%, var(--pal-charcoal));
}
.infoPanel p {
  margin: 0 0 14px; color: var(--pal-gray);
  font-family: inherit; font-size: 11px; font-weight: 600;
  letter-spacing: .08em; text-transform: uppercase;
}
.infoPanel h2 {
  margin: 0 0 12px; color: var(--pal-ivory);
  font-size: clamp(24px, 2.4vw, 34px); font-weight: 500; line-height: 1.12;
  letter-spacing: -.02em; max-width: 24ch;
}
.infoPanel span { display: block; max-width: 46ch; color: var(--pal-gray); font-size: 15.0px; line-height: 1.6; }

@media (max-width: 900px) {
  .hero { min-height: 0; justify-content: flex-start; }
  .ground { position: relative; inset: auto; width: 100%; height: 46vh; }
  .inner { padding-inline: 0; }
  .base { max-width: none; background: var(--pal-black); border: 0; padding: 22px 20px 4px; }
  .counters { padding-inline: 20px; }
  .brandLockup { padding-inline: 20px; }
  .infoGrid { grid-template-columns: 1fr; }
}

/* The counters row is its own line under the type plate, never under it. */
.inner { padding-block-end: 0 !important; }
.counters { position: relative; z-index: 2; margin-block-start: 18px; padding-block: 6px 0; }

/* Owner design application, 2026-12-08. */

.hero .inner { display:flex; flex-direction:column; align-items:flex-start; gap:24px; }
.hero .brandLockup { position:relative; inset:auto; padding:0; margin:0; width:auto; align-self:flex-start; }
.hero .base { margin:0; background:var(--pal-charcoal); }
.hero h1,.stripTitle,.infoPanel h2 { text-wrap:balance; }
.strip { background:var(--pal-black); color:var(--pal-ivory); }
.strip .stripTitle { color:var(--pal-ivory); }
.belowFold { background:transparent; padding-bottom:0; }
.infoGrid { background:var(--pal-charcoal); padding-block:32px; }
.infoPanel { border-top:1px solid var(--pal-gray); }
.tile { border-radius:0; border:0; border-bottom:1px solid var(--pal-gray); background:transparent; }
.join { background:var(--pal-black); color:var(--pal-ivory); padding-block:clamp(72px,10vw,140px); }
.join .stripTitle { color:var(--pal-ivory); font-family:Montserrat,var(--font-display),sans-serif; font-weight:700; text-transform:uppercase; font-size:clamp(30px,4vw,56px); letter-spacing:-.01em; }
.join a { display:inline-flex; min-height:44px; align-items:center; margin-top:24px; color:var(--pal-black); text-underline-offset:5px; }
@media(max-width:900px) { .hero .inner { padding:24px 20px 0; } .hero .brandLockup { margin-bottom:8px; } .hero .base { padding:24px 20px; width:100%; } }


/* ===== Owner pass 2026-12-09: central brand block on the plate, title in
   the lower third, two pans below the image ================================
   The photograph is a full-width band at the top of the hero. The mark sits
   over the brand wordmark in the centre of the plate; the title sits in a
   charcoal strip across the lower third of the plate. Below the image, two
   pans carry the copy and the create-account action; nothing is laid over
   the photograph except the brand block and the title strip. */
.hero {
  --heroStageH: clamp(400px, 58vh, 560px);
  background: var(--pal-black);
  aspect-ratio: auto;
  min-height: 0;
  padding-block: 0;
  justify-content: flex-start;
}
.ground {
  position: relative;
  inset: auto;
  width: 100%;
  height: var(--heroStageH);
}
.heroStage {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: var(--heroStageH);
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.brandBlock {
  margin-top: clamp(18px, 5vh, 48px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
}
.brandMark { width: auto; height: clamp(56px, 9vh, 88px); }
.brandName {
  font-size: clamp(26px, 3.4vw, 44px);
  font-weight: 700;
  letter-spacing: .14em;
  line-height: 1;
  color: var(--pal-ivory);
}
.brandTag {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0;
  color: var(--pal-gray);
}
.titleStrip {
  margin-top: auto;
  width: 100%;
  background: var(--pal-charcoal);
  border-top: 1px solid var(--pal-gray);
  padding: clamp(18px, 3vh, 30px) 20px clamp(20px, 3.4vh, 34px);
  display: grid;
  justify-items: center;
  gap: 10px;
  text-align: center;
}
.titleStrip .rule { margin-inline: auto; background: var(--pal-taupe); }
.titleStrip h1 {
  margin: 0;
  max-width: 900px;
  color: var(--pal-ivory);
  font-size: clamp(26px, 3.2vw, 44px);
  line-height: 1.08;
  font-weight: 600;
  letter-spacing: -.02em;
  text-wrap: balance;
}
.panRow {
  position: relative;
  z-index: 1;
  width: min(1320px, 100%);
  margin: 0 auto;
  padding: clamp(18px, 3vh, 32px) clamp(20px, 4vw, 64px) 0;
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: clamp(14px, 2vw, 24px);
}
.panCopy,
.panAccount {
  border: 1px solid color-mix(in srgb, var(--pal-gray) 40%, var(--pal-charcoal));
  padding: clamp(20px, 2.6vw, 32px);
  display: grid;
  gap: 10px;
  align-content: start;
}
.panCopy { background: var(--pal-charcoal); }
.panAccount {
  background: var(--pal-ivory);
  align-content: center;
}
.panAccount .cta {
  background: var(--pal-charcoal);
  color: var(--pal-ivory);
  border-color: var(--pal-charcoal);
  min-height: 52px;
  padding: 0 34px;
  font-size: 16px;
  justify-self: stretch;
}
.panAccount .cta:hover { background: var(--pal-taupe); border-color: var(--pal-taupe); color: var(--pal-black); }
.counters { padding-top: clamp(20px, 3vh, 34px); }

@media (max-width: 900px) {
  .hero { --heroStageH: clamp(330px, 54svh, 430px); }
  .brandMark { height: 56px; }
  .brandName { font-size: clamp(22px, 6vw, 28px); }
  .panRow { grid-template-columns: 1fr; padding-inline: 20px; }
}

/* Owner correction 2026-12-09: brand block top-left over the plate (stacked,
   mark over wordmark), title on the photograph in its lower third, taller
   plate. The centred upper-middle placement is superseded. */
.hero { --heroStageH: clamp(460px, 66vh, 640px); }
.heroStage { align-items: stretch; }
.brandBlock {
  align-self: flex-start;
  align-items: flex-start;
  text-align: left;
  margin-left: clamp(20px, 4vw, 64px);
  margin-right: clamp(20px, 4vw, 64px);
  margin-top: clamp(20px, 4vh, 40px);
}
.brandMark { height: clamp(52px, 8vh, 76px); }
.brandName { font-size: clamp(24px, 3vw, 38px); }
.titleStrip { justify-items: start; text-align: left; padding-inline: clamp(20px, 4vw, 64px); }
.titleStrip .rule { margin-inline: 0; }
.titleStrip h1 { text-align: left; }
@media (max-width: 900px) {
  .hero { --heroStageH: clamp(360px, 56svh, 460px); }
  .brandMark { height: 52px; }
  .brandName { font-size: clamp(21px, 6vw, 27px); }
  .titleStrip { padding-inline: 20px; }
}

/* Pointer pass-through: the stage carries no controls, so the cinema plate
   beneath receives the movement. */
.heroStage { pointer-events: none; }

/* Brand sign backing: the wordmark crosses light stone in the plate, so the
   stacked brand block sits on solid charcoal with a warm-gray edge. */
.brandBlock {
  background: var(--pal-charcoal);
  border: 1px solid color-mix(in srgb, var(--pal-gray) 40%, var(--pal-charcoal));
  padding: 16px 20px 14px;
}

/* Owner pass 2026-12-09 (second): compact brand sign, small print floor,
   account pan carries the counters, mobile stage sized so the create-account
   action is in the first paint at 390. */
.brandBlock { padding: 12px 18px; margin-top: clamp(16px, 3vh, 32px); }
.brandMark { height: clamp(44px, 6vh, 60px); }
.brandName { font-size: clamp(22px, 2.6vw, 32px); letter-spacing: .08em; }
.counters dt { font-size: 12px; }
.panAccount { align-content: stretch; grid-template-rows: 1fr auto; }
.panAccount .cta { align-self: stretch; height: auto; min-height: 88px; font-size: 17px; }
.panAccount .counters {
  max-width: none;
  margin: 18px 0 0;
  padding: 14px 0 0;
  border-top: 1px solid var(--pal-taupe);
  justify-content: space-between;
}
.panAccount .counters dt { color: var(--pal-charcoal); }
.panAccount .counters dd { color: var(--pal-black); font-weight: 700; }
@media (max-width: 900px) {
  .hero { --heroStageH: clamp(300px, 38svh, 340px); }
  .brandBlock { margin-top: 14px; margin-left: 20px; margin-right: 20px; padding: 10px 14px; }
  .brandMark { height: 38px; }
  .brandName { font-size: 20px; letter-spacing: .06em; }
  .titleStrip { padding: 14px 20px 16px; }
  .titleStrip h1 { font-size: clamp(24px, 6.4vw, 30px); }
  .panRow { padding-top: 12px; }
  .panAccount .counters { max-width: none; margin-inline: 0; }
}

/* Owner pass 2026-12-09 (second): no sign plate over the photograph; the
   stacked brand sits clear at the top-left corner over the dark canopy. */
.brandBlock { background: transparent; border: 0; padding: 0; }
.brandMark { height: clamp(40px, 6vh, 56px); }
.brandName { font-size: clamp(20px, 2.4vw, 30px); letter-spacing: .08em; }
@media (max-width: 900px) {
  .brandMark { height: 34px; }
  .brandName { font-size: 19px; letter-spacing: .06em; }
}

/* Owner pass 2026-12-09 (third): hero fits a 900px viewport. */
.hero { --heroStageH: clamp(340px, 44vh, 460px); }
.titleStrip { padding-block: 16px 20px; }

@media (max-width: 900px) {
  .hero { --heroStageH: clamp(300px, 38svh, 340px); }
}

/* Homepage audit 2026-12-09: the plate carries the headline. Full-bleed ground,
   taller stage, charcoal scrim rising from the bottom edge, no opaque strip. */
.hero { --heroStageH: clamp(500px, 64vh, 680px); }
.ground img {
  object-position: 50% 45%;
  transition: none;
  animation: heroDrift 18s ease-in-out infinite alternate;
}
@keyframes heroDrift {
  from { transform: scale(1.05) translate(0.7%, 0); }
  to { transform: scale(1.05) translate(-0.7%, 0); }
}
.titleStrip { background: transparent; border-top: 0; margin-top: clamp(84px, 13vh, 124px); }
.titleStrip .rule { background: var(--pal-charcoal); }
.titleStrip h1 { color: var(--pal-black); }
.strip .tile { background: var(--pal-ivory); border: 1px solid var(--pal-taupe); }
@media (prefers-reduced-motion: reduce) {
  .ground img { animation: none; }
}
@media (max-width: 900px) {
  .hero { --heroStageH: clamp(380px, 54svh, 500px); }
  .titleStrip { margin-top: 76px; }
}

/* Audit item 6 (second ruleset): portrait plate at native width with the whole
   subject visible, headline over the plate, no strip, one lockup. */
.hero { --heroStageH: auto; }
.ground {
  position: relative;
  inset: auto;
  width: min(720px, 92vw, calc((100svh - 170px) * 0.8));
  height: auto;
  aspect-ratio: 4 / 5;
  margin-inline: auto;
}
.ground img { object-position: 50% 50%; animation: none; }
.heroStage { position: absolute; inset: 0; height: auto; justify-content: flex-end; }
.titleStrip { margin-top: 0; background: transparent; border-top: 0; padding: clamp(16px, 3vh, 28px) clamp(18px, 3vw, 36px); }
.titleStrip .rule { background: var(--pal-taupe); }
.titleStrip h1 { color: var(--pal-ivory); }
@media (max-width: 900px) {
  .ground { width: min(720px, 92vw); }
}

/* Audit fix: the headline sits over the dark canopy at the top of the plate,
   where Ivory type reads against the photograph. */
.heroStage { justify-content: flex-start; }
.titleStrip { margin-top: clamp(84px, 12vh, 124px); }
@media (max-width: 900px) {
  .ground { width: min(720px, 86vw); }
  .titleStrip { margin-top: 80px; }
}

/* Audit fix: the title block takes the plate width and centres with it, so the
   headline sits over the photograph, not beside it. */
.titleStrip { width: min(720px, 92vw, calc((100svh - 170px) * 0.8)); margin-inline: auto; }
.tilePhoto { max-width: 104px; }
@media (max-width: 900px) {
  .titleStrip { width: min(720px, 86vw); }
}

/* Pan repair 2026-12-09: flush pans edge to edge. No boxed cards, no gap
   between the pans, no stretched empty account panel. */
.panRow { width: 100%; max-width: none; margin: 0; padding: 0; gap: 0; }
.panCopy, .panAccount { border: 0; padding: clamp(28px, 3.4vw, 44px) clamp(20px, 4vw, 64px); }
.panAccount { align-content: start; grid-template-rows: none; }
.panAccount .cta { align-self: stretch; height: auto; min-height: 56px; }
@media (max-width: 900px) {
  .panRow { padding: 0; }
}

.titleStrip .rule { background: var(--pal-taupe); }

.dashMain .chartCard svg { fill: none; }

/* Hero frame job: the plate fills the content column at every width. Wide
   frames take the landscape file cropped to the frame; mobile takes the
   portrait file. The headline sits over the bright top of the wide plate
   (Ink) and over the dark canopy of the portrait plate (Ivory). */
.ground { width: 100%; height: min(730px, calc(100svh - 170px)); aspect-ratio: auto; margin-inline: 0; }
.frameWide { display: block; }
.frameNarrow { display: none; }
.ground img { object-position: 50% 42%; }
.titleStrip { width: min(760px, calc(100% - 40px)); margin-inline: auto; justify-items: center; text-align: center; }
.titleStrip h1 { color: var(--pal-black); }
@media (max-width: 900px) {
  .ground { height: clamp(360px, 50svh, 440px); }
  .frameWide { display: none; }
  .frameNarrow { display: block; }
  .titleStrip h1 { color: var(--pal-ivory); }
}

/* Hero frame job: drawn width equals the column exactly (no settle scale on
   the hero plates); the portrait file only where its native 720px can fill
   the frame, the landscape file above that width. */

@media (max-width: 720px) {
  .frameWide { display: none; }
  .frameNarrow { display: block; }
  .titleStrip h1 { color: var(--pal-ivory); }
}
@media (min-width: 721px) {
  .frameWide { display: block; }
  .frameNarrow { display: none; }
  .titleStrip h1 { color: var(--pal-black); }
}

/* Hero group: one frame sized to the smallest plate (600px wide, 4/5), nine
   plates crossfading on the rotation clock. The tint is a brightness filter
   on the image itself, so it moves with the plate and never separately.
   The headline sits on its own black band over the plate top. */
.ground { width: min(600px, 100%); height: auto; aspect-ratio: 4 / 5; margin-inline: auto; }
.frameSlide { position: absolute; inset: 0; opacity: 0; transition: opacity 1.2s cubic-bezier(.22, .61, .36, 1); pointer-events: none; }
.frameSlide[data-on="1"] { opacity: 1; pointer-events: auto; }
.frameSlide .plate { height: 100%; }
.ground img { filter: brightness(.86); object-position: 50% 50%; }
.titleStrip { width: fit-content; max-width: calc(100% - 32px); margin-inline: auto; background: var(--pal-black); padding: 18px 24px; }
.titleStrip h1 { color: var(--pal-ivory); }
@media (prefers-reduced-motion: reduce) {
  .frameSlide { transition: none; }
}
.ground .frameSlide img { transform: none; }
/* Hero group rest state: drawn box equals the frame exactly; the pointer
   tilt (inline transform) still applies on hover. */
.ground .frameSlide .plate[data-seen="1"] img, .ground .frameSlide img { transform: none; }
.ground .frameSlide [data-seen="1"] img { transform: none; }
.titleStrip { margin-top: 84px; }

/* Scroll cinema: a tall track with a sticky stage. Progress through the track
   drives the camera (see the effect in the component). The frame is sized to
   the smallest plate and to the viewport height, so it never upscales. */
.hero { height: auto; overflow: clip; }
.heroPin { height: 320vh; }
.heroSticky { position: sticky; top: 0; height: 100svh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; overflow: hidden; }
.heroStage { position: relative; inset: auto; height: auto; }
.titleStrip { margin-top: 0; }
.ground { width: min(600px, 100%, calc((100svh - 190px) * 0.8)); }
@media (prefers-reduced-motion: reduce) {
  .heroPin { height: auto; }
  .heroSticky { position: relative; height: auto; padding-block: 84px 24px; overflow: visible; }
}

/* Hero group, enlarged: the frame fills the content column at every width.
   The camera moves inside each image (dolly/pan on the image itself); the
   frame and page stay still. Drawn width exceeds small source files at
   desktop widths by the owner's explicit instruction to fill the sides. */
.ground { width: 100%; height: min(750px, calc(100svh - 190px)); aspect-ratio: auto; }
@media (max-width: 720px) {
  .ground { height: clamp(360px, 50svh, 440px); }
}

/* PM/QC pass 2026-12-10: supplier brands return to a moving strap. The
   list is duplicated in markup for a seamless loop; hovering pauses it,
   and reduced motion lays it out as a static wrapped row. */
.strip .viewport { overflow: hidden; }
.strip .track { display: flex; flex-wrap: nowrap; gap: 0; width: max-content; animation: heroMarquee 55s linear infinite; }
.strip .tile { margin-inline-end: 10px; }
[dir="rtl"] .strip .track { animation-name: heroMarqueeRtl; }
.strip .viewport:hover .track, .strip .viewport:focus-within .track { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .strip .track { animation: none; flex-wrap: wrap; width: auto; justify-content: center; }
}

/* Hero rebuilt (owner instruction, 2026-12-10): the scroll cinema is removed.
   Split text/photo panels inside a 1240px cap, calm 1.5s crossfade at fixed
   cover framing, no zoom, pan, tilt, or pinned track. Images display near
   native width, so pixels stay proportional and depth is preserved. */
.heroSplit { width: min(1240px, calc(100% - 40px)); margin-inline: auto; display: grid; grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr); gap: clamp(24px, 3.5vw, 56px); align-items: center; padding-block: clamp(20px, 4vh, 44px); }
.heroCopy { display: grid; gap: 14px; justify-items: start; }
.heroCopy .rule { margin-inline: 0; }
.heroCopy h1 { margin: 0; color: var(--pal-ivory); font-size: clamp(30px, 3.2vw, 48px); line-height: 1.08; font-weight: 600; letter-spacing: -0.02em; text-wrap: balance; }
.hero .ground { position: relative; inset: auto; width: 100%; max-width: 720px; justify-self: end; height: min(640px, calc(100svh - 240px)); aspect-ratio: auto; margin-inline: 0; }
.hero .ground img { filter: none; animation: none; transform: none; object-position: 50% 50%; }
.hero .frameSlide { transition: opacity 1.5s cubic-bezier(.22, .61, .36, 1); }
.hero .frameSlide img { transform: none !important; }
@media (max-width: 900px) {
  .heroSplit { grid-template-columns: 1fr; width: calc(100% - 32px); gap: 20px; padding-block: 28px 20px; }
  .hero .ground { justify-self: stretch; max-width: none; height: clamp(320px, 46svh, 430px); }
  .panRow { padding-top: 0; }
}

/* Hero rebuilt round 2 (2026-12-10): the account pan is gone (its CTA lives
   in the copy panel), so the pan row renders nothing. The pause control sits
   in normal flow under the split, right-aligned. */
.panRow { display: none; }
.hero .pauseToggle { position: static; display: block; margin: 0 auto clamp(16px, 3vh, 28px); }

/* Executive hero (owner instruction, 2026-12-10): wordmark lockup, dual
   sub-headline, dual CTAs. Palette and Montserrat display face unchanged. */
.heroLockup { display: grid; justify-items: start; gap: 2px; }
.heroLockupName { font-family: Montserrat, var(--font-display), sans-serif; font-size: clamp(15px, 1.5vw, 19px); font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: var(--pal-ivory); }
.heroLockupTag { font-family: Montserrat, var(--font-display), sans-serif; font-size: clamp(10px, 1vw, 12px); font-weight: 500; letter-spacing: 0.34em; text-transform: uppercase; color: var(--pal-taupe); }
.heroCopy h1 { font-family: Montserrat, var(--font-display), sans-serif; }
.heroDual { display: grid; gap: 10px; max-width: 52ch; }
.heroDual p { margin: 0; font-size: clamp(14px, 1.15vw, 16px); line-height: 1.55; color: var(--pal-taupe); text-wrap: balance; }
.heroDual strong { color: var(--pal-ivory); font-weight: 700; }
.heroCtas { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 6px; }
.heroCtaSecondary { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 0 26px; background: transparent; color: var(--pal-ivory); border: 1px solid var(--pal-taupe); font-size: 14px; font-weight: 700; text-decoration: none; }
.heroCtaSecondary:hover { border-color: var(--pal-ivory); color: var(--pal-ivory); }

.joinCtas { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 32px; }
.joinCtas a { display: inline-flex; min-height: 52px; align-items: center; padding: 0 30px; border: 1px solid var(--pal-ivory); background: var(--pal-ivory); color: var(--pal-black); font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 3px; transition: transform 200ms ease, background-color 200ms ease, color 200ms ease; }
.joinCtas a:last-child { background: transparent; color: var(--pal-ivory); border-color: var(--pal-taupe); }
.joinCtas a:hover { transform: translateY(-2px); background: var(--pal-taupe); color: var(--pal-black); border-color: var(--pal-taupe); }
.joinCtas a:last-child:hover { background: var(--pal-taupe); color: var(--pal-black); }

/* Palette restoration (owner instruction, 2026-12-10): hero grounds return
   to the approved pre-precision version (Rich Black band, ivory type,
   charcoal panels). Warm tokens only -- no pure white, no pure black.
   New precision elements (eyebrow, sub, badges, caption bar) bind to the
   same original tokens. */
.hero { background: var(--pal-stone); color: var(--pal-ivory); }
.heroCopy { background: var(--pal-charcoal); border: 1px solid color-mix(in srgb, var(--pal-taupe) 45%, transparent); border-radius: 2px; padding: clamp(20px, 3vw, 40px); align-content: start; }
.heroCopy h1 { color: var(--pal-ivory); }
.heroEyebrow { border: 1px solid var(--pal-taupe); color: var(--pal-taupe); background: transparent; }
.heroSub { color: var(--pal-taupe); }
.heroLockupName { color: var(--pal-ivory); }
.heroLockupTag { color: var(--pal-taupe); }
.heroCopy .cta { background: var(--pal-ivory); color: var(--pal-black); border: 1px solid var(--pal-ivory); border-radius: 2px; }
.heroCopy .cta:hover { background: var(--pal-taupe); border-color: var(--pal-taupe); color: var(--pal-black); }
.heroCtaSecondary { border: 1px solid var(--pal-taupe); color: var(--pal-ivory); background: transparent; border-radius: 2px; }
.heroCtaSecondary:hover { border-color: var(--pal-ivory); color: var(--pal-ivory); background: transparent; }
.heroBadges li { border: 1px solid var(--pal-taupe); border-radius: 2px; background: var(--pal-charcoal); color: var(--pal-ivory); }
.heroBadges li:nth-child(2) { background: var(--pal-taupe); color: var(--pal-black); }
.captionBar { border: 1px solid var(--pal-taupe); border-radius: 2px; background: var(--pal-charcoal); }
.captionBar .frameTitle { color: var(--pal-ivory); }
.captionIndex { color: var(--pal-taupe); }
.hero .pauseToggle { color: var(--pal-taupe); border-color: var(--pal-taupe); background: transparent; }
.hero .pauseToggle:hover { color: var(--pal-ivory); border-color: var(--pal-ivory); }
.hero .ground { border: 1px solid var(--pal-taupe); border-radius: 2px; }

/* Allocation restoration: the supplier strip sits on the ivory trust band.
   Heading ink, tiles stone-taupe with charcoal hairline. */
.strip { background: var(--pal-ivory); color: var(--pal-black); }
.strip .stripTitle { color: var(--pal-black); }
.strip .tile { background: var(--pal-ivory); border: 1px solid var(--pal-charcoal); border-radius: 2px; }
/* Normalise baked-in white / beige backgrounds on supplier logo files so every
   mark sits on the same ivory tile. No new colour: multiply resolves to ivory. */
.strip .tilePhoto { width: 150px; height: 40px; mix-blend-mode: multiply; }
.strip .belowFold { background: var(--pal-ivory); }

/* Restoration polish (2026-12-10): eyebrow pill type and badge grid return
   with the restored dark hero grounds. */
.heroEyebrow { margin: 0; font-family: Montserrat, var(--font-display), sans-serif; font-size: 11px; font-weight: 600; letter-spacing: 0.18em; text-transform: uppercase; border: 1px solid var(--pal-taupe); border-radius: 999px; padding: 7px 14px; justify-self: start; color: var(--pal-taupe); background: transparent; }
.heroSub { margin: 0; font-size: clamp(15px, 1.3vw, 18px); line-height: 1.6; color: var(--pal-taupe); max-width: 48ch; text-wrap: balance; }
.heroPhotoCol { display: flex; flex-direction: column; gap: 12px; }
.heroBadges { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.heroBadges li { border: 1px solid var(--pal-taupe); border-radius: 2px; background: var(--pal-charcoal); color: var(--pal-ivory); font-size: 12.5px; font-weight: 700; text-align: center; padding: 10px 8px; }
.heroBadges li:nth-child(2) { background: var(--pal-taupe); color: var(--pal-black); }
.captionBar { width: min(1280px, calc(100% - 40px)); margin: 0 auto clamp(20px, 3vh, 36px); display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 20px; }
.captionBar .frameTitle { margin: 0; min-height: 0; }
@media (max-width: 900px) { .captionBar { width: calc(100% - 32px); } }
/* Seam alignment: at phone widths the caption is the plate's footer, so it
   takes exactly the plate's inset and sits flush under it. */
@media (max-width: 560px) { .captionBar { width: calc(100% - 32px); margin: 0 auto 18px; } }

/* Hero panel parity (owner review, 2026-12-10): the copy panel repeated the
   wordmark the header already carries, so that lockup is gone. The control
   chips moved inside the panel, which lets the photograph and the panel
   share one height: the photograph stretches to the panel, never shorter.
   Both CTA buttons take one width, height and weight. */
.heroSplit { align-items: stretch; }
.heroCopy { align-content: space-between; height: 100%; box-sizing: border-box; }
.heroPhotoCol { height: 100%; min-height: 0; }
.hero .ground { flex: 1 1 auto; height: auto; min-height: clamp(320px, 46svh, 480px); }
.heroCtas { align-items: stretch; }
.heroCopy .cta,
.heroCtaSecondary {
  min-width: 232px;
  min-height: 48px;
  padding: 0 26px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.01em;
  border-radius: 2px;
}
.heroBadges { margin-top: 4px; }
@media (max-width: 900px) {
  .heroSplit { align-items: start; }
  .heroCopy { height: auto; align-content: start; }
  .heroPhotoCol { height: auto; }
  .hero .ground { min-height: 0; height: clamp(320px, 46svh, 430px); }
  .heroCopy .cta,
  .heroCtaSecondary { min-width: 0; flex: 1 1 160px; }
}

/* On the stone hero ground the pause control needs ivory type: taupe on
   stone measures 3.96:1 at 11px. */
.pauseToggle { color: var(--pal-ivory); border-color: var(--pal-ivory); }

/* stone ground: the pause control needs ivory type at 11px. */
.hero .pauseToggle { color: var(--pal-ivory); border-color: var(--pal-ivory); }

/* Hero calm (owner review, 2026-12-10): the three control chips read as one
   set, so none of them is filled against the other two. The eyebrow line is
   gone from the markup; the panel now opens on the headline. */
.heroBadges li:nth-child(2) { background: var(--pal-charcoal); color: var(--pal-ivory); }
.heroSub { max-width: 46ch; }

/* Hero contrast (owner review, 2026-12-10): the sub-head and the outline
   button read washed out on the charcoal panel even though taupe measures
   7.0:1 at 15px. Both are lifted toward ivory while staying warm, and the
   outline border is drawn at the same presence as its label. Palette tokens
   only; no new literal. */
.heroSub { color: color-mix(in srgb, var(--pal-ivory) 82%, var(--pal-taupe)); }
.heroCtaSecondary { border-color: color-mix(in srgb, var(--pal-ivory) 70%, var(--pal-taupe)); }
.heroCtaSecondary:hover { background: var(--pal-taupe); border-color: var(--pal-taupe); color: var(--pal-black); }

/* Mobile pairing (owner review, 2026-12-10): the photograph sat below the
   copy panel as a detached 388px block. At phone widths the plate is drawn
   shorter, the gap above it tightens, and the caption bar is welded to the
   plate's bottom border so photograph + caption read as one figure under
   the panel instead of a free-floating image. No claim is added to the
   picture; the caption already describes what it shows. */
@media (max-width: 560px) {
  .heroSplit { gap: 12px; padding-block: 20px 0; }
  .heroCopy { padding: 18px 16px 20px; gap: 12px; }
  .heroPhotoCol { height: auto; gap: 0; }
  .heroPhotoCol .ground { height: clamp(196px, 54vw, 280px); border-bottom: 0; }
  .captionBar { margin: 0 auto; padding: 10px 12px; gap: 10px; }
  .captionBar .frameTitle { font-size: 12.5px; line-height: 1.45; }
}

/* Systems alignment band: one slim dark strip between the stone hero and the
   ivory supplier band, so the page steps stone -> charcoal -> ivory instead
   of jumping straight from dark to light. */
.fitStrip { background: var(--pal-charcoal); color: var(--pal-ivory); border-top: 1px solid var(--pal-taupe); }
.fitInner {
  width: min(1240px, calc(100% - 40px));
  margin-inline: auto;
  padding: clamp(14px, 1.6vw, 20px) 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 22px;
}
.fitLabel { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: color-mix(in srgb, var(--pal-ivory) 62%, var(--pal-taupe)); }
.fitNames { margin: 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 13px; font-weight: 600; color: var(--pal-ivory); }
.fitNote { margin: 0; flex: 1 1 320px; font-size: 12.5px; line-height: 1.5; color: color-mix(in srgb, var(--pal-ivory) 78%, var(--pal-taupe)); }
@media (max-width: 560px) {
  .fitInner { width: calc(100% - 32px); gap: 6px 12px; padding: 12px 0; }
  .fitLabel { font-size: 10px; letter-spacing: 0.14em; }
  .fitNames { font-size: 12px; gap: 4px 12px; }
  .fitNote { flex: 1 1 100%; font-size: 12px; line-height: 1.45; }
}
````

### `components/marketing/home-hovin-camera.module.css`

````css
.body { position: relative; flex: 1; min-height: 0; overflow: hidden; background: var(--pal-ivory); }
.splash { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 8px; background: var(--pal-ivory); opacity: 0; transition: opacity .5s; z-index: 3; pointer-events: none; }
.splash[data-on="1"] { pointer-events: auto; }
.splash[data-on="1"] { opacity: 1; animation: pulse 1.4s ease-in-out; }
.splash img { width: 52px; height: auto; }
.splash b { font-size: 15px; letter-spacing: .3em; color: var(--pal-black); }
@keyframes pulse { from { transform: scale(.85); } to { transform: scale(1); } }
.cam { position: absolute; inset: 0; background: var(--pal-black); opacity: 0; transition: opacity .6s; display: flex; flex-direction: column; }
.cam[data-on="1"] { opacity: 1; }
.top { display: flex; justify-content: space-between; padding: 8px 9px; font: 700 11px var(--font-mono, monospace); color: var(--pal-taupe); letter-spacing: .08em; }
.view { position: relative; flex: 1; margin: 0 8px 70px; border: 1px solid var(--pal-charcoal); background: var(--pal-charcoal); overflow: hidden; }
.carton { position: absolute; left: 22%; top: 24%; width: 56%; height: 38%; background: var(--pal-taupe); transform: rotate(-4deg); }
.carton i { position: absolute; left: 46%; top: 0; bottom: 0; width: 8%; background: var(--pal-taupe); }
.code { position: absolute; right: 24%; bottom: 36%; display: flex; gap: 1px; height: 16px; padding: 2px; background: var(--pal-ivory); align-items: stretch; }
.code span { background: var(--pal-black); }
.frame { position: absolute; inset: 20% 14% 28% 14%; border: 1px solid var(--pal-taupe); transition: border-color .4s, box-shadow .4s; }
.frame i { position: absolute; width: 12px; height: 12px; border: 2px solid var(--pal-taupe); }
.frame i:nth-child(1) { left: -2px; top: -2px; border-right: 0; border-bottom: 0; }
.frame i:nth-child(2) { right: -2px; top: -2px; border-left: 0; border-bottom: 0; }
.frame i:nth-child(3) { left: -2px; bottom: -2px; border-right: 0; border-top: 0; }
.frame i:nth-child(4) { right: -2px; bottom: -2px; border-left: 0; border-top: 0; }
.frame[data-lock="1"] { border-color: var(--pal-taupe); box-shadow: none; }
.frame[data-lock="1"] i { border-color: var(--pal-ivory); }
.sweep { position: absolute; left: 14%; right: 14%; top: 22%; height: 2px; background: var(--pal-taupe); box-shadow: none; animation: sweep 1.1s ease-in-out 2 alternate; }
@keyframes sweep { from { top: 22%; } to { top: 70%; } }
.hint { position: absolute; left: 0; right: 0; bottom: 6px; margin: 0; text-align: center; font-size: 15px; color: var(--pal-taupe); }
.card { position: absolute; left: 6px; right: 6px; bottom: 6px; background: var(--pal-ivory); border-radius: 12px; padding: 9px 10px; display: grid; gap: 4px; box-shadow: none; transform: translateY(110%); transition: transform .7s cubic-bezier(.2,.7,.2,1); z-index: 2; }
.card[data-on="1"] { transform: none; }
.card small { font-size: 15px; letter-spacing: .14em; color: var(--pal-charcoal); }
.card strong { font-size: 15px; color: var(--pal-black); font-weight: 600; }
.card p { display: flex; justify-content: space-between; margin: 0; padding: 3px 0; border-top: 1px solid var(--pal-taupe); font-size: 15px; color: var(--pal-charcoal); }
.card p b { color: var(--pal-black); font-weight: 600; }
.card button { all: unset; box-sizing: border-box; text-align: center; padding: 6px; border-radius: 8px; background: var(--pal-charcoal); color: var(--pal-ivory); font-size: 15px; font-weight: 600; transition: transform .2s, background .2s; }
.card button[data-press="1"] { background: var(--pal-taupe); color: var(--pal-black); transform: scale(.95); }
.card em { font-style: normal; font-size: 15px; color: var(--pal-charcoal); text-align: center; }
.done { display: grid; justify-items: center; gap: 3px; padding: 8px 0; }
.done i { width: 26px; height: 26px; border-radius: 50%; background: var(--pal-charcoal); color: var(--pal-ivory); display: grid; place-items: center; font-style: normal; font-size: 14.0px; animation: pop .5s cubic-bezier(.2,.7,.2,1); }
.done strong { font-size: 15px; }
.done span { font-size: 15px; color: var(--pal-charcoal); }
@keyframes pop { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
.nav { display: grid; grid-template-columns: repeat(3, 1fr); text-align: center; padding: 5px 0; font-size: 15px; color: var(--pal-charcoal); background: var(--pal-ivory); border-top: 1px solid var(--pal-taupe); flex: none; }
.nav span:nth-child(2) { color: var(--pal-black); font-weight: 700; }
@media (prefers-reduced-motion: reduce) { .splash, .card, .cam, .frame { transition: none; animation: none; } .sweep, .done i { animation: none; } }

/* dark twin */
:global([data-hovin-theme="dark"]) .body { background: var(--pal-black); }
:global([data-hovin-theme="dark"]) .splash { background: var(--pal-black); }
:global([data-hovin-theme="dark"]) .splash b { color: var(--pal-ivory); }
:global([data-hovin-theme="dark"]) .code { background: var(--pal-black); }
:global([data-hovin-theme="dark"]) .card { background: var(--pal-black); }
:global([data-hovin-theme="dark"]) .card small { color: var(--pal-taupe); }
:global([data-hovin-theme="dark"]) .card strong { color: var(--pal-ivory); }
:global([data-hovin-theme="dark"]) .card p { border-top: 1px solid var(--pal-black); color: var(--pal-taupe); }
:global([data-hovin-theme="dark"]) .card p b { color: var(--pal-ivory); }
:global([data-hovin-theme="dark"]) .card button { background: var(--pal-charcoal); }
:global([data-hovin-theme="dark"]) .card button[data-press="1"] { background: var(--pal-taupe); color: var(--pal-black); }
:global([data-hovin-theme="dark"]) .card em { color: var(--pal-taupe); }
:global([data-hovin-theme="dark"]) .done i { background: var(--pal-charcoal); }
:global([data-hovin-theme="dark"]) .done span { color: var(--pal-taupe); }
:global([data-hovin-theme="dark"]) .nav { color: var(--pal-taupe); background: var(--pal-black); border-top: 1px solid var(--pal-black); }
:global([data-hovin-theme="dark"]) .nav span:nth-child(2) { color: var(--pal-ivory); }

/* Owner design application, 2026-12-08. */

.cam { min-height:0; height:auto; }
.cam :is(p,li) { font-size:15px; }

/* Owner pass 2026-12-09 (third): item card stays on the phone screen. */
.card { transform: none; }
.splash b { color: var(--pal-black); }
.card button { background: var(--pal-charcoal); color: var(--pal-ivory); }

/* Homepage audit 2026-12-09: on mobile the camera screen is sized by the
   phone frame, not by a 470px floor that overflowed it. */
@media (max-width: 899px) {
  .cam { min-height: 0; }
}
````

### `components/marketing/home-hovin.module.css`

````css
.band { background: var(--pal-black); padding: clamp(28px, 4vw, 48px) 0; }
.bandShell { width: 100%; max-width: 1180px; margin: 0 auto; padding: 0 44px; }
.bandShell h2 { margin: 0; font-size: clamp(24px, 2.6vw, 34px); line-height: 1.08; font-weight: 400; color: var(--pal-ivory); letter-spacing: -0.01em; }
.wrap { height: 240vh; --hv-ground: var(--pal-black);
  background: var(--hv-ground); }
.sticky { position: sticky; top: 72px; height: calc(100vh - 72px); min-height: 640px; display: flex; align-items: center; }
.shell { width: 100%; max-width: 1180px; margin: 0 auto; padding: 0 44px; display: grid; grid-template-columns: 1fr 1fr; gap: 56px; align-items: center; }
.logo { display: block; width: clamp(132px, 16vw, 176px); height: auto; margin-bottom: 22px; }

.list { list-style: none; margin: 0 0 18px; padding: 0; display: grid; gap: 4px; }
.list button { all: unset; box-sizing: border-box; display: block; width: 100%; cursor: pointer; padding: 14px 0 14px 18px; border-inline-start: 2px solid var(--pal-taupe); transition: opacity .3s, border-color .3s; }
.list button.on { border-color: var(--pal-ivory); }
.list strong { display: block; font-size: 18.0px; font-weight: 500; color: var(--pal-ivory); margin-bottom: 4px; }
.list span { display: block; font-size: 15.0px; line-height: 1.5; color: var(--pal-taupe); max-width: 430px; }
.note { margin: 0 0 18px; font-size: 12.0px; color: var(--pal-taupe); }
.link { display: inline-block; padding: 11px 20px; border-radius: 10px; background: var(--pal-ivory); color: var(--pal-black); font-size: 14.0px; text-decoration: none; }
.stage { display: grid; place-items: center; height: 640px; }
.scale { position: relative; width: 300px; height: 620px; }
.slot { position: absolute; inset: 0; display: grid; place-items: center; transition: transform .7s cubic-bezier(.2,.7,.2,1), opacity .6s; }
/* No transform scaling: the phone is sized by CSS and always fits its well,
   so the frame edge never escapes the device at any viewport. */
.slot > div { transform: none; width: 100%; display: flex; justify-content: center; }
.slot[data-pos="now"] { opacity: 1; transform: translateX(0); }
.slot[data-pos="prev"] { opacity: 0; transform: translateX(-90px); }
.slot[data-pos="next"] { opacity: 0; transform: translateX(90px); }
@media (max-width: 899px) {
  .wrap { height: auto; padding: 48px 0; }
  .sticky { position: static; height: auto; min-height: 0; }
  .shell { grid-template-columns: 1fr; padding: 0 20px; gap: 28px; }
  .stage { height: 480px; }
  .slot > div { transform: scale(1.1); }
  .scale { height: 460px; }
}
@media (prefers-reduced-motion: reduce) { .slot { transition: none; } }

.definition { margin: 12px 0 0; font-size: 16.0px; line-height: 1.5; color: var(--pal-taupe); }
.help { margin: 0 auto; padding: 32px 24px 56px; max-width: 1180px; font-size: 16.0px; line-height: 1.5; color: var(--pal-taupe); }
.help a { color: var(--pal-ivory); text-decoration: underline; text-underline-offset: 3px; }

@media (prefers-reduced-motion: reduce) {
  .wrap { height: auto; padding: 48px 0; }
  .sticky { position: static; height: auto; min-height: 0; }
}

/* Ivory strip above the HOVIN body: heading and definition read in ink. */
.band h2 { color: var(--pal-black) !important; }
.band .definition { color: var(--pal-charcoal) !important; }

/* ===== Design pass 2026-12-08: the help line is the band between two darks ====
   Band 9. Ivory, so the black HOVIN band and the black footer never touch. */
.help {
  max-width: none; margin: 0;
  padding-block: clamp(24px, 3.4vw, 40px);
  padding-inline: max(clamp(20px, 4.5vw, 64px), calc((100% - 1240px) / 2));
  background: var(--pal-ivory); color: var(--pal-black);
  font-size: 15.0px;
}
.help a { color: var(--pal-black); text-decoration-color: var(--pal-taupe); text-underline-offset: 3px; }
.list button { border-inline-start-width: 1px; }

/* Owner design application, 2026-12-08. */

.wrap { height:auto; padding-block:64px; }
.sticky { position:static; height:auto; min-height:0; }
.stage { height:auto; min-height:620px; }
.scale { width:280px; height:auto; min-height:620px; }
.slot { position:relative; display:none; transform:none !important; }
.slot[data-pos="now"] { display:block; opacity:1; }
.slot > div { transform:none; }
.band h2 { text-wrap:balance; }
.note,.definition,.list span { font-size:15px; }


.band {background:var(--pal-ivory);}

/* Owner pass 2026-12-09: poolside plate in the copy column. */
.plate { margin-top: 26px; }

/* Owner pass 2026-12-09: no tick rules beside the list items. */
.list button { border-inline-start: 0; padding-left: 0; }
.list button.on span { color: var(--pal-ivory); }

/* Owner pass 2026-12-09 (second): HOVIN brand purple, this section only. */
.link { background: var(--pal-ivory); color: var(--pal-black); }
.link:hover { background: var(--pal-taupe); color: var(--pal-black); }

/* Owner pass 2026-12-09 (third): HOVIN purple on the wordmark sign and the
   active list state. The wordmark PNG is the previous purple version, set on
   ivory so its slate letters stay readable. */
.logo { background: var(--pal-ivory); padding: 10px 14px; }
.list button.on { background: var(--pal-charcoal); }
.list button.on strong, .list button.on span { color: var(--pal-ivory); }

/* Homepage audit 2026-12-09: one mobile ruleset for the phone. The well takes
   the phone width and the phone takes its own height; nothing is scaled or
   translated, so the top screen cannot render out of frame at 390. */
.slot > div { margin-inline: auto; }
@media (max-width: 899px) {
  .stage { height: auto; min-height: 0; }
  .scale { width: min(280px, calc(100vw - 40px)); height: auto; min-height: 0; }
  .slot > div { transform: none; }
}
.plate { max-width: 480px; }
@media (max-width: 899px) {
  .plate { max-width: 346px; }
}

/* One interactive phone on every width. The four-static-screens row is
   retired: it read as a gallery of unrelated frames, not a product demo.
   The single staged device is driven by the feature buttons at all sizes. */
.deviceRow { display: none !important; }
@media (min-width: 1100px) {
  .shell { grid-template-columns: minmax(0, 1fr) minmax(360px, 480px); gap: clamp(32px, 5vw, 72px); max-width: 1280px; align-items: center; }
  .stage { display: grid !important; }
}

/* Precision HOVIN captions (2026-12-10): problem-solved line under each
   device in the desktop showcase. Phone grounds unchanged. */
.deviceCell { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.deviceCaption { max-width: 280px; text-align: center; font-size: 13px; line-height: 1.5; color: var(--pal-taupe); }

/* Operable receiving demo: transport under the phone, solver grammar. */
.stageCol { display: flex; flex-direction: column; align-items: center; gap: 18px; min-width: 0; }
.transportWrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.transport { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.transportBtn { min-height: 44px; padding: 0 18px; border: 1px solid var(--pal-taupe); border-radius: 8px; background: transparent; color: var(--pal-ivory); font-family: var(--font-display), sans-serif; font-size: 15px; font-weight: 600; cursor: pointer; }
.transportBtn[data-primary="1"] { background: var(--pal-ivory); color: var(--pal-black); border-color: var(--pal-ivory); }
.transportBtn:hover { border-color: var(--pal-ivory); }
.transportBtn:disabled { opacity: .45; cursor: default; }
.phaseLabel { margin: 0; font-size: 13px; line-height: 1.5; color: var(--pal-taupe); text-align: center; }
.themeChip { min-height: 36px; padding: 0 16px; border: 1px solid var(--pal-taupe); border-radius: 999px; background: transparent; color: var(--pal-ivory); font-family: var(--font-display), sans-serif; font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; cursor: pointer; }
.themeChip:hover { border-color: var(--pal-ivory); }
.illustrative { margin: 0; font-size: 12px; line-height: 1.5; color: var(--pal-taupe); text-align: center; }
````

### `components/marketing/home-premium.css`

````css
/* Premium editorial layer — applies the by-reef *factors* (uppercase editorial
   type, deliberate rhythm, interactive hover feedback) to the sections below
   the hero. No colour literals: every colour resolves through locked tokens in
   app/palette.css. The solver module is explicitly excluded and untouched. */

/* ---- 1. Editorial section headings: uppercase, Montserrat 700 ---- */
[data-homepage] h2:not([class*="solver"]):not([class*="titleAccent"]),
[data-homepage] [data-section="supplier-strip"] h3,
[data-homepage] [class*="home-cost-now-module"] h2,
[data-homepage] [data-section="five-cards"] h2,
[data-homepage] [class*="home-hovin-module"] h2,
[data-homepage] [class*="home-scroll-story-module"] h2,
[data-homepage] [data-section="join-network"] h2 {
  font-family: Montserrat, var(--font-display), sans-serif !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: -0.01em !important;
  line-height: 1.08 !important;
}

/* Evidence block heading (on ivory, not a dark surface) — included above via
   the generic rule; kept here for clarity of intent. */

/* ---- 2. Deliberate section rhythm: generous vertical breathing ---- */
[data-homepage] > section:not([class*="solver"]),
[data-homepage] > div[data-section] {
  padding-top: clamp(64px, 8vw, 112px) !important;
  padding-bottom: clamp(64px, 8vw, 112px) !important;
}

/* ---- 3. Interactive hover feedback on proof tiles and cards ---- */
[data-homepage] [data-section="evidence"] [class*="grid"] > div,
[data-homepage] [class*="home-advantage-panels"] [class*="card"],
[data-homepage] [class*="home-cost-now"] [class*="row"] {
  transition: transform 220ms cubic-bezier(.22,.61,.36,1), border-color 220ms ease, background-color 220ms ease !important;
}
[data-homepage] [data-section="evidence"] [class*="grid"] > div:hover,
[data-homepage] [class*="home-advantage-panels"] [class*="card"]:hover,
[data-homepage] [class*="home-cost-now"] [class*="row"]:hover {
  transform: translateY(-4px) !important;
  border-color: var(--pal-taupe) !important;
}

/* ---- 4. Focus-visible on every interactive card/tile ---- */
[data-homepage] a:focus-visible,
[data-homepage] button:focus-visible {
  outline: 2px solid var(--pal-ivory) !important;
  outline-offset: 3px !important;
}

/* ---- 5. Reduced motion: no transforms or transitions ---- */
@media (prefers-reduced-motion: reduce) {
  [data-homepage] [data-section="evidence"] [class*="grid"] > div,
  [data-homepage] [class*="home-advantage-panels"] [class*="card"],
  [data-homepage] [class*="home-cost-now"] [class*="row"] {
    transition: none !important;
  }
  [data-homepage] [data-section="evidence"] [class*="grid"] > div:hover,
  [data-homepage] [class*="home-advantage-panels"] [class*="card"]:hover,
  [data-homepage] [class*="home-cost-now"] [class*="row"]:hover {
    transform: none !important;
  }
}
````

### `components/marketing/home-solver-motion.module.css`

````css
/* The solver section, operable. Approved palette only. Logical properties
   throughout: the Arabic layout mirrors through the same grid. */

.root {
  background: var(--pal-black);
  color: var(--pal-ivory);
  border-block-start: 1px solid var(--pal-taupe);
  font-family: var(--font-sans, system-ui, sans-serif);
}

.shell {
  max-width: 1180px;
  margin: 0 auto;
  padding: clamp(44px, 6vw, 80px) clamp(20px, 4vw, 44px);
  display: grid;
  grid-template-columns: minmax(260px, 1fr) minmax(0, 1.7fr);
  gap: clamp(28px, 4vw, 56px);
  align-items: start;
}

.title {
  margin: 0 0 16px;
  font-size: clamp(28px, 3.4vw, 44px);
  line-height: 1.08;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.line {
  margin: 0 0 28px;
  font-size: 16px;
  line-height: 1.55;
  color: var(--pal-taupe);
  max-width: 420px;
}

.beats {
  list-style: none;
  margin: 0 0 28px;
  padding: 0;
  display: grid;
  gap: 18px;
}

.beatItem {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.beatMark {
  flex: none;
  width: 10px;
  height: 10px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--pal-sage);
}

.beatText {
  display: grid;
  gap: 3px;
}

.beatLabel {
  font-size: 15px;
  font-weight: 600;
}

.beatLine {
  font-size: 15px;
  line-height: 1.5;
  color: var(--pal-taupe);
}

.provenance {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--pal-gray);
}

.board {
  background: var(--pal-ivory);
  color: var(--pal-charcoal);
  border-radius: 16px;
  padding: clamp(18px, 2.6vw, 28px);
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-items: flex-end;
  margin-bottom: 18px;
}

.field {
  display: grid;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
}

.field input {
  min-height: 44px;
  width: 170px;
  padding: 0 12px;
  border: 1px solid var(--pal-taupe);
  border-radius: 8px;
  background: var(--pal-ivory);
  color: var(--pal-charcoal);
  font-size: 16px;
  font-variant-numeric: tabular-nums;
}

.reset {
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid var(--pal-charcoal);
  border-radius: 8px;
  background: transparent;
  color: var(--pal-charcoal);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}

.reset:hover {
  background: var(--pal-charcoal);
  color: var(--pal-ivory);
}

.board input:focus-visible,
.board button:focus-visible,
.board a:focus-visible {
  outline: 3px solid var(--pal-black);
  outline-offset: 2px;
}

.headRow,
.row {
  display: grid;
  grid-template-columns: minmax(96px, 1.2fr) 148px minmax(70px, 0.7fr) minmax(86px, 0.8fr) 52px minmax(124px, 1fr);
  gap: 12px;
  align-items: center;
}

.headRow {
  font-size: 13px;
  color: var(--pal-gray);
  padding-bottom: 10px;
}

.row {
  padding: 10px 0;
  border-top: 1px solid var(--pal-taupe);
}

.cellItem {
  font-size: 15px;
  font-weight: 600;
}

.stepper {
  display: inline-flex;
  border: 1px solid var(--pal-charcoal);
  border-radius: 8px;
  overflow: hidden;
}

.stepper button {
  flex: none;
  width: 44px;
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--pal-charcoal);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.2s;
}

.stepper button:hover {
  background: var(--pal-taupe);
}

.stepper input {
  width: 56px;
  min-height: 44px;
  border: 0;
  border-inline-start: 1px solid var(--pal-taupe);
  border-inline-end: 1px solid var(--pal-taupe);
  background: var(--pal-ivory);
  color: var(--pal-charcoal);
  font-size: 16px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.cellUnit,
.cellTotal {
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.cellTotal {
  font-weight: 600;
}

.cellSupplier {
  font-size: 15px;
  font-weight: 600;
  text-align: center;
}

.cellStatus {
  font-size: 13px;
  line-height: 1.4;
}

.cellStatus[data-ok="0"] {
  background: var(--pal-taupe);
  color: var(--pal-black);
  border-radius: 999px;
  padding: 6px 10px;
}

.foot {
  display: flex;
  flex-wrap: wrap;
  gap: 18px 28px;
  align-items: center;
  justify-content: space-between;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid var(--pal-charcoal);
}

.totalBlock {
  display: grid;
  gap: 2px;
}

.footLabel {
  font-size: 13px;
  font-weight: 600;
  color: var(--pal-gray);
}

.totalValue {
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.statusBlock {
  display: grid;
  gap: 4px;
  font-size: 15px;
}

.statusBlock p {
  margin: 0;
}

.statusBlock p[data-ok="0"] {
  font-weight: 600;
}

.create {
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  padding: 0 26px;
  border-radius: 8px;
  background: var(--pal-charcoal);
  color: var(--pal-ivory);
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.2s, color 0.2s;
}

.create:hover {
  background: var(--pal-black);
}

@media (max-width: 980px) {
  .shell {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 719px) {
  .headRow {
    display: none;
  }

  .row {
    grid-template-columns: 1fr auto;
    grid-template-areas:
      "item total"
      "qty qty"
      "unit supplier"
      "status status";
    row-gap: 8px;
  }

  .cellItem { grid-area: item; }
  .stepper { grid-area: qty; justify-self: start; }
  .cellUnit { grid-area: unit; text-align: start; }
  .cellTotal { grid-area: total; }
  .cellSupplier { grid-area: supplier; text-align: end; }
  .cellStatus { grid-area: status; justify-self: start; }

  .field input {
    width: 150px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .reset,
  .stepper button,
  .create {
    transition: none;
  }
}

.plate { border-radius: 12px; margin-bottom: 20px; }
.stages { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.stageBtn { min-height: 44px; padding: 0 16px; border: 1px solid var(--pal-charcoal); border-radius: 999px; background: transparent; color: var(--pal-charcoal); font-size: 14px; font-weight: 600; cursor: pointer; transition: background-color .2s, color .2s; }
.stageBtn[data-on="1"] { background: var(--pal-charcoal); color: var(--pal-ivory); }
.board[data-stage="0"] .cellSupplier, .board[data-stage="0"] .cellStatus { opacity: .45; }
.board[data-stage="1"] .cellUnit { opacity: .45; }
.board[data-stage="2"] .cellSupplier, .board[data-stage="4"] .cellSupplier { background: var(--pal-taupe); border-radius: 6px; padding: 4px 0; }
.board[data-stage="3"] .cellStatus { font-weight: 700; }
@media (prefers-reduced-motion: reduce) {
  .stageBtn { transition: none; }
}
.plate { max-width: 340px; }

/* Second-ruleset fixes: heading colour explicit (page-level h2 rules win over
   inheritance), heading spans the block, stages change the panel, gold markers. */
.root .title { color: var(--pal-ivory); }
.root .line { color: var(--pal-taupe); }
.shell { grid-template-areas: "head head" "copy board"; padding-block: clamp(36px, 4vw, 56px); }
.headBlock { grid-area: head; }
.headBlock .title { margin-bottom: 12px; }
.headBlock .line { margin-bottom: 0; max-width: 720px; }
.copy { grid-area: copy; }
.board { grid-area: board; }
.stageTitleWrap { position: relative; width: 100%; }

.stageTitle {
  margin: 0 0 clamp(10px, 1.5vw, 14px);
  font-family: Montserrat, var(--font-display), sans-serif;
  font-size: clamp(20px, 2.5vw, 28px);
  font-weight: 700;
  color: var(--pal-charcoal);
  text-transform: uppercase;
  letter-spacing: -0.01em;
  line-height: 1.12;
}
.cellOpening { display: none; }
.board[data-stage="1"] .cellOpening { display: block; margin-top: 4px; font-size: 13px; font-weight: 400; color: var(--pal-gray); }
.board[data-stage="0"] :is(.cellUnit, .cellTotal, .cellSupplier, .cellStatus) { display: none; }
.board[data-stage="1"] :is(.cellUnit, .cellTotal, .cellSupplier, .cellStatus) { display: none; }
.board[data-stage="2"] :is(.cellTotal, .cellStatus) { opacity: .35; }
.board[data-stage="3"] :is(.cellUnit, .cellSupplier) { opacity: .35; }
.stages { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 4px; }
.stageBtn { flex: 0 0 auto; }
.beatMark { background: var(--pal-gold); }
.plate { margin-inline: auto; }
.plate img { transform: none !important; }
@media (max-width: 980px) {
  .shell { grid-template-areas: "head" "copy" "board"; }
}
@media (max-width: 719px) {
  .row { grid-template-columns: minmax(0, 1fr) 148px 84px; grid-template-areas: "item qty total"; }
  .cellUnit, .cellSupplier, .cellStatus { display: none; }
}

/* Request presets (2026-12-10): three question-shaped starting points above
   the table. Each one sets quantities only, and says so in one quiet line. */
.presets { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 6px; }
.presetBtn {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--pal-charcoal);
  border-radius: 999px;
  background: var(--pal-ivory);
  color: var(--pal-charcoal);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.presetBtn[data-on="1"] { background: var(--pal-charcoal); color: var(--pal-ivory); }
.board .presetNote { margin: 0 0 14px; font-size: 13px; line-height: 1.45; color: var(--pal-charcoal); opacity: .78; }
.supplierLabel { display: none; }
@media (prefers-reduced-motion: reduce) { .presetBtn { transition: none; } }

/* Grid track must be allowed to shrink below item min-content at small widths. */
.shell > * { min-width: 0; }
@media (max-width: 980px) {
  .shell { grid-template-columns: minmax(0, 1fr); }
}


/* Second fix block: no empty band over 48px inside the solver block. */
.shell { gap: clamp(24px, 3vw, 40px); padding-block: clamp(36px, 3.4vw, 48px); }

/* Benchmark frame: fixed plan-area box, reserved digit widths, one track rail,
   plate fills its column, compact 40px rows at 390. Nothing reflows per stage. */
.shell { align-items: stretch; }
.copy { display: flex; flex-direction: column; }
.plate { flex: 1 1 auto; min-height: 220px; width: 100%; max-width: none; margin-inline: 0; pointer-events: none; }
.rows { height: 520px; overflow-y: auto; }
.cellUnit, .cellTotal { font-variant-numeric: tabular-nums; }
.cellTotal { min-width: 8ch; }
.totalValue { font-variant-numeric: tabular-nums; min-width: 10ch; display: inline-block; }
.stepper button, .stageBtn, .create, .reset { transition: none; }
.board[data-stage="4"] .cellSupplier { background: var(--pal-sage); color: var(--pal-black); border-radius: 6px; padding: 6px 0; font-weight: 700; }
/* Keep stage tabs reachable while the contained schedule scrolls. */
.stages { position: sticky; top: 72px; z-index: 5; background: var(--pal-ivory); padding-block: 6px; }
.stages::before { content: ""; position: absolute; left: 12px; right: 12px; top: 50%; height: 2px; background: var(--pal-taupe); }
.stageBtn { position: relative; background: var(--pal-ivory); }
.stageBtn[data-on="1"] { background: var(--pal-charcoal); }
.board .provenance { color: var(--pal-charcoal); margin-top: 12px; }
@media (max-width: 719px) {
  .beats { min-height: 96px; }
  .beatItem { display: none; }
  .beats[data-activebeat="0"] .beatItem:nth-child(1) { display: flex; }
  .beats[data-activebeat="1"] .beatItem:nth-child(2) { display: flex; }
  .beats[data-activebeat="2"] .beatItem:nth-child(3) { display: flex; }
  .plate { flex: none; height: 260px; min-height: 0; }
  .row { min-height: 0; }
}

/* Benchmark trims at 390: compact chrome so the block stays under 1600px,
   rows at a true 40px pitch, plate drawn at its file width (346px). */
@media (max-width: 719px) {
  .shell { padding-block: 24px; gap: 16px; }
  .beats { min-height: 78px; }
  .board { padding: 18px; }
  .controls { gap: 10px; }
  .field { flex: 1 1 110px; }
  .field input { width: 100%; }
  .reset { padding: 0 14px; }
  .cellItem { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .plate { width: min(100%, 346px); margin-inline: auto; }
}

/* Defect fixes: pinned region heights (identical block and total position at
   every stage), board labels at Charcoal on Ivory, unclipped quantity inputs. */
.stageTitle { height: 25px; }
.headRow { color: var(--pal-charcoal); }
.footLabel { color: var(--pal-charcoal); }
.cellOpening { color: var(--pal-charcoal); }
.cellStatus { white-space: nowrap; height: 44px; display: flex; align-items: center; }
.cellItem { white-space: nowrap; overflow: hidden; }
.stepper input { flex: none; appearance: textfield; -moz-appearance: textfield; padding: 0 2px; }
.stepper input::-webkit-outer-spin-button, .stepper input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
@media (min-width: 720px) {
  .controls { height: 70px; }
  .headRow { height: 30px; align-items: center; }
  .foot { height: 161px; align-content: start; }
}
.board .provenance { min-height: 23px; }
.board[data-stage="1"] .cellOpening { color: var(--pal-charcoal); }

/* The demo: one annotation in reserved space outside the canvas, a single
   500ms stage transition, transport controls. Reduced motion shows the whole
   story statically with no animation at all. */
.annotationLive { margin: 0 0 20px; min-height: 84px; font-size: 17px; line-height: 1.5; color: var(--pal-ivory); }
.annotationsAll { display: none; }
.rows { animation: stageIn .5s cubic-bezier(.2, 0, 0, 1); }
@keyframes stageIn { from { opacity: .35; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.transportBtn { min-height: 44px; padding: 0 18px; border: 1px solid var(--pal-charcoal); border-radius: 8px; background: var(--pal-charcoal); color: var(--pal-ivory); font-size: 15px; font-weight: 600; cursor: pointer; }
.transportBtn:disabled { opacity: .45; cursor: default; }
.srOnly { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  .annotationLive { display: none; }
  .annotationsAll { display: grid; gap: 10px; margin: 0 0 20px; padding: 0; list-style: none; font-size: 15px; line-height: 1.5; color: var(--pal-ivory); }
  .rows { animation: none !important; }
  .transportBtn { display: none; }
}

/* Demo fixes: controls fit one desktop row inside the pinned height; stage
   rail fits the board width; mobile rows keep names and hide unit/supplier/
   status cells (the flex status pin must not resurrect them). */
.transportBtn { padding: 0 14px; }
.stageBtn { padding: 0 12px; font-size: 13px; }
@media (min-width: 720px) {
  .field input { width: 124px; }
}


/* Executive solver layout (owner instruction, 2026-12-10): the five-step
   workflow column sticks while the simulator board carries the demo. */
.shell { max-width: 1280px; grid-template-columns: 35fr 65fr; grid-template-areas: "head head" "copy board"; }
.copy { position: sticky; top: 88px; align-self: start; max-height: calc(100svh - 112px); overflow-y: auto; }
.board { border: 1px solid color-mix(in srgb, var(--pal-taupe) 45%, transparent); border-radius: 12px; }
@media (max-width: 980px) { .copy { position: static; max-height: none; overflow: visible; } }

/* Precision solver summary (2026-12-10): three flat badges above the table,
   computed from the recorded run inputs. Grounds unchanged. */
.summaryStrip { grid-area: head; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.summaryStrip span { border: 1px solid var(--pal-taupe); border-radius: 2px; background: var(--pal-charcoal); color: var(--pal-ivory); font-size: 13.5px; font-weight: 700; text-align: center; padding: 10px 12px; font-variant-numeric: tabular-nums; }
@media (max-width: 719px) { .summaryStrip { grid-template-columns: 1fr; } }

/* Precision solver summary placement (2026-12-10): own row above the head
   block; the head block keeps the second row. */
.summaryStrip { grid-area: auto; }
.shell { grid-template-areas: "summary summary" "head head" "copy board"; }
.headBlock { grid-area: head; }

/* Solver stage legibility (owner instruction, 2026-12-10): stage 0 and 1
   keep every column visible but reveal progressively -- not-yet-revealed
   values render at reduced opacity instead of display:none, so no column
   ever renders blank under its header. The plate fills the sticky copy
   column height so no void sits beneath it. */
.board[data-stage="0"] :is(.cellUnit, .cellTotal, .cellSupplier, .cellStatus) { display: flex; opacity: .38; }
.board[data-stage="1"] :is(.cellUnit, .cellTotal, .cellSupplier, .cellStatus) { display: flex; opacity: .38; }
.copy { height: 100%; }
.plate { flex: 1 1 auto; min-height: 0; }
@media (max-width: 980px) { .copy { height: auto; } .plate { flex: none; height: 260px; } }

/* Solver mobile stack (2026-12-10): below 980px the copy column goes full
   width above the board; the plate is a full-width 260px band. */
@media (max-width: 980px) {
  .shell { grid-template-columns: minmax(0, 1fr); grid-template-areas: "summary" "head" "copy" "board"; }
  .summaryStrip { grid-area: summary; }
  .headBlock { grid-area: head; }
  .copy { grid-area: copy; height: auto; }
  .plate { width: 100%; height: 260px; flex: none; }
}

/* Phone layout (owner round, 2026-12-10): the plan is a stack of cards, not a
   squeezed table. Name and line total on the first line, a 44px stepper and
   the awarded supplier on the second, and the stock-minimum warning on a
   third line that only exists while a line is below its minimum. The table
   no longer scrolls inside the page, so nothing is trapped behind a nested
   scroll area on a phone. */
@media (max-width: 719px) {
  .rows { height: auto; overflow: visible; }
  .row {
    height: auto;
    padding: 14px 0;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "item total"
      "qty supplier";
    column-gap: 12px;
    row-gap: 10px;
    align-items: center;
  }
  .cellItem {
    grid-area: item;
    font-size: 15px;
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
  .stepper { grid-area: qty; width: auto; justify-self: start; }
  .stepper button { width: 44px; min-height: 44px; font-size: 20px; }
  .stepper input { width: 56px; min-height: 44px; font-size: 16px; }
  .cellTotal { grid-area: total; font-size: 16px; }
  .cellSupplier { grid-area: supplier; justify-self: end; white-space: nowrap; display: flex; align-items: center; }
  .supplierLabel { display: inline; font-weight: 400; color: var(--pal-charcoal); opacity: .7; margin-inline-end: 4px; }
  .cellUnit { display: none; }
  .cellStatus { grid-area: auto; grid-column: 1 / -1; height: auto; justify-self: start; display: none; }
  .board[data-stage="2"] .cellStatus,
  .board[data-stage="3"] .cellStatus,
  .board[data-stage="4"] .cellStatus { display: inline-flex; }
  .cellStatus[data-ok="0"] { padding: 6px 10px; }
  .board[data-stage="0"] :is(.cellUnit, .cellSupplier, .cellStatus),
  .board[data-stage="1"] :is(.cellUnit, .cellSupplier, .cellStatus) { display: none; }

  .controls { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: end; }
  .controls > * { min-width: 0; }
  .field { flex: none; }
  .field input { width: 100%; }
  .reset { grid-column: 1 / -1; justify-self: start; }
}

/* Tablet band 720px to 1150px (owner round, 2026-12-11). The six-column plan
   row needs about 590px of board. Between 981px and 1150px the two-column
   desktop split left the board only 522px to 620px, so the row pushed past its
   column: .rows, already overflow-y: auto at 520px, became a nested scroller
   and between 981px and 1050px the head row even pushed the page itself
   sideways. The band now stacks the copy above the board like the phone
   layout, compacts the six tracks to the narrowest board in the band, lets
   every cell shrink below its content, and shows the whole plan instead of
   scrolling inside it. Below 720px the phone card layout applies; above
   1150px the desktop tracks and sticky copy are untouched. */
@media (min-width: 720px) and (max-width: 1150px) {
  .shell {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "summary" "head" "copy" "board";
  }

  .copy {
    position: static;
    height: auto;
    max-height: none;
    overflow: visible;
  }

  .plate {
    flex: none;
    height: 260px;
  }

  .headRow,
  .row {
    grid-template-columns: minmax(84px, 1.2fr) 148px 62px 80px 52px minmax(118px, 1fr);
    gap: 8px;
  }

  /* A cell that refuses to shrink below its content is what pushes the row
     past its track. */
  .headRow > *,
  .row > * {
    min-width: 0;
  }

  .cellItem {
    text-overflow: ellipsis;
  }

  .cellSupplier {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The verdict keeps its words and wraps instead of spilling out of the row. */
  .cellStatus {
    white-space: normal;
  }

  /* Eight lines at these sizes fit well inside the band, so the plan is not a
     scroll box here. */
  .rows {
    height: auto;
    max-height: none;
    overflow: visible;
  }
}
````

### `components/marketing/homepage-editorial.module.css`

````css
.page {
  --font-editorial: var(--font-display, "Plus Jakarta Sans", "SF Pro Display", "SF Pro", sans-serif);
  --home-paper: var(--pal-ivory);
  --home-ink: var(--pal-black);
  --home-stone: var(--pal-taupe);
  --home-olive: var(--pal-gray);
  --home-brass: var(--pal-black);
  --hv-ground: var(--pal-black);
  background: var(--hv-ground);
  color: var(--home-ink);
  overflow: clip;
}

:global(body):has(.page) {
  --hv-header: var(--pal-ivory);
  --hv-canvas: var(--pal-ivory);
  --hv-surface: var(--pal-ivory);
  --hv-border: var(--pal-taupe);
  --hv-text-primary: var(--pal-black);
  --hv-text-secondary: var(--pal-gray);
  --hv-text-muted: var(--pal-gray);
  --hv-button-bg: var(--pal-black);
  --hv-button-text: var(--pal-ivory);
  --hv-action-blue: var(--pal-black);
  --hv-action-blue-text: var(--pal-ivory);
  --hv-footer-bg: var(--pal-black);
  --hv-footer-text: var(--pal-ivory);
  --hv-footer-muted: var(--pal-taupe);
  --hv-bg-canvas: var(--pal-ivory);
  --hv-bg-surface: var(--pal-ivory);
  --hv-bg-elevated: var(--pal-ivory);
  --hv-border-subtle: var(--pal-taupe);
  --hv-logo-plate: var(--pal-ivory);
  --hv-surface-secondary: var(--pal-gray);
  --hv-surface-muted: var(--pal-gray);
  --hv-accent-focus: var(--pal-black);
}

:global(html):has(.page),
:global(body):has(.page) {
  background: var(--pal-black);
}

:global(html[data-theme="dark"]):has(.page),
:global(html[data-theme="dark"] body):has(.page) {
  background: var(--pal-black);
}

:global(html[data-theme="dark"]) .page {
  --home-paper: var(--pal-black);
  --home-ink: var(--pal-ivory);
  --home-stone: var(--pal-gray);
  --home-olive: var(--pal-gray);
  --home-brass: var(--pal-taupe);
}

/* Dark canvas keeps bright ink on the remaining surfaces. */
:global(html[data-theme="dark"]) .page :is(
  .kicker,
  .atelierFlow,
  .heroCarousel,
  .trailSection,
  .stageSelector,
  .stageButton,
  .ledgerPanel,
  .ledgerStatus,
  .trailControls,
  .etaBadge,
  .areaRow,
  .categorySupplierBar,
  .catalogueTotals,
  .productCard,
  .productFrame,
  .productSecondaryAction,
  .planningSection
) {
  --hv-bg-surface: var(--pal-black);
  --hv-bg-elevated: var(--pal-black);
  --hv-text-primary: var(--pal-ivory);
  --hv-text-secondary: var(--pal-gray);
  --hv-text-muted: var(--pal-gray);
  --hv-border-subtle: var(--pal-gray);
  --hv-accent-focus: var(--pal-taupe);
}

/* Selected upper content panels are true white with dark mauve ink. */
:global(html[data-theme="dark"]) .page :is(.atelierRoles, .atelierFlow) {
  --hv-bg-surface: var(--pal-ivory);
  --hv-bg-elevated: var(--pal-ivory);
  --hv-text-primary: var(--pal-black);
  --hv-text-secondary: var(--pal-black);
  --hv-text-muted: var(--pal-black);
  --hv-border-subtle: var(--pal-black);
  --hv-accent-focus: var(--pal-black);
  --hv-button-bg: var(--pal-black);
  --hv-button-text: var(--pal-ivory);
  background: var(--pal-ivory);
  color: var(--pal-black);
  border-color: var(--pal-black);
}

:global(html[data-theme="dark"]) .page :is(.atelierRoleTabs, .atelierFlowDetail) {
  border: 1px solid var(--pal-black);
}

:global(html[data-theme="dark"]) .page :is(
  .atelierRoleTab,
  .atelierFlowButton,
  .atelierRoleCopy,
  .atelierFlowDetail
):focus-visible {
  outline: 2px solid var(--pal-black);
  outline-offset: 2px;
}

:global(html[data-theme="dark"]) .page .areaRow:hover,
:global(html[data-theme="dark"]) .page .areaRow:focus-visible {
  background: var(--pal-black);
  color: var(--pal-ivory);
}

.page *,
.page *::before,
.page *::after {
  box-sizing: border-box;
  border-radius: 0px;
}

.page h1,
.page h2,
.page h3,
.page p,
.page figure,
.page figcaption {
  margin: 0;
}

.sectionShell {
  width: min(1320px, 100%);
  margin-inline: auto;
}

.kicker {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  padding: 6px 9px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  color: var(--hv-text-primary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.4;
  text-transform: none;
}

.hero {
  background: var(--home-paper);
  border-bottom: 1px solid var(--home-stone);
}

.heroTop {
  position: relative;
  padding: 0;
  overflow: hidden;
  background: var(--home-paper);
  color: var(--home-ink);
}

.heroTop::after {
  content: none;
}

.heroTopInner {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: 100%;
  margin-inline: auto;
  gap: 0;
  padding: 0;
}

.heroKicker {
  justify-self: start;
  margin: 0;
  padding: 7px 10px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-elevated);
  color: var(--hv-text-primary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.4;
  text-transform: none;
}

.heroCopy {
  position: absolute;
  z-index: 3;
  inset: auto clamp(20px, 8vw, 11rem) clamp(28px, 6vw, 5rem) auto;
  display: grid;
  justify-items: start;
  align-content: start;
  gap: 18px;
  width: min(calc(33.333% - 32px), 440px);
  padding: clamp(20px, 2.5vw, 36px);
  background: var(--home-paper);
  color: var(--home-ink);
  text-align: start;
}

.hero h1 {
  max-width: 13ch;
  margin: 0;
  color: var(--home-ink);
  font-family: var(--hv-serif);
  font-size: clamp(28px, 3.2vw, 52px);
  font-weight: 600;
  letter-spacing: -0.045em;
  line-height: 1.02;
  text-wrap: balance;
}

.heroSignature {
  position: absolute;
  inset: 0 0 auto auto;
  width: 76px;
  height: 10px;
  transform: translate(20%, 58%) rotate(-42deg);
  transform-origin: center;
  background: var(--home-brass);
}

.heroSubhead {
  max-width: 40ch;
  margin: 0;
  color: var(--home-olive);
  font-size: 15.0px;
  font-weight: 600;
  line-height: 1.55;
}

.heroActionRow,
.heroActions,
.heroActionShelf,
.heroMetricsShell,
.heroKpis,
.heroKpi,
.heroStatusBar {
  display: none;
}

.atelierOpening {
  --atelier-gutter: clamp(18px, 4vw, 34px);
  width: min(1320px, 100%);
  margin-inline: auto;
  padding: 40px var(--atelier-gutter) 44px;
}

.atelierTitle {
  position: relative;
  padding-left: 20px;
  border-left: 1px solid var(--hv-border-subtle);
}

.atelierEyebrow {
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.6;
  text-transform: none;
}

.atelierTitle h1 {
  max-width: 660px;
  margin: 30px 0 24px;
  color: var(--hv-text-primary);
  font-family: var(--hv-serif);
  font-size: clamp(34px, 5vw, 58px);
  font-weight: 400;
  letter-spacing: -0.04em;
  line-height: 1.07;
  text-wrap: balance;
}

.atelierTitle h1 em {
  color: var(--hv-text-secondary);
  font-style: normal;
  font-weight: 400;
}

.atelierLead {
  max-width: 410px;
  color: var(--hv-text-secondary);
  font-size: 14.0px;
  font-weight: 500;
  line-height: 1.7;
}

.atelierGallery {
  display: grid;
  grid-template-columns: 1.35fr 0.8fr;
  gap: 30px 52px;
  align-items: center;
  margin-top: 38px;
}

.atelierFigure {
  min-width: 0;
  margin: 0;
}

.atelierProperty {
  grid-column: 1 / -1;
  width: 100%;
  max-width: none;
  margin-inline: 0;
  justify-self: stretch;
}

.atelierPhotoFrame {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: var(--hv-bg-elevated);
}

.atelierPhoto {
  display: block;
  width: 100%;
  height: auto;
  object-fit: contain;
}

.atelierFigure figcaption {
  padding-top: 10px;
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.4;
  text-transform: none;
}

.atelierProperty figcaption {
  padding-inline: var(--atelier-gutter);
}

.atelierNote {
  padding-left: 20px;
}

.atelierNote strong {
  display: block;
  color: var(--hv-text-primary);
  font-family: var(--hv-serif);
  font-size: 40.0px;
  font-weight: 400;
  letter-spacing: -0.04em;
  line-height: 1.1;
}

.atelierNote p {
  margin-top: 18px;
  color: var(--hv-text-secondary);
  font-size: 12.0px;
  font-weight: 500;
  line-height: 1.7;
}

.atelierEngagement {
  display: grid;
  gap: 14px;
  margin-top: 28px;
}

.atelierScopeNote {
  color: var(--hv-text-secondary);
  font-size: 11px;
  line-height: 1.6;
}

.atelierRoles,
.atelierFlow {
  padding: 28px 24px;
  border: 1px solid var(--hv-border-subtle);
  border-radius: 20px;
  background: var(--hv-bg-surface);
  color: var(--hv-text-primary);
}

.atelierSectionLabel {
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.6;
  text-transform: none;
}

.atelierRoleTabs {
  display: flex;
  gap: 8px;
  margin-top: 18px;
  padding: 6px;
  border-radius: 14px;
  background: var(--hv-bg-elevated);
}

.atelierRoleTab {
  flex: 1;
  display: flex;
  min-height: 48px;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 10px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--hv-text-secondary);
  font-size: 14.0px;
  text-align: start;
  transition: background 0.18s ease, color 0.18s ease;
  cursor: pointer;
}

.atelierRoleTab[aria-selected="true"] {
  border-color: var(--hv-button-bg);
  background: var(--hv-button-bg);
  color: var(--hv-button-text);
  font-weight: 700;
}

.atelierRoleCopy {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 36px;
  min-height: 170px;
  padding-top: 32px;
}

.atelierRoleCopy h3 {
  color: var(--hv-text-primary);
  font-family: var(--hv-serif);
  font-size: 34.0px;
  font-weight: 400;
  letter-spacing: -0.04em;
  line-height: 1.12;
}

.atelierRoleCopy p {
  color: var(--hv-text-secondary);
  font-size: 14.0px;
  line-height: 1.8;
}

.atelierDelivery {
  margin-top: 4px;
  color: var(--hv-text-secondary);
  font-size: 13.0px;
  line-height: 1.7;
}

.atelierFlowButtons {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
  margin-top: 18px;
}

.atelierFlowButton {
  display: flex;
  min-height: 62px;
  flex-direction: column;
  gap: 8px;
  padding: 15px 8px;
  border: 1px solid transparent;
  border-radius: 11px;
  background: transparent;
  color: var(--hv-text-secondary);
  font-size: 12.0px;
  text-align: start;
  transition: background 0.18s ease, color 0.18s ease;
  cursor: pointer;
}

.atelierFlowButton span {
  font-family: var(--font-mono);
  font-size: 11px;
}

.atelierFlowButton[aria-selected="true"] {
  border-color: var(--hv-button-bg);
  background: var(--hv-button-bg);
  color: var(--hv-button-text);
  font-weight: 700;
}

.atelierFlowDetail {
  display: grid;
  grid-template-columns: 35px 140px 1fr;
  gap: 12px;
  align-items: baseline;
  margin-top: 22px;
  padding: 22px;
  border-radius: 13px;
  background: var(--hv-bg-elevated);
}

.atelierFlowDetail > span {
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
}

.atelierFlowDetail h3 {
  color: var(--hv-text-primary);
  font-family: var(--hv-serif);
  font-size: 29.0px;
  font-weight: 400;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.atelierFlowDetail p {
  color: var(--hv-text-secondary);
  font-size: 14.0px;
  line-height: 1.6;
}

@media (max-width: 650px) {
  .atelierOpening {
    padding: 30px var(--atelier-gutter) 34px;
  }

  .atelierTitle {
    padding-left: 15px;
  }

  .atelierTitle h1 {
    font-size: 35.0px;
  }

  .atelierGallery {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 28px 16px;
  }

  .atelierNote {
    padding-left: 0;
  }

  .atelierNote strong {
    font-size: clamp(19px, 5.8vw, 23px);
    white-space: nowrap;
  }

  .atelierRoles,
  .atelierFlow {
    padding: 26px 14px;
    border-radius: 17px;
  }

  .atelierRoleTabs {
    gap: 3px;
    padding: 4px;
  }

  .atelierRoleTab {
    min-height: 44px;
    padding: 12px 6px;
    font-size: 11px;
  }

  .atelierRoleCopy {
    grid-template-columns: 1fr;
    gap: 18px;
    min-height: 240px;
    padding: 26px 0;
  }

  .atelierRoleCopy h3 {
    font-size: 29.0px;
  }

  .atelierRoleCopy p {
    font-size: 13.0px;
  }

  .atelierFlowButtons {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .atelierFlowButton {
    min-height: 56px;
    padding: 12px 6px;
  }

  .atelierFlowDetail {
    grid-template-columns: 22px minmax(0, 1fr);
    gap: 10px;
    padding: 18px 12px;
  }

  .atelierFlowDetail p {
    grid-column: 2;
    font-size: 13.0px;
  }
}

.primaryButton,
.secondaryButton {
  display: inline-flex;
  min-height: 50px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding-inline: 20px;
  border: 1px solid var(--hv-border-subtle);
  font-size: 12.0px;
  font-weight: 800;
  letter-spacing: 0.01em;
  text-decoration: none;
  transition:
    background 0.2s ease,
    color 0.2s ease,
    border-color 0.2s ease;
}

.primaryButton {
  border-color: var(--home-ink);
  background: var(--home-ink);
  color: var(--home-paper);
}

.primaryButton:hover {
  border-color: var(--home-brass);
  background: var(--home-brass);
  color: var(--home-paper);
}

.secondaryButton {
  border-color: var(--hv-border-subtle);
  background: transparent;
  color: var(--hv-text-primary);
}

.secondaryButton:hover {
  background: var(--hv-bg-elevated);
  color: var(--hv-text-primary);
}

.heroFrame {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: clamp(530px, 57vw, 720px);
  aspect-ratio: auto;
  max-height: none;
  overflow: hidden;
  border: 0;
  background: var(--home-stone);
}

.heroCarousel {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--hv-bg-surface);
}

.heroSlide {
  position: absolute;
  inset: 0;
  overflow: hidden;
  will-change: transform, opacity;
}

.heroSlideImage {
  object-fit: cover;
  filter: none;
}

.heroFrameVeil {
  position: absolute;
  z-index: 1;
  inset: 0;
  pointer-events: none;
  display: none;
}

.heroCaptionStrip {
  position: absolute;
  z-index: 2;
  inset: 0 auto 0 0;
  display: flex;
  width: 33px;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 18px 7px;
  background: var(--home-paper);
  color: var(--home-ink);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1;
  text-transform: none;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.directoryIndex {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--home-stone);
  background: var(--home-paper);
}

.directoryIndex a {
  display: grid;
  min-height: 112px;
  align-content: center;
  gap: 4px;
  padding: 22px clamp(20px, 4vw, 64px);
  color: var(--home-ink);
  text-decoration: none;
  transition: background-color .2s ease, color .2s ease;
}

.directoryIndex a + a {
  border-inline-start: 1px solid var(--home-stone);
}

.directoryIndex a:hover {
  background: var(--home-stone);
}

.directoryIndex span {
  color: var(--home-brass);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .1em;
}

.directoryIndex strong {
  font-family: var(--hv-serif);
  font-size: 24.0px;
  font-weight: 600;
  letter-spacing: -.025em;
}

.directoryIndex small {
  color: var(--home-olive);
  font-size: 13.0px;
  line-height: 1.45;
}

.trailSection,
.areasSection,
.productsSection,
.supplierSection {
  padding: clamp(48px, 5vw, 72px) 20px;
  border-bottom: 1px solid var(--hv-border-subtle);
}

.trailSection {
  background: var(--hv-bg-surface);
}
.areasSection {
  background: var(--hv-bg-canvas);
}
.productsSection {
  background: var(--hv-bg-canvas);
}
.supplierSection {
  background: var(--hv-bg-canvas);
}

.trailLayout {
  display: grid;
  grid-template-columns: minmax(0, 40fr) minmax(0, 60fr);
  gap: 14px;
  align-items: start;
}

.trailSticky {
  position: sticky;
  top: 104px;
}

.trailSticky h2,
.sectionHeading h2 {
  color: var(--hv-text-primary);
  font-family: var(--hv-serif);
  font-size: clamp(30px, 3.4vw, 46px);
  font-weight: 600;
  letter-spacing: -0.05em;
  line-height: 0.98;
  text-wrap: balance;
}

.trailSticky h2 {
  max-width: 11ch;
  margin-block-start: 18px;
}

.stageSelector {
  margin-block-start: 16px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.stageButton {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  min-height: 58px;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 12px 14px;
  border: 0;
  border-bottom: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-align: left;
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease;
}

.stageButtonMarker {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  width: 3px;
  background: var(--hv-accent-focus);
}

.stageButton:last-child {
  border-bottom: 0;
}

.stageButton:hover,
.stageButton:focus-visible,
.stageButtonActive {
  background: var(--hv-bg-surface);
  color: var(--hv-text-primary);
}

.stageButton:focus-visible {
  outline: 2px solid var(--hv-accent-focus);
  outline-offset: -2px;
}

.stageButton svg {
  flex: none;
  transition: transform 0.2s ease;
}

.stageButtonActive svg {
  transform: translateX(4px);
}

.ledgerPanel {
  min-height: 0;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  color: var(--hv-text-primary);
}

.ledgerPanel:focus-visible {
  outline: 2px solid var(--hv-text-primary);
  outline-offset: 4px;
}

.ledgerTopline {
  display: flex;
  min-height: 48px;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding-inline: 20px;
  border-bottom: 1px solid var(--hv-border-subtle);
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  line-height: 1.4;
}

.ledgerTopline strong {
  color: var(--hv-text-primary);
  font-weight: 700;
  text-align: right;
}

.ledgerBody {
  min-width: 0;
  padding: 12px 14px;
}

.ledgerHead {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  min-width: 0;
  gap: 16px;
  align-items: start;
  padding-bottom: 26px;
  border-bottom: 1px solid var(--hv-border-subtle);
}

.ledgerHead > div:first-child > span {
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}

.ledgerHead h3 {
  max-width: 21ch;
  margin-block: 12px 12px;
  color: var(--hv-text-primary);
  font-family: var(--hv-serif);
  font-size: clamp(28px, 3vw, 43px);
  font-weight: 600;
  letter-spacing: -0.045em;
  line-height: 1;
  text-wrap: balance;
}

.ledgerHead p {
  max-width: 52ch;
  color: var(--hv-text-secondary);
  font-size: 12.0px;
  line-height: 1.65;
}

.ledgerStatus {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  gap: 7px;
  padding-inline: 10px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  color: var(--hv-text-primary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.05em;
  line-height: 1.35;
  text-align: left;
}

.trailControls {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-block-start: 22px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.trailControls > div {
  display: grid;
  min-width: 0;
  gap: 4px;
  padding: 12px 14px;
}

.trailControls > div + div {
  border-left: 1px solid var(--hv-border-subtle);
}

.trailControls span {
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.35;
  text-transform: none;
}

.trailControls strong {
  overflow-wrap: anywhere;
  color: var(--hv-text-primary);
  font-size: 11px;
  font-weight: 750;
  line-height: 1.35;
}

.poLines {
  margin-block: 16px 24px;
  border-top: 1px solid var(--hv-border-subtle);
}

.poLinesHead,
.poLine {
  display: grid;
  grid-template-columns: 28px minmax(0, 1.3fr) minmax(150px, 1fr) 18px;
  gap: 12px;
  align-items: center;
}

.poLinesHead {
  min-height: 38px;
  padding-inline: 0;
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}

.poLinesHead span:first-child {
  grid-column: 1 / 3;
}

.poLine {
  min-height: 68px;
  border-top: 1px solid var(--hv-border-subtle);
}

.lineIndex {
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
}

.poLine strong {
  color: var(--hv-text-primary);
  font-size: 12.0px;
  font-weight: 700;
  line-height: 1.45;
}

.poLine > span:nth-child(3) {
  color: var(--hv-text-secondary);
  font-size: 11px;
  line-height: 1.5;
}

.poLine svg {
  color: var(--hv-text-secondary);
}

.ledgerFoot {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 22px;
  padding-block-start: 22px;
  border-top: 1px solid var(--hv-border-subtle);
}

.ledgerFoot p {
  max-width: 42ch;
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.6;
}

.etaBadge {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  gap: 7px;
  padding-inline: 10px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  color: var(--hv-text-primary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1.35;
  text-align: left;
}

.sectionHeading {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(240px, 360px);
  gap: 16px;
  align-items: end;
  margin-bottom: 16px;
}

.sectionHeading h2 {
  max-width: 16ch;
  margin-block-start: 18px;
}

.sectionHeading > p {
  max-width: 42ch;
  color: var(--hv-text-primary);
  font-size: 13.0px;
  line-height: 1.7;
}

.textLink {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 9px;
  justify-self: start;
  border-bottom: 1px solid var(--hv-text-primary);
  color: var(--hv-text-primary);
  font-size: 11px;
  font-weight: 800;
  text-decoration: none;
}

.textLink:hover {
  color: var(--hv-text-secondary);
  border-color: var(--hv-text-secondary);
}

.sectionHeadingLink {
  margin-block-start: 10px;
}

/* Image-led operating-area tiles: one moderate photograph, short label, truthful count. */
.areaList {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.areaItem {
  min-width: 0;
}

.areaRow {
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  color: var(--hv-text-primary);
  text-decoration: none;
  transition: border-color 0.2s ease;
}

.areaRow:hover,
.areaRow:focus-visible {
  border-color: var(--hv-accent-focus);
}

.areaRow:focus-visible {
  outline: 2px solid var(--hv-accent-focus);
  outline-offset: -2px;
}

.areaCode {
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.2;
}

.areaThumb {
  position: relative;
  display: block;
  width: 100%;
  height: 124px;
  flex: none;
  overflow: hidden;
  border-bottom: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-canvas);
}

.areaThumbImage {
  object-fit: cover;
  object-position: center;
  transition: transform 0.2s ease;
}

@media (hover: hover) and (pointer: fine) {
  .areaRow:hover .areaThumbImage {
    transform: scale(1.02);
  }
}

.areaCardContent {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
}

.areaTitle {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.areaTitle strong {
  overflow-wrap: anywhere;
  color: var(--hv-text-primary);
  font-family: var(--hv-serif);
  font-size: 14.0px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.16;
  text-wrap: balance;
}

.areaTitle small {
  color: var(--hv-text-secondary);
  font-size: 11px;
  line-height: 1.35;
  overflow-wrap: anywhere;
  white-space: normal;
}

.areaCount {
  display: grid;
  flex: none;
  justify-items: end;
  gap: 2px;
  text-align: end;
}

.areaCount strong {
  color: var(--hv-text-primary);
  font-family: var(--font-mono);
  font-size: 14.0px;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1;
}

.areaCount small {
  color: var(--hv-text-secondary);
  font-size: 11px;
  line-height: 1.25;
}

.categorySupplierBar {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 16px;
  padding: 14px 20px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.categorySupplierBar p {
  min-width: 0;
  color: var(--hv-text-secondary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.5;
  text-transform: none;
}

.categorySupplierBar strong {
  color: var(--hv-text-primary);
  font-variant-numeric: tabular-nums;
  font-weight: 800;
}

.categorySupplierAction {
  display: inline-flex;
  min-height: 44px;
  flex: none;
  align-items: center;
  gap: 8px;
  padding-inline: 12px;
  border: 1px solid var(--hv-border-subtle);
  color: var(--hv-text-primary);
  font-size: 11px;
  font-weight: 750;
  text-decoration: none;
  white-space: nowrap;
}

.categorySupplierAction:hover {
  border-color: var(--hv-accent-focus);
  background: var(--hv-button-bg);
  color: var(--hv-button-text);
}

.catalogueTotals {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px 26px;
  margin-block: 18px 14px;
  padding: 12px 16px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.catalogueTotal {
  display: grid;
  min-width: 0;
  justify-items: start;
  gap: 3px;
}

.catalogueTotal strong {
  color: var(--hv-text-primary);
  font-family: var(--font-mono);
  font-size: 20.0px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  line-height: 1;
}

.catalogueTotal span {
  color: var(--hv-text-primary);
  font-size: 11px;
  font-weight: 650;
  line-height: 1.35;
}

.catalogueTotalsBasis {
  flex-basis: 100%;
  color: var(--hv-text-secondary);
  font-size: 11px;
  line-height: 1.5;
}

.productGrid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  align-items: stretch;
}

.productCard {
  padding: 0;
  color: var(--hv-text-primary);
  display: flex;
  height: 100%;
  min-width: 0;
  flex-direction: column;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  transition: border-color 0.16s ease;
}

.productCard:focus-within {
  border-color: var(--hv-accent-focus);
}

@media (hover: hover) and (pointer: fine) {
  .productCard:hover {
    border-color: var(--hv-accent-focus);
  }
}

.productFrame {
  position: relative;
  display: block;
  width: 100%;
  height: 136px;
  flex: none;
  place-items: center;
  overflow: hidden;
  border-block-end: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  padding: 10px;
}

.productFrame img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  padding: 10px;
  object-fit: contain;
  object-position: center;
  transform-origin: center;
  transition: transform 0.2s ease;
}

.productCard:focus-within .productFrame img {
  transform: scale(1.015);
}

@media (hover: hover) and (pointer: fine) {
  .productCard:hover .productFrame img {
    transform: scale(1.015);
  }
}

@media (prefers-reduced-motion: reduce) {
  .productCard {
    transition: none;
  }

  .productFrame img {
    transition: none;
    transform: none !important;
  }
}

.productCaption {
  display: flex;
  flex: 1 0 auto;
  min-width: 0;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  padding: 10px 12px;
}

.productCaption > strong {
  display: block;
  color: var(--hv-text-primary);
  font-size: 13.0px;
  font-weight: 750;
  line-height: 1.32;
  overflow-wrap: anywhere;
}

.productCaption > span {
  overflow: visible;
  color: var(--hv-text-secondary);
  font-size: 11px;
  line-height: 1.45;
  overflow-wrap: anywhere;
  white-space: normal;
}

.productCaption > .productUnit {
  overflow: visible;
  color: var(--hv-text-primary);
  font-size: 11px;
  line-height: 1.45;
  white-space: normal;
}

.productUnit b {
  margin-inline-end: 4px;
  color: var(--hv-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}

.productActions {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  margin-block-start: auto;
  padding-block-start: 10px;
}

.productPrimaryAction,
.productSecondaryAction {
  display: inline-flex;
  min-width: 0;
  width: 100%;
  white-space: nowrap;
  min-height: 38px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding-inline: 9px;
  border: 1px solid var(--hv-border-subtle);
  color: var(--hv-text-primary);
  font-size: 11px;
  font-weight: 750;
  line-height: 1.25;
  text-align: center;
  text-decoration: none;
  transition:
    background 0.18s ease,
    color 0.18s ease,
    border-color 0.18s ease;
}

.productPrimaryAction {
  background: var(--hv-button-bg);
  color: var(--hv-button-text);
}

.productPrimaryAction:hover,
.productPrimaryAction:focus-visible {
  background: var(--hv-button-bg);
  color: var(--hv-button-text);
  opacity: 0.9;
}

.productSecondaryAction {
  background: var(--hv-bg-surface);
}

.productSecondaryAction:hover,
.productSecondaryAction:focus-visible {
  background: var(--hv-bg-elevated);
  color: var(--hv-text-primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.productPrimaryAction:focus-visible,
.productSecondaryAction:focus-visible,
.categorySupplierAction:focus-visible {
  outline: 2px solid var(--hv-accent-focus);
  outline-offset: 2px;
}

.supplierSection .sectionHeading {
  grid-template-columns: minmax(0, 1fr) auto;
}

.supplierSection .sectionHeading h2 {
  margin-block-end: 14px;
}

.marqueeViewport {
  position: relative;
  overflow: hidden;
  border-block: 1px solid var(--hv-border-subtle);
  background: var(--pal-ivory);
}

.marqueeTrack {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  width: 100%;
}

.marqueeMark {
  display: grid;
  width: 100%;
  height: 82px;
  min-width: 0;
  place-items: center;
  padding: 12px 18px;
  border-right: 1px solid var(--hv-border-subtle);
  border-bottom: 1px solid var(--hv-border-subtle);
  background: var(--pal-ivory);
}

.marqueeMark:focus-visible {
  outline: 2px solid var(--hv-accent-focus);
  outline-offset: -2px;
}

.marqueeLogo {
  display: block;
  width: auto;
  height: auto;
  max-width: min(132px, 100%);
  max-height: 44px;
  object-fit: contain;
  object-position: center;
  filter: none;
  mix-blend-mode: normal;
  opacity: 1;
}












@media (max-width: 1024px) {
  .heroTopInner,
  .heroShowcaseInner {
    width: min(100% - 48px, 1320px);
    grid-template-columns: minmax(0, 1fr);
  }

  .heroMetricsShell .heroKpis {
    width: min(100% - 48px, 1320px);
  }

  .hero h1 {
    max-width: 18ch;
    font-size: clamp(38px, 6vw, 60px);
  }

  .heroActionRow {
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: 20px;
  }

  .heroSubhead {
    white-space: normal;
  }

  .heroFrame {
    aspect-ratio: 16 / 10;
    max-height: none;
    min-height: 0;
  }


  .trailLayout {
    grid-template-columns: minmax(0, 1fr);
  }

  .trailSticky {
    position: static;
  }

  .trailSticky h2,
  .sectionHeading h2 {
    max-width: 18ch;
  }

  .ledgerPanel {
    min-height: 0;
  }

  .sectionHeading {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  .heroKpis {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .areaList {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .marqueeTrack {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .productGrid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }


}

@media (max-width: 720px) {
  .sectionShell {
    width: 100%;
  }

  .heroTopInner,
  .heroShowcaseInner {
    width: 100%;
    grid-template-columns: minmax(0, 1fr);
  }

  .heroMetricsShell .heroKpis {
    width: calc(100% - 32px);
  }

  .heroKicker {
    max-width: 100%;
    font-size: 11px;
    white-space: normal;
  }

  .hero h1 {
    max-width: 16ch;
    font-size: clamp(38px, 10.5vw, 56px);
  }

  .heroActionRow {
    gap: 16px;
    margin-block-start: 0;
    padding-block-start: 0;
  }

  .heroSubhead {
    font-size: 14.0px;
  }

  .heroActions {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .heroActionShelf {
    min-height: 0;
    padding: 14px 16px;
  }

  .primaryButton,
  .secondaryButton {
    width: 100%;
  }

  .heroFrame {
    aspect-ratio: auto;
    min-height: 570px;
  }

  .heroCopy {
    inset: auto 16px 22px;
    width: calc(100% - 32px);
    gap: 14px;
    padding: 26px 24px;
  }

  .hero h1 {
    max-width: 12ch;
    font-size: clamp(33px, 10vw, 45px);
  }

  .heroSubhead {
    font-size: 13.0px;
  }

  .heroCaptionStrip {
    inset: 0 0 auto;
    width: auto;
    height: 28px;
    padding: 8px 14px;
    font-size: 11px;
    writing-mode: horizontal-tb;
    transform: none;
  }

  .heroSignature {
    width: 60px;
    transform: translate(22%, 72%) rotate(-42deg);
  }

  .directoryIndex {
    grid-template-columns: minmax(0, 1fr);
  }

  .directoryIndex a {
    min-height: 0;
    padding: 18px 20px;
  }

  .directoryIndex a + a {
    border-top: 1px solid var(--home-stone);
    border-inline-start: 0;
  }

  .trailSection,
  .areasSection,
  .productsSection,
  .supplierSection {
    padding: 40px 16px;
  }

  .trailSticky h2,
  .sectionHeading h2 {
    font-size: clamp(28px, 7vw, 38px);
  }

  .stageSelector {
    margin-block-start: 28px;
  }

  .ledgerTopline {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
    padding-block: 13px;
  }

  .ledgerTopline strong {
    text-align: left;
  }

  .ledgerHead {
    grid-template-columns: minmax(0, 1fr);
  }

  .ledgerStatus,
  .etaBadge {
    justify-self: start;
  }

  .poLinesHead {
    display: none;
  }

  .poLine {
    grid-template-columns: 24px minmax(0, 1fr) 18px;
    gap: 9px;
    padding-block: 14px;
  }

  .poLine strong {
    grid-column: 2;
  }

  .poLine > span:nth-child(3) {
    grid-column: 2;
  }

  .poLine svg {
    grid-column: 3;
    grid-row: 1 / 3;
  }

  .ledgerFoot {
    align-items: flex-start;
    flex-direction: column;
  }

  .areaList {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .areaThumb {
    height: 104px;
  }

  .areaTitle strong {
    font-size: 13.0px;
  }

  .areaTitle small {
    font-size: 11px;
  }

  .areaCount {
    gap: 1px;
  }

  .areaCount strong {
    font-size: 12.0px;
  }

  .trailControls {
    grid-template-columns: minmax(0, 1fr);
  }

  .trailControls > div + div {
    border-top: 1px solid var(--hv-border-subtle);
    border-left: 0;
  }

  .categorySupplierBar {
    align-items: flex-start;
    flex-direction: column;
  }

  .categorySupplierAction {
    white-space: normal;
  }

  .catalogueTotals {
    gap: 8px 18px;
    margin-block: 14px 12px;
    padding: 10px 12px;
  }

  .catalogueTotal strong {
    font-size: 16.0px;
  }

  .productGrid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .productFrame { height: 104px; }

  .productPrimaryAction,
  .productSecondaryAction {
    min-height: 44px;
  }

  .productCaption {
    min-height: 0;
  }

  .marqueeTrack {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .marqueeMark {
    height: 76px;
    padding: 10px 12px;
  }


}

@media (prefers-reduced-motion: reduce) {
  .page *,
  .page *::before,
  .page *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
  }
}

@media (max-width: 360px) {
  .areaThumb { height: 88px; }
  .areaCardContent { gap: 5px; padding: 8px 10px; }
  .areaTitle strong { font-size: 13.0px; }
  .areaTitle small { font-size: 11px; }
  .productFrame { height: 96px; }
  .productCaption { padding: 10px; }
  .productPrimaryAction,
  .productSecondaryAction { font-size: 11px; padding-inline: 5px; }
  .marqueeTrack { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .marqueeMark { height: 72px; padding: 8px 10px; }
}

.heroTopInner, .heroCopy { gap: 16px; }
.ledgerPanel, .stageSelector, .areaRow, .heroKpis { --hv-text-secondary: var(--hv-surface-secondary); --hv-text-muted: var(--hv-surface-muted); }
.productCaption > strong { font-size: 13.0px; line-height: 1.35; }
@media (max-width: 720px) {
  .heroTop { padding: 0; }
}

/* Purchase planning and fee sections: mauve premium ground (approved preview). */
.planningSection {
  padding: clamp(48px, 5vw, 72px) 20px;
  border-bottom: 1px solid var(--pal-gray);
  background: var(--pal-taupe);
}

.planningList {
  display: grid;
  gap: 0;
  margin: 28px 0 0;
  padding: 0;
  border-top: 1px solid var(--pal-gray);
  list-style: none;
}

.planningList li {
  padding: 16px 0;
  border-bottom: 1px solid var(--pal-gray);
  color: var(--pal-black);
  font-size: 15.0px;
  line-height: 1.55;
}

.planningNote {
  max-width: 62ch;
  margin: 30px 0 0;
  color: var(--pal-black);
  font-size: 12.0px;
  line-height: 1.6;
}

.supplierBasis {
  margin: 10px 0 0;
  max-width: 62ch;
  color: var(--hv-text-secondary);
  font-size: 0.8125rem;
  line-height: 1.5;
}

.trailEtaSeal { margin: 14px 0 0; display: inline-flex; align-items: center; }
.trailEtaSeal img { width: 44px; height: 44px; display: block; }

/* Supplier network: dark heading band on the warm ground. */
.supplierSection { padding: 0; background: var(--pal-ivory); }
.headBand { background: var(--pal-black); padding: clamp(36px, 4vw, 56px) 20px; }
.headBand .sectionHeading h2 { color: var(--pal-ivory); }
.headBand .kicker { color: var(--pal-taupe); border-color: var(--pal-charcoal); background: transparent; }
.headBand .supplierBasis { color: var(--pal-taupe); }
.headBand .textLink { color: var(--pal-ivory); text-decoration-color: var(--pal-taupe); }
.supplierBody { padding: clamp(28px, 3.5vw, 44px) 20px clamp(40px, 5vw, 64px); }

/* Owner design application, 2026-12-08. */

.page { overflow:visible; }
.page :is(h1,h2,h3) { text-wrap:balance; font-synthesis:none; }
.page p { font-size:15px; }
.page section { scroll-margin-top:88px; }


.whyUsTitle { margin: 0; padding: clamp(48px, 6vw, 80px) clamp(20px, 4vw, 64px) 0; background: var(--pal-ivory); color: var(--pal-black); font-size: clamp(28px, 3.4vw, 44px); line-height: 1.08; font-weight: 500; letter-spacing: -0.01em; }
.evidenceTitle { margin: 0; padding: clamp(48px, 6vw, 80px) clamp(20px, 4vw, 64px) 0; color: var(--pal-ivory); font-size: clamp(28px, 3.4vw, 44px); line-height: 1.08; font-weight: 500; letter-spacing: -0.01em; }

/* Palette allocation restoration (owner instruction, 2026-12-10): the
   trust band returns to its original ivory ground between the dark hero
   and the dark leakage band. Tokens unchanged; allocation restored. */
:global([data-section="evidence"]) { background: var(--pal-ivory); }
:global([data-section="evidence"]) .evidenceTitle { color: var(--pal-black); }
````

### `components/marketing/hovin-hero-phones.module.css`

````css
.stage {
  position: relative;
  display: flex;
  min-height: 430px;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid var(--hv-border-subtle);
  background: color-mix(in srgb, var(--hv-bg-elevated) 48%, var(--hv-bg-surface));
  isolation: isolate;
}

.phoneBack,
.phoneMain,
.phoneFront {
  position: absolute;
  top: 50%;
  width: 196px;
  transform: translateY(-50%);
}

.phoneBack {
  inset-inline-start: 3%;
  z-index: 0;
  transform: translateY(-50%) rotate(-4deg);
}

.phoneMain {
  z-index: 1;
}

.phoneFront {
  inset-inline-end: 3%;
  z-index: 2;
  transform: translateY(-50%) rotate(4deg);
}

.phone {
  position: relative;
  width: 196px;
  height: 402px;
  padding: 5px;
  border: 2px solid var(--pal-gray);
  border-radius: 39px;
  background: var(--pal-taupe);
  box-shadow: none;
}

.screen {
  position: relative;
  display: flex;
  height: 100%;
  flex-direction: column;
  overflow: hidden;
  border: 2px solid var(--pal-black);
  border-radius: 32px;
  background: var(--hv-bg-canvas);
  color: var(--hv-text-primary);
}

.dynamicIsland {
  position: absolute;
  z-index: 3;
  inset-block-start: 7px;
  inset-inline-start: 50%;
  width: 64px;
  height: 18px;
  border-radius: 999px;
  background: var(--pal-black);
  transform: translateX(-50%);
}

.statusBar {
  display: flex;
  min-height: 29px;
  align-items: center;
  justify-content: space-between;
  padding: 7px 13px 0;
  background: var(--hv-bg-surface);
  color: var(--hv-text-primary);
  font: 700 11px var(--font-mono);
}

.appHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 7px 7px 8px;
  border-block: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.wordmark {
  display: grid;
  width: 62px;
  height: 25px;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--hv-border-subtle);
  background: var(--pal-ivory);
}

.wordmark img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.verified {
  padding: 3px 4px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-elevated);
  color: var(--hv-text-primary);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.06em;
}

.body {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 8px 7px 5px;
  overflow: hidden;
}

.kicker {
  margin: 0;
  color: var(--hv-text-primary);
  font: 700 11px var(--font-mono);
  letter-spacing: 0.08em;
}

.body h3 {
  margin: 0;
  color: var(--hv-text-primary);
  font-family: var(--font-heading);
  font-size: 14.0px;
  letter-spacing: -0.04em;
  line-height: 1.05;
}

.statRow {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.phoneBack .statRow {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.statRow div {
  display: grid;
  gap: 1px;
  padding: 5px;
  border-inline-end: 1px solid var(--hv-border-subtle);
}

.statRow div:last-child {
  border-inline-end: 0;
}

.statRow strong {
  color: var(--hv-text-primary);
  font-size: 15px;
}

.statRow span {
  color: var(--hv-text-secondary);
  font-size: 15px;
  font-weight: 700;
  text-transform: uppercase;
}

.handoffCard,
.requestCard {
  display: grid;
  gap: 4px;
  padding: 6px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.handoffCard > span,
.requestCard > span {
  color: var(--hv-text-secondary);
  font: 700 11px var(--font-mono);
  letter-spacing: 0.08em;
}

.handoffCard > strong,
.requestCard > strong {
  color: var(--hv-text-primary);
  font-size: 15px;
}

.handoffCard > small,
.requestCard > small {
  color: var(--hv-text-secondary);
  font-size: 15px;
}

.handoffCard button,
.catalogueAction {
  min-height: 24px;
  border: 1px solid var(--hovin-logo-blue);
  background: var(--hovin-logo-blue);
  color: var(--pal-black);
  font: 750 11px var(--font-body);
}

.checkRow {
  display: flex;
  align-items: center;
  gap: 5px;
  padding-block: 4px;
  border-block-start: 1px solid var(--hv-border-subtle);
  color: var(--hv-text-primary);
  font-size: 15px;
}

.checkRow svg {
  width: 10px;
  height: 10px;
  flex: none;
}

.search {
  padding: 5px 6px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  color: var(--hv-text-secondary);
  font-size: 15px;
}

.productGrid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}

.productTile {
  min-width: 0;
  padding-block-end: 4px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.productTile > span {
  display: block;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-block-end: 1px solid var(--hv-border-subtle);
}

.productTile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.productTile strong {
  display: block;
  padding: 4px 4px 0;
  overflow: hidden;
  color: var(--hv-text-primary);
  font-size: 15px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.catalogueAction {
  margin-top: auto;
}

.nav {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-block-start: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.nav span {
  padding: 6px 2px;
  color: var(--hv-text-secondary);
  font-size: 15px;
  font-weight: 700;
  text-align: center;
}

.nav span:first-child {
  border-block-start: 1px solid var(--hv-text-primary);
  color: var(--hv-text-primary);
}

.homeIndicator {
  width: 58px;
  height: 3px;
  margin: 4px auto 5px;
  border-radius: 999px;
  background: var(--hv-text-primary);
}

.volumeButtons,
.powerButton {
  position: absolute;
  z-index: 5;
  display: block;
  width: 3px;
  border-radius: 999px;
  background: var(--pal-charcoal);
}

.cameraBody {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-rows: auto minmax(0, 1fr) auto auto;
  gap: 7px;
  padding: 8px 7px 6px;
  background: var(--pal-black);
  color: var(--pal-ivory);
}

.cameraTopline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--pal-ivory);
  font: 700 11px var(--font-mono);
  letter-spacing: 0.08em;
}

.cameraTopline strong {
  color: var(--hovin-logo-blue);
  font-size: 15px;
}

.cameraView {
  position: relative;
  min-height: 190px;
  overflow: hidden;
  border: 1px solid var(--pal-ivory);
  background: var(--pal-black);
}

.liveCameraScene {
  position: absolute;
  inset: 0;
  background:
    var(--pal-charcoal),
    var(--pal-charcoal);
}

.loadingBay {
  position: absolute;
  inset: 16% 8% 12%;
  border: 1px solid var(--pal-ivory);
  background: var(--pal-charcoal);
  transform: perspective(180px) rotateX(5deg);
}

.receivingCarton {
  position: absolute;
  left: 29%;
  top: 41%;
  width: 44%;
  height: 26%;
  border: 1px solid var(--pal-ivory);
  background: var(--pal-charcoal);
  box-shadow: none;
  transform: rotate(-1deg);
}

.receivingCarton::before,
.receivingCarton::after {
  content: "";
  position: absolute;
  background: var(--pal-taupe);
}

.receivingCarton::before { inset: 0 auto 0 48%; width: 12%; }
.receivingCarton::after { inset: 22% 7% auto; height: 1px; }

.receivingCarton i {
  position: absolute;
  right: 8%;
  bottom: 12%;
  width: 32%;
  height: 24%;
  border: 1px solid var(--pal-ivory);
  background: var(--pal-ivory);
}

.barcode {
  position: absolute;
  z-index: 2;
  left: 52%;
  top: 58%;
  width: 18%;
  height: 9%;
  background: repeating-var(--pal-black);
  transform: rotate(-3deg);
}

.itemBottle,
.itemBox {
  position: absolute;
  z-index: 1;
  bottom: 20%;
  background: var(--pal-ivory);
}

.itemBottle { left: 12%; width: 12%; height: 25%; border-radius: 4px 4px 2px 2px; }
.itemBottle::before { content: ""; position: absolute; inset: -12% 25% auto; height: 14%; background: inherit; }
.itemBox { right: 9%; width: 17%; height: 20%; border: 1px solid var(--pal-ivory); }

.scanShade {
  position: absolute;
  inset: 0;
  background: var(--pal-charcoal);
}

.scanFrame {
  position: absolute;
  inset: 26% 14% 28%;
}

.scanFrame i {
  position: absolute;
  width: 23px;
  height: 23px;
  border-color: var(--hovin-logo-blue);
  border-style: solid;
}

.scanFrame i:nth-child(1) { inset: 0 auto auto 0; border-width: 2px 0 0 2px; }
.scanFrame i:nth-child(2) { inset: 0 0 auto auto; border-width: 2px 2px 0 0; }
.scanFrame i:nth-child(3) { inset: auto auto 0 0; border-width: 0 0 2px 2px; }
.scanFrame i:nth-child(4) { inset: auto 0 0 auto; border-width: 0 2px 2px 0; }

.scanLine {
  position: absolute;
  inset: 50% 18% auto;
  height: 1px;
  background: var(--hovin-logo-blue);
  box-shadow: none;
}

.cameraView p {
  position: absolute;
  inset: auto 0 9px;
  margin: 0;
  color: var(--pal-ivory);
  font-size: 15px;
  font-weight: 700;
  text-align: center;
}

.scanResult {
  display: grid;
  gap: 2px;
  padding: 6px;
  border: 1px solid var(--pal-ivory);
  background: var(--pal-black);
}

.scanResult span { color: var(--hovin-logo-blue); font: 700 11px var(--font-mono); letter-spacing: 0.08em; }
.scanResult strong { color: var(--pal-ivory); font-size: 15px; }
.scanResult small { color: var(--pal-ivory); font-size: 15px; }

.shutter {
  display: grid;
  width: 28px;
  height: 28px;
  margin-inline: auto;
  place-items: center;
  border: 1px solid var(--pal-ivory);
  border-radius: 50%;
  background: transparent;
}

.shutter span {
  width: 21px;
  height: 21px;
  border-radius: 50%;
  background: var(--pal-ivory);
}

.phoneBack .nav span:first-child {
  border-block-start-color: transparent;
  color: var(--hv-text-secondary);
}

.phoneBack .nav span:nth-child(2) {
  border-block-start: 1px solid var(--hovin-logo-blue);
  color: var(--hv-text-primary);
}

.volumeButtons {
  inset-block-start: 84px;
  inset-inline-start: -5px;
  height: 50px;
  box-shadow: none;
}

.powerButton {
  inset-block-start: 104px;
  inset-inline-end: -5px;
  height: 45px;
}

@media (max-width: 1180px) {
  .phoneBack {
    inset-inline-start: -4%;
  }

  .phoneFront {
    inset-inline-end: -4%;
  }
}

@media (max-width: 960px) {
  .stage {
    min-height: 410px;
  }

  .phoneBack {
    inset-inline-start: 2%;
  }

  .phoneFront {
    inset-inline-end: 2%;
  }
}

@media (max-width: 620px) {
  .stage {
    min-height: 390px;
  }

  .phoneBack,
  .phoneFront {
    display: none;
  }

  .phoneMain {
    width: 220px;
    transform: translateY(-50%) scale(1.08);
  }

  .phone {
    width: 220px;
    height: 440px;
  }
}

.productPlaceholder {
  background: var(--hv-bg-elevated);
background: var(--pal-charcoal);
}
.productTile small {
  display: block;
  padding: 1px 4px 0;
  color: var(--hv-text-secondary);
  font-size: 15px;
}

/* iPhone-shaped frame: rounded titanium body, thin even bezel, Dynamic Island, home indicator, side buttons */
.phone { width: 200px; height: 432px; padding: 6px; border: 0; border-radius: 46px !important; background: var(--pal-charcoal); box-shadow: none; }
.screen { border: 0; border-radius: 40px !important; }
.dynamicIsland { inset-block-start: 11px; width: 58px; height: 17px; }
.statusBar { min-height: 36px; padding: 12px 20px 0; }
.volumeButtons { position: absolute; left: -3px; right: auto; top: 112px; width: 3px; height: 30px; border-radius: 2px 0 0 2px !important; background: var(--pal-charcoal); box-shadow: none; }
.volumeButtons::before { content: ""; position: absolute; left: 0; top: -38px; width: 3px; height: 16px; border-radius: 2px 0 0 2px !important; background: var(--pal-charcoal); }
.powerButton { position: absolute; right: -3px; left: auto; top: 140px; width: 3px; height: 52px; border-radius: 0 2px 2px 0 !important; background: var(--pal-charcoal); }
.homeIndicator { width: 66px; height: 4px; margin: 6px auto 8px; border-radius: 3px !important; background: var(--pal-black); flex: none; }
.wordmark { width: auto; height: auto; border: 0; background: transparent; display: flex; align-items: center; }
.wordmark img { width: 22px; height: auto; }
.dynamicIsland { border-radius: 999px !important; }

/* HOVIN app dark theme: same tokens, dark mauve / OLED ground. */
.screen[data-hovin-theme="dark"] { --hv-bg-canvas: var(--pal-black); --hv-bg-surface: var(--pal-black); --hv-bg-elevated: var(--pal-black); --hv-text-primary: var(--pal-ivory); --hv-text-secondary: var(--pal-taupe); --hv-border-subtle: var(--pal-black); background: var(--pal-black); color: var(--pal-ivory); }
.screen[data-hovin-theme="dark"] .homeIndicator { background: var(--pal-ivory); }

/* Mozi's final HOVIN sets (phonemsg-01M8H5GRWVF43RTENMEFRDEP1W). Opt-in via data-hovin-set="final"; other phones are untouched. */
.screen[data-hovin-set="final"][data-hovin-theme="dark"] { --f-screen: var(--pal-black); --f-chrome: var(--pal-black); --f-card: var(--pal-black); --f-border: var(--pal-black); --f-frame: var(--pal-charcoal); --f-text: var(--pal-ivory); --f-muted: var(--pal-gray); --f-chip: var(--pal-taupe); --f-cta: var(--pal-sage); --f-cta-text: var(--pal-ivory); --f-ok: var(--pal-sage); --f-bad: var(--pal-charcoal); --f-notice: var(--pal-taupe); }
.screen[data-hovin-set="final"][data-hovin-theme="light"] { --f-screen: var(--pal-taupe); --f-chrome: var(--pal-ivory); --f-card: var(--pal-ivory); --f-border: var(--pal-gray); --f-frame: var(--pal-taupe); --f-text: var(--pal-black); --f-muted: var(--pal-charcoal); --f-chip: var(--pal-black); --f-cta: var(--pal-black); --f-cta-text: var(--pal-taupe); --f-ok: var(--pal-sage); --f-bad: var(--pal-charcoal); --f-notice: var(--pal-black); }
.screen[data-hovin-set="final"] { --hv-bg-canvas: var(--f-screen); --hv-bg-surface: var(--f-chrome); --hv-bg-elevated: var(--f-card); --hv-text-primary: var(--f-text); --hv-text-secondary: var(--f-muted); --hv-border-subtle: var(--f-border); background: var(--f-screen); color: var(--f-text); }
.screen[data-hovin-set="final"] .homeIndicator { background: var(--f-text); }
.screen[data-hovin-set="final"] .verified { color: var(--f-chip); border-color: var(--f-chip); background: transparent; }
.screen[data-hovin-set="final"] .appHeader svg, .screen[data-hovin-set="final"] .statusBar { color: var(--f-ok); }
.screen[data-hovin-set="final"] .statusBar { color: var(--f-chip); }

/* Owner design application, 2026-12-08. */

/* Mobile frame containment: phone fills the well (never wider than it) and the
   screen clips its content, so no camera frame / card edge escapes the bezel. */
/* Thin, even bezel: 3px body + 1px hairline, no double border at the screen. */
.phone { width:100%; max-width:264px; min-height:0; height:auto; aspect-ratio:264 / 560; box-sizing:border-box; padding:3px; background:var(--pal-charcoal); border:1px solid var(--pal-gray); border-radius:26px !important; overflow:hidden; }
.screen { min-height:0; height:100%; overflow:hidden; border:0; border-radius:23px !important; }
.statusBar { font-size:15px; padding-top:26px; }
.screen :is(p,li) { font-size:15px; }
````

### `components/marketing/public-nav.module.css`

````css
:global(html):has(.nav) {
  background: var(--pal-ivory) !important;
  color-scheme: light !important;
}

:global(html[data-theme="dark"]):has(.nav) {
  background: var(--pal-charcoal) !important;
  color-scheme: dark !important;
}

:global(body):has(.nav) {
  --hv-header: var(--pal-ivory);
  --hv-canvas: var(--pal-ivory);
  --hv-surface: var(--pal-ivory);
  --hv-border: var(--pal-gray);
  --hv-text-primary: var(--pal-black);
  --hv-text-secondary: var(--pal-gray);
  --hv-text-muted: var(--pal-gray);
  --hv-button-bg: var(--pal-black);
  --hv-button-text: var(--pal-ivory);
  --hv-action-blue: var(--pal-black);
  --hv-action-blue-text: var(--pal-ivory);
  --hv-footer-bg: var(--pal-black);
  --hv-footer-text: var(--pal-ivory);
  --hv-footer-muted: var(--pal-taupe);
  --hv-bg-canvas: var(--pal-ivory);
  --hv-bg-surface: var(--pal-ivory);
  --hv-bg-elevated: var(--pal-ivory);
  --hv-border-subtle: var(--pal-gray);
  --hv-logo-plate: var(--pal-ivory);
  --hv-surface-secondary: var(--pal-gray);
  --hv-surface-muted: var(--pal-gray);
  --hv-accent-focus: var(--pal-black);
  --bg: var(--hv-canvas);
  --paper-0: var(--hv-canvas);
  --paper-50: var(--hv-surface);
  --paper-100: var(--hv-surface);
  --paper-200: var(--hv-surface);
  --ink: var(--hv-text-primary);
  --muted: var(--hv-text-secondary);
  --line: var(--hv-border);
  --accent: var(--hv-button-bg);
  --accent-ink: var(--hv-button-text);
  --bg-canvas: var(--hv-canvas);
  --bg-surface: var(--hv-surface);
  --bg-elevated: var(--hv-surface);
  --text-primary: var(--hv-text-primary);
  --text-secondary: var(--hv-text-secondary);
  --border-hairline: var(--hv-border);
  --border-line: var(--hv-border);
  --accent-primary: var(--hv-button-bg);
  --accent-text: var(--hv-button-text);
  --color-canvas: var(--hv-canvas);
  --color-surface: var(--hv-surface);
  --color-foreground: var(--hv-text-primary);
  --color-foreground-secondary: var(--hv-text-secondary);
  --color-border-subtle: var(--hv-border);
  --color-accent-base: var(--hv-button-bg);
  background: var(--pal-ivory);
  color: var(--pal-black);
}

:global(html[data-theme="dark"] body):has(.nav) {
  --hv-header: var(--pal-charcoal);
  --hv-canvas: var(--pal-charcoal);
  --hv-surface: var(--pal-black);
  --hv-border: var(--pal-taupe);
  --hv-text-primary: var(--pal-charcoal);
  --hv-text-secondary: var(--pal-taupe);
  --hv-text-muted: var(--pal-taupe);
  --hv-button-bg: var(--pal-taupe);
  --hv-button-text: var(--pal-black);
  --hv-action-blue: var(--pal-taupe);
  --hv-action-blue-text: var(--pal-black);
  --hv-footer-bg: var(--pal-taupe);
  --hv-footer-text: var(--pal-black);
  --hv-footer-muted: var(--pal-black);
  --hv-bg-canvas: var(--pal-charcoal);
  --hv-bg-surface: var(--pal-black);
  --hv-bg-elevated: var(--pal-black);
  --hv-border-subtle: color-mix(in srgb, var(--pal-taupe) 42%, transparent);
  --hv-logo-plate: var(--pal-black);
  --hv-surface-secondary: var(--pal-black);
  --hv-surface-muted: var(--pal-black);
  --hv-accent-focus: var(--pal-taupe);
  --success: var(--pal-taupe);
  --bg: var(--hv-canvas);
  --paper-0: var(--hv-canvas);
  --paper-50: var(--hv-surface);
  --paper-100: var(--hv-surface);
  --paper-200: var(--hv-surface);
  --ink: var(--hv-text-primary);
  --muted: var(--hv-text-secondary);
  --line: var(--hv-border);
  --accent: var(--hv-button-bg);
  --accent-ink: var(--hv-button-text);
  --bg-canvas: var(--hv-canvas);
  --bg-surface: var(--hv-surface);
  --bg-elevated: var(--hv-surface);
  --text-primary: var(--hv-text-primary);
  --text-secondary: var(--hv-text-secondary);
  --border-hairline: var(--hv-border);
  --border-line: var(--hv-border);
  --accent-primary: var(--hv-button-bg);
  --accent-text: var(--hv-button-text);
  --color-canvas: var(--hv-canvas);
  --color-surface: var(--hv-surface);
  --color-foreground: var(--hv-text-primary);
  --color-foreground-secondary: var(--hv-text-secondary);
  --color-border-subtle: var(--hv-border);
  --color-accent-base: var(--hv-button-bg);
  background: var(--pal-charcoal);
  color: var(--pal-charcoal);
}

/* HOVIN keeps its approved light identity and phone previews in both themes. */
:global(html[data-theme="dark"] body):has(.nav) :global(.mobile-release-page) {
  --hv-header: var(--pal-ivory);
  --hv-canvas: var(--pal-ivory);
  --hv-surface: var(--pal-ivory);
  --hv-border: var(--pal-gray);
  --hv-text-primary: var(--pal-black);
  --hv-text-secondary: var(--pal-gray);
  --hv-text-muted: var(--pal-gray);
  --hv-button-bg: var(--pal-black);
  --hv-button-text: var(--pal-ivory);
  --hv-action-blue: var(--pal-black);
  --hv-action-blue-text: var(--pal-ivory);
  --hv-bg-canvas: var(--pal-ivory);
  --hv-bg-surface: var(--pal-ivory);
  --hv-bg-elevated: var(--pal-ivory);
  --hv-border-subtle: var(--pal-gray);
  --hv-logo-plate: var(--pal-ivory);
  --hv-surface-secondary: var(--pal-gray);
  --hv-surface-muted: var(--pal-gray);
  --hv-accent-focus: var(--pal-black);
  --success: var(--pal-black);
  --bg: var(--hv-canvas);
  --paper-0: var(--hv-canvas);
  --paper-50: var(--hv-surface);
  --paper-100: var(--hv-surface);
  --paper-200: var(--hv-surface);
  --ink: var(--hv-text-primary);
  --muted: var(--hv-text-secondary);
  --line: var(--hv-border);
  --accent: var(--hv-button-bg);
  --accent-ink: var(--hv-button-text);
  --bg-canvas: var(--hv-canvas);
  --bg-surface: var(--hv-surface);
  --bg-elevated: var(--hv-surface);
  --text-primary: var(--hv-text-primary);
  --text-secondary: var(--hv-text-secondary);
  --border-hairline: var(--hv-border);
  --border-line: var(--hv-border);
  --accent-primary: var(--hv-button-bg);
  --accent-text: var(--hv-button-text);
  --color-canvas: var(--hv-canvas);
  --color-surface: var(--hv-surface);
  --color-foreground: var(--hv-text-primary);
  --color-foreground-secondary: var(--hv-text-secondary);
  --color-border-subtle: var(--hv-border);
  --color-accent-base: var(--hv-button-bg);
  background: var(--pal-ivory);
  color: var(--pal-black);
}

:global(html):has(.nav) :global(.hv-public-chat) {
  --hv-surface: var(--pal-charcoal);
  --hv-canvas: var(--pal-black);
  --hv-text-primary: var(--pal-charcoal);
  --hv-text-secondary: var(--pal-taupe);
  --hv-text-muted: var(--pal-taupe);
  --hv-border: var(--pal-taupe);
  --hv-border-subtle: var(--pal-taupe);
  --hv-button-bg: var(--pal-taupe);
  --hv-button-text: var(--pal-black);
  --hv-bg-elevated: var(--pal-black);
  --hv-accent-focus: var(--pal-taupe);
  --status-verified: var(--pal-taupe);
  --success: var(--pal-taupe);
  --bg: var(--hv-canvas);
  --paper-0: var(--hv-canvas);
  --paper-50: var(--hv-surface);
  --paper-100: var(--hv-surface);
  --paper-200: var(--hv-surface);
  --ink: var(--hv-text-primary);
  --muted: var(--hv-text-secondary);
  --line: var(--hv-border);
  --accent: var(--hv-button-bg);
  --accent-ink: var(--hv-button-text);
  --bg-canvas: var(--hv-canvas);
  --bg-surface: var(--hv-surface);
  --bg-elevated: var(--hv-surface);
  --text-primary: var(--hv-text-primary);
  --text-secondary: var(--hv-text-secondary);
  --border-hairline: var(--hv-border);
  --border-line: var(--hv-border);
  --accent-primary: var(--hv-button-bg);
  --accent-text: var(--hv-button-text);
  --color-canvas: var(--hv-canvas);
  --color-surface: var(--hv-surface);
  --color-foreground: var(--hv-text-primary);
  --color-foreground-secondary: var(--hv-text-secondary);
  --color-border-subtle: var(--hv-border);
  --color-accent-base: var(--hv-button-bg);
}

:global(html[data-theme="dark"]):has(.nav) :global(.hv-public-chat) {
  --hv-surface: var(--pal-ivory);
  --hv-canvas: var(--pal-ivory);
  --hv-text-primary: var(--pal-black);
  --hv-text-secondary: var(--pal-gray);
  --hv-text-muted: var(--pal-gray);
  --hv-border: var(--pal-gray);
  --hv-border-subtle: var(--pal-gray);
  --hv-button-bg: var(--pal-black);
  --hv-button-text: var(--pal-ivory);
  --hv-bg-elevated: var(--pal-ivory);
  --hv-accent-focus: var(--pal-black);
  --status-verified: var(--pal-black);
  --success: var(--pal-black);
  --bg: var(--hv-canvas);
  --paper-0: var(--hv-canvas);
  --paper-50: var(--hv-surface);
  --paper-100: var(--hv-surface);
  --paper-200: var(--hv-surface);
  --ink: var(--hv-text-primary);
  --muted: var(--hv-text-secondary);
  --line: var(--hv-border);
  --accent: var(--hv-button-bg);
  --accent-ink: var(--hv-button-text);
  --bg-canvas: var(--hv-canvas);
  --bg-surface: var(--hv-surface);
  --bg-elevated: var(--hv-surface);
  --text-primary: var(--hv-text-primary);
  --text-secondary: var(--hv-text-secondary);
  --border-hairline: var(--hv-border);
  --border-line: var(--hv-border);
  --accent-primary: var(--hv-button-bg);
  --accent-text: var(--hv-button-text);
  --color-canvas: var(--hv-canvas);
  --color-surface: var(--hv-surface);
  --color-foreground: var(--hv-text-primary);
  --color-foreground-secondary: var(--hv-text-secondary);
  --color-border-subtle: var(--hv-border);
  --color-accent-base: var(--hv-button-bg);
}

/* HOVIN's page stays light, so its chat stays dark even under a dark preference. */
:global(html[data-theme="dark"] body):has(.nav) :global(.mobile-release-page) :global(.hv-public-chat) {
  --hv-surface: var(--pal-charcoal);
  --hv-canvas: var(--pal-black);
  --hv-text-primary: var(--pal-charcoal);
  --hv-text-secondary: var(--pal-taupe);
  --hv-text-muted: var(--pal-taupe);
  --hv-border: var(--pal-taupe);
  --hv-border-subtle: var(--pal-taupe);
  --hv-button-bg: var(--pal-taupe);
  --hv-button-text: var(--pal-black);
  --hv-bg-elevated: var(--pal-black);
  --hv-accent-focus: var(--pal-taupe);
  --status-verified: var(--pal-taupe);
  --success: var(--pal-taupe);
  --bg: var(--hv-canvas);
  --paper-0: var(--hv-canvas);
  --paper-50: var(--hv-surface);
  --paper-100: var(--hv-surface);
  --paper-200: var(--hv-surface);
  --ink: var(--hv-text-primary);
  --muted: var(--hv-text-secondary);
  --line: var(--hv-border);
  --accent: var(--hv-button-bg);
  --accent-ink: var(--hv-button-text);
  --bg-canvas: var(--hv-canvas);
  --bg-surface: var(--hv-surface);
  --bg-elevated: var(--hv-surface);
  --text-primary: var(--hv-text-primary);
  --text-secondary: var(--hv-text-secondary);
  --border-hairline: var(--hv-border);
  --border-line: var(--hv-border);
  --accent-primary: var(--hv-button-bg);
  --accent-text: var(--hv-button-text);
  --color-canvas: var(--hv-canvas);
  --color-surface: var(--hv-surface);
  --color-foreground: var(--hv-text-primary);
  --color-foreground-secondary: var(--hv-text-secondary);
  --color-border-subtle: var(--hv-border);
  --color-accent-base: var(--hv-button-bg);
}

:global(html):has(.nav) :global(.hv-public-chat :is(button, a, input):focus-visible) {
  outline: 2px solid var(--hv-accent-focus);
  outline-offset: 2px;
}

.nav {
  height: 64px;
  box-sizing: border-box;
  position: sticky;
  top: 0;
  z-index: 50;
  border-bottom: 1px solid var(--hv-border-subtle);
  background: var(--hv-header);
  color: var(--hv-text-primary);
  font-family: var(--font-display), sans-serif;
}

:global(body:has([data-homepage])) .nav {
  border-bottom-color: var(--hv-border-subtle);
  background: var(--hv-header);
}

.inner {
  display: flex;
  width: min(1320px, calc(100% - 64px));
  max-width: none;
  height: 100%;
  min-height: 0;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-inline: auto;
  padding-block: 0;
  padding-inline: 0;
}

.brand {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  color: var(--hv-text-primary);
  font-size: 16.0px;
  font-weight: 750;
  text-decoration: none;
  white-space: nowrap;
}

.brand :global(.hv-brand-lockup) {
  color: var(--hv-text-primary);
  font-size: 18.0px;
  letter-spacing: 0;
  text-transform: none;
}

.brand :global(.hv-brand-lockup small) {
  font-size: 11px;
  letter-spacing: .16em;
}

.wordmark {
  width: 165px;
  height: auto;
}

.desktop,
.actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.desktop {
  flex: 1;
  justify-content: center;
}

.actions {
  flex: none;
  gap: 8px;
}

.desktop a {
  display: flex;
  min-height: 40px;
  align-items: center;
  color: var(--hv-text-primary);
  font-size: 13.0px;
  font-weight: 700;
  letter-spacing: 0;
  text-decoration: none;
  transition: color .16s;
}

.desktop a:hover {
  color: var(--hv-text-primary);
}

.searchForm {
  display: flex;
  flex: none;
  width: clamp(190px, 18vw, 300px);
  min-height: 40px;
  align-items: center;
  gap: 8px;
  padding: 4px 4px 4px 12px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
  color: var(--hv-text-primary);
}

.searchForm:focus-within {
  outline: 2px solid var(--hv-accent-focus);
  outline-offset: 2px;
}

.searchIcon {
  flex: none;
  color: var(--hv-text-secondary);
}

.searchForm input {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: 12.0px;
  font-weight: 600;
}

.searchForm input::placeholder {
  color: var(--hv-text-secondary);
  opacity: 1;
}

.searchForm button {
  min-height: 32px;
  flex: none;
  padding: 0 12px;
  border: 1px solid var(--hv-button-bg);
  background: var(--hv-button-bg);
  color: var(--hv-button-text);
  font-family: inherit;
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
}

.searchTrigger {
  display: none;
  min-width: auto;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  padding-block: 0;
  padding-inline: 12px;
  border: 1px solid var(--hv-border-subtle);
  background-color: transparent;
  color: var(--hv-text-primary);
  cursor: pointer;
}

.utilityButton,
.toggle {
  display: inline-flex;
  min-width: auto;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding-block: 0;
  padding-inline: 12px;
  border: 1px solid var(--hv-border-subtle);
  background-color: transparent;
  color: var(--hv-text-primary);
  font-size: 12.0px;
  font-weight: 700;
  cursor: pointer;
}

.language {
  white-space: nowrap;
}


.utilityIcon {
  display: block;
}

.unavailableMoreItem {
  display: flex;
  min-height: 40px;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px;
  color: var(--hv-text-secondary);
  font-size: 13.0px;
  font-weight: 700;
  cursor: default;
}

.unavailableMoreItem small {
  color: var(--hv-text-secondary);
  font-family: var(--font-mono), monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}

.utilityButton:hover,
.toggle:hover,
.searchTrigger:hover {
  background-color: var(--hv-bg-elevated);
  border-color: var(--hv-border-subtle);
  color: var(--hv-text-primary);
}

.signIn {
  display: flex;
  min-height: 40px;
  align-items: center;
  padding-block: 8px;
  padding-inline: 13px;
  border: 1px solid var(--hv-border-subtle);
  background-color: transparent;
  color: var(--hv-text-primary);
  font-size: 13.0px;
  font-weight: 700;
  text-decoration: none;
  transition: border-color .16s, color .16s;
}

.signIn:hover {
  background-color: var(--hv-bg-elevated);
  border-color: var(--hv-border-subtle);
  color: var(--hv-text-primary);
}

.join {
  display: flex;
  min-height: 40px;
  align-items: center;
  padding-block: 8px;
  padding-inline: 15px;
  border: 1px solid var(--hv-button-bg);
  background: var(--hv-button-bg);
  color: var(--hv-button-text);
  font-size: 13.0px;
  font-weight: 750;
  text-decoration: none;
  white-space: nowrap;
  transition: opacity .16s;
}

.join:hover {
  border-color: var(--hv-button-bg);
  background: var(--hv-button-bg);
  color: var(--hv-button-text);
  opacity: .92;
}

.dropdown {
  position: relative;
}

.dropdown summary {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-size: 14.0px;
  list-style: none;
}

.dropdown summary::-webkit-details-marker {
  display: none;
}

.dropdownPanel {
  position: absolute;
  inset-block-start: 100%;
  inset-inline-start: 0;
  min-width: 240px;
  padding: 8px;
  border: 1px solid var(--hv-border-subtle);
  background: var(--hv-bg-surface);
}

.dropdownPanel a {
  padding: 12px;
}

.dropdownPanel a:hover,
.mobile a:hover {
  background: var(--hv-bg-elevated);
  color: var(--hv-text-primary);
}

.nav a:focus-visible,
.nav button:focus-visible,
.nav summary:focus-visible,
.nav input:focus-visible {
  outline: 2px solid var(--hv-accent-focus);
  outline-offset: 3px;
}

.toggle {
  display: none;
}

.mobile {
  display: none;
}

.drawerLayer {
  display: none;
}

@media (max-width: 1180px) {
  .desktop {
    display: none;
  }

  .searchForm {
    display: none;
  }

  .searchTrigger,
  .toggle {
    display: inline-flex;
  }

  .signIn,
  .actions .join {
    display: none;
  }

  .utilityButton span {
    display: none;
  }

  .utilityIcon {
    display: block;
  }

  .inner {
    width: calc(100% - 36px);
    gap: 10px;
  }

  .actions {
    gap: 8px;
  }

  .drawerLayer {
    position: fixed;
    z-index: 60;
    inset-block: 64px 0;
    inset-inline: 0;
    display: block;
  }

  .drawerBackdrop {
    position: absolute;
    inset: 0;
    padding: 0;
    border: 0;
    background: color-mix(in srgb, var(--hv-text-primary) 34%, transparent);
    cursor: default;
  }

  .mobile {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    display: flex;
    width: min(440px, calc(100% - 20px));
    flex-direction: column;
    overflow: hidden;
    border-inline-start: 1px solid var(--hv-border-subtle);
    background: var(--hv-bg-surface);
    color: var(--hv-text-primary);
    animation: drawer-in 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .drawerHeader {
    display: flex;
    min-height: 78px;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    padding: 16px 18px;
    border-bottom: 1px solid var(--hv-border-subtle);
    background: var(--hv-header);
  }

  .drawerHeader > div {
    display: grid;
    min-width: 0;
    gap: 4px;
  }

  .drawerHeader span,
  .drawerSection h2,
  .drawerSearchLabel {
    margin: 0;
    color: var(--hv-text-secondary);
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0;
    line-height: 1.4;
    text-transform: none;
  }

  .drawerHeader strong {
    color: var(--hv-text-primary);
    font-size: 16.0px;
    line-height: 1.35;
  }

  .drawerHeader button:hover {
    background-color: var(--hv-bg-elevated);
  }

  .drawerHeader button {
    display: grid;
    width: 44px;
    height: 44px;
    flex: none;
    place-items: center;
    border: 1px solid var(--hv-border-subtle);
    background-color: transparent;
    color: var(--hv-text-primary);
    cursor: pointer;
  }

  .drawerSearch {
    padding: 14px 18px;
    border-bottom: 1px solid var(--hv-border-subtle);
    background: var(--hv-header);
  }

  .drawerSearchLabel {
    margin-bottom: 8px;
  }

  .searchFormCompact {
    display: flex;
    width: 100%;
    min-height: 46px;
  }

  .searchFormCompact button {
    min-height: 38px;
  }

  .drawerBody {
    min-height: 0;
    flex: 1;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .drawerSection {
    padding: 18px;
    border-bottom: 1px solid var(--hv-border-subtle);
  }

  .drawerSection h2 {
    margin-block-end: 10px;
  }

  .drawerLinks {
    display: grid;
    border: 1px solid var(--hv-border-subtle);
  }

  .drawerLinks a {
    display: flex;
    min-height: 48px;
    align-items: center;
    padding: 12px 14px;
    background: var(--hv-bg-surface);
    color: var(--hv-text-primary);
    font-size: 14.0px;
    font-weight: 650;
    text-decoration: none;
  }

  .drawerLinks a + a {
    border-top: 1px solid var(--hv-border-subtle);
  }

  .drawerLinks .unavailableMoreItem {
    min-height: 48px;
    padding: 12px 14px;
    background: var(--hv-bg-surface);
    font-size: 14.0px;
  }

  .drawerLinks .unavailableMoreItem + a {
    border-top: 1px solid var(--hv-border-subtle);
  }

  .drawerActions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    padding: 14px 18px max(14px, env(safe-area-inset-bottom));
    border-top: 1px solid var(--hv-border-subtle);
    background: var(--hv-header);
  }

  .drawerActions .utilityButton {
    grid-column: 1 / -1;
  }

  .drawerActions .utilityButton span {
    display: inline;
  }

  .drawerActions .utilityIcon {
    display: block;
  }

  .drawerActions .signIn,
  .drawerActions .join,
  .drawerActions .utilityButton {
    display: inline-flex;
    width: 100%;
    min-height: 48px;
    justify-content: center;
  }

  .drawerActionsSignedIn .join {
    grid-column: 1 / -1;
  }

  @keyframes drawer-in {
    from {
      transform: translateX(100%);
    }
    to {
      transform: translateX(0);
    }
  }

  :global(html[dir="rtl"]) .mobile {
    animation-name: drawer-in-rtl;
  }

  @keyframes drawer-in-rtl {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(0);
    }
  }
}

@media (max-width: 480px) {
  .brand {
    gap: 6px;
    font-size: 13.0px;
  }

  .inner {
    width: calc(100% - 32px);
    min-height: 0;
    gap: 8px;
  }

  .actions {
    gap: 8px;
  }

  .actions > .language {
    display: none;
  }

  .utilityButton {
    padding-inline: 10px;
  }

  .wordmark {
    width: 125px;
  }

  .mobile {
    width: calc(100% - 16px);
  }

  .drawerLayer {
    inset-block-start: 64px;
  }

  .drawerActions {
    padding-inline: 12px;
  }
}

@media (max-width: 360px) {
  .brand {
    min-width: 0;
  }

  .brand :global(.hv-brand-lockup) img {
    width: 100px !important;
    height: auto !important;
  }

  .wordmark {
    width: 105px;
  }

  .actions {
    gap: 6px;
  }

  .utilityButton {
    padding-inline: 6px;
  }

  .drawerActions .join {
    font-size: 11px;
    padding-inline: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mobile {
    animation: none;
  }
}

.utilityButton svg,
.toggle svg,
.searchTrigger svg,
.searchForm svg,
.drawerHeader button svg {
  width: 16px;
  height: 16px;
  flex: none;
}

.hovinJoin,
.hovinJoin:hover {
  border-color: var(--hv-button-bg);
  background: var(--hv-button-bg);
  color: var(--hv-button-text);
}

/* Dark header, ivory ink. The header sits on the dark ground: no solid ivory block,
   no black-on-black label, and one hairline rule under the whole header. Gold stays
   in its two places only. */
/* The header reads brighter than the hero beneath it, with a gold hairline along
   its lower edge as the luxury detail. */
.nav { background:var(--pal-charcoal) !important; color:var(--pal-ivory) !important; border-bottom:1px solid var(--pal-taupe) !important; }
.nav .brand, .brand { color:var(--pal-ivory) !important; }
.desktop a { color:var(--pal-ivory) !important; } .desktop a:hover { color:var(--pal-ivory) !important; text-decoration:underline; }
.desktop summary { color:var(--pal-ivory) !important; }
.signIn { background:transparent !important; color:var(--pal-ivory) !important; border:1px solid var(--pal-taupe); }
.signIn:hover { background:var(--pal-black) !important; border-color:var(--pal-ivory) !important; }
.dropdownPanel { background:var(--pal-charcoal) !important; border-color:var(--pal-taupe) !important; box-shadow: none; }
.dropdownPanel a:hover,.mobile a:hover { background:var(--pal-black) !important; }
.toggle { border-color:var(--pal-taupe) !important; color:var(--pal-ivory) !important; background:transparent !important; }
.mobile { border-top-color:var(--pal-taupe) !important; background:var(--pal-charcoal) !important; }
.mobile a { color:var(--pal-ivory) !important; }
/* one wordmark, one variant: the paper mark on the dark header, the ink mark hidden */
.nav :global(.hv-brand-logo-ink), .brand :global(.hv-brand-logo-ink) { display:none !important; }
.nav :global(.hv-brand-logo-paper), .brand :global(.hv-brand-logo-paper) { display:block !important; }
/* search: hairline border, ivory text, no fill */
.searchForm { background:transparent !important; border:1px solid var(--pal-taupe) !important; color:var(--pal-ivory) !important; }
.searchForm input { color:var(--pal-ivory) !important; }
.searchForm input::placeholder { color:var(--pal-gray) !important; opacity:1; }
.searchForm .searchIcon { color:var(--pal-gray) !important; }
.searchForm button { background:transparent !important; border:1px solid var(--pal-taupe) !important; color:var(--pal-ivory) !important; }
.searchForm button:hover { border-color:var(--pal-ivory) !important; }
.searchTrigger { color:var(--pal-ivory) !important; border-color:var(--pal-taupe) !important; }

/* The 8x8 square before the wordmark is stone taupe, not gold: the owner moved
   gold off the wordmark on 2026-12-08 23:04. */
.brand::before { content: ""; flex: none; display: block; width: 8px; height: 8px; background: var(--pal-taupe); }
.desktop details[data-active="1"] > summary { position: relative; }
.desktop details[data-active="1"] > summary::after,
.desktop a[data-active="1"]::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 2px;
  height: 2px;
  background: var(--pal-gold);
}
.desktop a[data-active="1"] { position: relative; }

/* The menu toggle and any icon button in the dark header read in ivory. */
.nav :global(.nav-menu-toggle) { color:var(--pal-ivory) !important; border-color:var(--pal-taupe) !important; background:transparent !important; }
.nav button svg, .nav a svg { color:var(--pal-ivory) !important; stroke:var(--pal-ivory) !important; }



/* Gold is the nav accent and nothing else: the selected item and the hover.
   The brand anchor carries aria-current on "/", so it is excluded by name; it
   used to paint a permanent gold rule under the wordmark. */
.nav :is(a, summary):not(.brand) { position: relative; }
.nav :is(a, summary)[aria-current="page"]:not(.brand)::after,
.nav :is(a, summary):not(.brand):hover::after,
.nav :is(a, summary)[data-active="1"]:not(.brand)::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: 2px; height: 2px;
  background: var(--pal-gold);
}

/* Homepage audit item 13: drawer links and search ink override the dark-header
   ivory rules; the drawer ground is ivory, so drawer text is Rich Black. */
@media (max-width: 899px) {
  .drawerLinks a { color: var(--pal-black) !important; }
  .drawerHeader strong { color: var(--pal-black) !important; }
  .drawerSearch .searchForm { color: var(--pal-black) !important; border-color: var(--pal-taupe) !important; background: var(--pal-ivory) !important; }
  .drawerSearch .searchForm input { color: var(--pal-black) !important; }
  .drawerSearch .searchForm button { color: var(--pal-black) !important; border-color: var(--pal-charcoal) !important; }
  .searchFormCompact input { flex: 1; min-width: 0; }
  .searchFormCompact button { flex: none; }
}

@media (max-width: 899px) {
  .drawerHeader button svg { color: var(--pal-black) !important; stroke: var(--pal-black) !important; }
}

/* Contrast fix (2026-12-10): the header actions sit on the charcoal bar,
   so their text is ivory like every other header control. The drawer
   actions keep their own ground and colours. */
.actions .utilityButton { color: var(--pal-ivory) !important; border-color: var(--pal-taupe) !important; background: transparent !important; }
.actions .utilityButton:hover { color: var(--pal-ivory) !important; background: var(--pal-black) !important; border-color: var(--pal-ivory) !important; }
````

## UNRESOLVED

- UNRESOLVED: `--hovin-brand` has a literal value in `app/palette.css` but no consuming selector was found while searching `app/` and `components/`.
- UNRESOLVED: `--status-ready` has a literal value in `app/palette.css` but no consuming selector was found while searching `app/` and `components/`.
- UNRESOLVED: `components/marketing/seo/seo-landing-page.module.css` is added by PR #130 and has no file at revision `446b16a7`; searched `components/marketing/seo/` and `git ls-tree 446b16a7 -- components/marketing/seo`.

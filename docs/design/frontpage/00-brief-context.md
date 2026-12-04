# Front-page redesign — shared context (orchestrator-owned)

Worktree: `/home/ocagent/work/hv-fp2`, branch `hv-fp2-20261202`.
LOCAL RENDER ONLY. No deploy, merge, push, or commit. Only front-page files may change.

## Files in play (front page only)
- `app/(marketing)/page.tsx`
- `components/marketing/homepage-editorial.tsx` + `.module.css`
- `components/marketing/home-hero-portfolio.tsx` + `.module.css`
- `components/marketing/home-slide-carousel.tsx` + `.module.css`
- `components/marketing/home-hovin.tsx` + `.module.css` (HOVIN section)
- `components/marketing/home-hovin-screens.tsx`, `home-hovin-camera.tsx` only if a front-page defect requires it
- `components/marketing/home-product-tour.tsx` + `.module.css`
- `components/marketing/home-scroll-story.tsx` + `.module.css` (category strip export only)
- `app/globals.css` only for front-page-scoped selectors
Do NOT touch unrelated routes, dashboard app, data, lib, or tests unless a front-page import requires it.

## Mozi brief (verbatim summary of binding requirements)
1. Preserve the existing hero image and opening hero composition at rest. Start vertical scroll-flip motion as the user scrolls down from the hero. Use vertical scroll flips (rotateX / vertical slide flips) with `useReducedMotion` support and non-clipping outer containers, not a horizontal slide carousel. Flips must settle cleanly into readable states (never stuck at 90° tilt, no clipping on laptop/mobile/narrow).
2. First scroll-flip below the hero = distinct, high-contrast executive CFO/GM decision & approval view. It must show concrete telemetry:
   - Solver turns demand, stock, calendars, budgets, credit limits, supplier offers into the cheapest valid purchase plan; explains why it won; hands off for approval. Decides and explains; agents execute only after approval; primary/deputy approver readiness.
   - (Ruling a) REMOVE the "Explicit fee placement" bullet. Show/mention NO fee, commission or charge anywhere.
   - Variance & VAT protection: held amounts for short/damaged dock lines (GRN vs PO vs INV), net + proportional 14% Egyptian VAT, ETA e-invoice / Tax UUID reconciliation before settlement.
   - Interactive inspection: clicking a property, line item, or exception cleanly updates decision rationale, variance breakdown, or approval status.
3. Cut repetitive disclaimers and generic card prose:
   - Remove repeated "Sample data · not a live screen" banners and scattered PARTIAL / PLANNED / Scope review tags inside individual widgets.
   - Consolidate readiness/demo context into ONE clean scope toggle or footer note. Keep not-yet-integrated modules (SAP, Odoo, Accounting, API, unintegrated Solver engine scope) clearly separated, not presented as live built-in features.
   - Replace dense prose with tight structured numbers, status badges ("Ready for approval", "Short 2 · Held for review", "Matched · ETA"), concise one-line explanations.
4. Keep the front page high-signal: clear vertical flow Request -> Approve -> Order -> Receive -> Reconcile, HOVIN mobile dock evidence (Barcode / Camera / Exception / Ready), executive approval controls. Secondary directory/connector/detail views stay clean without crowding. Top nav clear with direct paths for Hotels and Suppliers.

## Binding rulings (Mozi)
- (a) No fee/commission/charge anywhere. Remove the explicit fee placement bullet.
- (b) Remove the title "A plan the CFO can sign".
- (c) Slide cards must be consistent in size and layout.
- (d) The dashboard's main first card must change.
- (e) Palette from HOVIN section tokens in this code (never memory): dark mauve `#262027`, `#4C404E`, `#202027`; gold `#A67C1E`; text `#EFEAE1` / `#C9C0B2`. No green/blue/indigo. Not the shiny repeated pattern.
- (f) Savings numbers only from real Solver output or marked illustrative; never promise results.
- (g) Keep existing sample-data disclosure but consolidate it once.

## Current implementation facts
- `HomepageEditorial` renders: `HomeHeroPortfolio` (hero + scroll-reveal exec view), `HomeAudience`, `HomeSlideCarousel` (currently 2 horizontal-ish vertical slide cards), `HomeProductTour` (5-step card deck), `HomeCategoryStrip`, `SupplierNetwork`, `HomeHovinSection`, `HomeScopeNote`.
- `HomeHeroPortfolio` already has a sticky cover that rises to reveal an exec panel. It currently uses the banned title "A plan the CFO can sign.", a repeated sample note inside the plan panel, and mixed green (`#166534`) / red (`#b0432f`) status colours.
- `HomeSlideCarousel` is a 2-slide dark band with phone/invoice panels. Cards are not consistent in size.
- `HomeProductTour` is a 5-card deck with small inline mock notes.
- `HomeHovinSection` already uses palette tokens (`#262027`, `#4C404E`, `#EFEAE1`, `#C9C0B2`, gold `#A67C1E` in the carousel). The HOVIN band is the source of truth for palette.
- `HomeScopeNote` is the single consolidated sample-data disclosure at the bottom.
- Locale is stored in `localStorage` key `hv_locale` (`en`/`ar`). The app hardcodes `lang="en"` initially; RTL must be verified by pixels, not by DOM lang.
- Framer Motion 12, Next 16, React 18 are installed.

## Agent output contract
Every agent writes its deliverable to the file named in its task. Do not edit another agent's file. Brand Guardian must review each deliverable before Frontend Developer implements.

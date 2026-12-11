# Harness scan — HotelsVendors marketing surface

**Date:** 2026-12-11
**Repo:** `hotels-vendors-platform` @ `f936a4d8` + P1 working tree (solver presets)
**Method:** `code-auditor` (architecture, routes, copy, imagery) →
`find-state-machines` (lifecycle tables) → `market-researcher` (funder / ETA /
supplier boundaries). Every number below was measured, not estimated.

---

## 1. Routes

30 marketing routes were requested on the local production build.

| Result | Count | Detail |
|---|---|---|
| `200` | 30 | none missing, none 500 |
| Intentional redirects | 5 | `/carriers`→`/carriers/portal`, `/funders`→`/funders/portal`, `/hotels`→`/solutions/hotels`, `/rfq`→`/platform`, `/suppliers/join`→`/suppliers/signup` |
| Dead nav links | 0 | `tests/p0/primary-nav-routes.spec.ts` green |

No blocker. The five redirects are aliases of shipped surfaces, not dead ends.

## 2. Imagery (non-repeating requirement)

Measured on 16 pages with scrolling, counting `<img>` and CSS
`background-image` above 80×80, normalising `/_next/image?url=…` to its inner
path.

| Page | Distinct assets | Repeats inside the page |
|---|---|---|
| `/` | 45 | 0 |
| `/hovin` | 6 | 0 |
| `/catalog` | 55 | 0 |
| `/solutions/*`, `/platform`, `/hotels/join`, `/suppliers/join`, `/suppliers/registry` | 2 each | 0 |
| `/about`, `/eta-connect`, `/investors`, `/marketplace`, `/walkthrough`, `/sandbox` | 1 each | 0 |

**No page repeats an asset inside itself.** Six assets are shared between
pages:

| Asset | Pages | Verdict |
|---|---|---|
| `/catalog/bed-linen.jpg` | `/`, `/hovin` | **major** — same photograph on adjacent marketing pages |
| `/catalog/tea.jpg` | `/`, `/hovin` | **major** |
| `/catalog/guest-amenities.jpg` | `/`, `/hovin` | **major** |
| `/buffet-line.jpg` | `/`, `/solutions/suppliers` | **minor** |
| `/category-guest-supplies.webp` | `/`, `/hotels/join` | **minor** |
| `/brand/hovin/wordmark-purple.png` | `/`, `/hovin` | accepted — brand mark, not editorial imagery |
| `/logo-nav-paper.svg` | all | accepted — header and footer logo |

## 3. Copy claims

No unverifiable claim is rendered on any of the 30 routes (rendered-text sweep
for `integrated`, `certified`, `guaranteed settlement`, `Suez Canal Bank`,
`e-Waybill`, `we lend`, `we fund` → 0 hits).

Four **unmounted** components still carry claim risk. They are dead code today;
the risk is a future remount, not the current site.

| File | Hazard | Severity |
|---|---|---|
| `components/marketing/trust-security-grid.tsx` | "under strategic facilities such as the Suez Canal Bank line" (unverified), "ETA … e-Waybill **integration**", "real certifications" | **major if mounted** |
| `components/marketing/legal-disclaimer.tsx` | same Suez Canal Bank facility claim | **major if mounted** |
| `components/marketing/interactive-sandbox.tsx` | "Trigger 48h Cash-Out via Licensed Funder", "48h target liquidity fixing" | **minor** — reads as a product promise |
| `components/marketing/audience-router.tsx` | "48h via licensed funder" | **minor** |

None of them is imported by any `app/**` file (verified by grep).

## 4. State machines (`find-state-machines`)

### 4.1 Plan simulator (`home-solver-motion.tsx`) — healthy

| State | Events | Exits |
|---|---|---|
| stage 0–4 | stage chips | every stage reachable in both directions |
| quantity per line | stepper ±, direct input, presets | clamped; below-minimum state has a visible exit (raise the quantity or pick a preset) |
| budget field / floor field | typing, blur | empty or non-numeric input falls back to the last valid number; the refusal is visible in the status line |
| preset | chip press | chip is `aria-pressed`; any manual quantity edit un-presses it |

No dead end. The one gap found — no way to see the over-budget check fire — is
closed by the `Banquet surge` preset.

### 4.2 Controls 03 and 04 (`home-advantage-panels.tsx`) — **blocker (product)**

Both panels present a *conclusion* and no way to see the other side of it:

| Panel | State today | Missing | Why it matters |
|---|---|---|---|
| 03 matching | held forever (tuna 14/12/12, EGP 370.00 held) | no "resolved" state | the panel's promise is that a short line is held *until it is resolved*; the resolution is never shown |
| 04 ETA match | matched, cleared | no mismatch state | the panel's promise is that a mismatch is caught *before settlement*; the mismatch is never shown |

A reader cannot tell a working control from a static picture. This is the
defect the owner named, and it is the only state-machine blocker on the
surface.

## 5. Market alignment (`market-researcher`)

| Boundary | Current copy | Verdict |
|---|---|---|
| Credit decision | "the funder decides on the documents", "Decision with the funder" | aligned |
| Disbursement | "A funder pays against that record" | aligned |
| Factoring risk | non-recourse is stated on `/solutions/funders` | aligned |
| ETA | compliance framing; bridge invisible; no ETA route in the UI | aligned |
| Supplier privacy | commercial fields not exposed in panels | aligned |
| Registry metrics | 2,939 products / 326 suppliers / 70 with catalogue / 11 areas unchanged in copy | aligned |

No copy change is required for alignment. The two panels above are the only
slices where the *demonstration* is weaker than the claim.

## 6. Layout defect carried in from before this round

Between ~720 px and ~1150 px the six-column plan table is wider than its
column, so the simulator keeps a nested horizontal scroller (measured on
production at 1024: 670 px of table in 537 px). Pre-existing, unrelated to
copy, belongs to a tablet pass. **Minor**, documented, not fixed here.

---

## Ranked findings

| # | Severity | Finding | Slice |
|---|---|---|---|
| 1 | blocker | Control 03 has no resolved state | S2 |
| 2 | blocker | Control 04 has no mismatch state | S3 |
| 3 | major | four unmounted components carry unverifiable claims | S4 (guard) |
| 4 | major | three catalog photographs shared `/` ↔ `/hovin` | deferred (needs new licensed assets) |
| 5 | minor | thin imagery on `/about`, `/eta-connect`, `/investors`, `/solutions/*` | deferred (needs new licensed assets) |
| 6 | minor | tablet-band nested scroller in the simulator | deferred (tablet pass) |
| 7 | minor | two shared decorative photos (`/`, `/solutions/suppliers`, `/hotels/join`) | deferred |

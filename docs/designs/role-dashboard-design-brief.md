# Per-role dashboard design brief — Version C "Network Workbench"

**Status:** Direction selected by the owner; implementation is authorized for this repository. This design decision is not a release approval.

## 1. Why this document exists

A previous request for Dribbble-style inspiration was not executed. This brief records an actual
reference set, pulled from Dribbble on 2026-11-20 via Jina Reader, and translates it into testable
rules for each role. It exists so the next design attempt can be judged against something concrete
in a browser instead of argued about in chat.

## 2. Reference set actually retrieved

Dribbble search results fetched: `procurement-dashboard`, `hotel-dashboard`, `logistics-dashboard`,
`fintech-dashboard`. The most relevant shots and what each contributes:

| Shot | Designer | Contribution for HotelsVendors |
|---|---|---|
| Vendora — Hotel Vendor Procurement Dashboard | (Dribbble) | Direct precedent: hotel + vendor procurement in one workbench |
| F&B Procurement Platform — Multi-location Spending | (Dribbble) | Multi-property spending, perishables, category rollups |
| Spend Analytics Agent — AI Procurement Dashboard | Wavespace | Agentic spend analysis; how solver output is presented as evidence, not prose |
| Plenum — AI Procurement Dashboard Animation | Ilias Miah | Motion language for a planning agent; restrained, not decorative |
| Product Design for an AI Procurement Dashboard | Glow | B2B enterprise density with an AI layer |
| Procurement Dashboard \| Dark Mode | Studio Termini | Dark workbench precedent (368k views) |
| Procurement Dashboard \| Supplier Profile | Studio Termini | Supplier record pattern for verified storefronts |
| SupplyLink — SRM SaaS Dashboard | (Dribbble) | Supplier relationship management pattern |
| TrustVest — Modern Fintech Finance Dashboard UI | (Dribbble) | Trust, ledger and approval presentation for Finance role |
| Nexus / AtlanticX — Logistics Dashboard | (Dribbble) | Shipment state, route and delivery inspection patterns |

A recurring pattern across the strongest references: **a quiet neutral shell, one dense primary data
surface, a narrow accent used only for state and signal, and no decorative empty cards.** That is the
bar.

## 3. Design bar — two rule sets, correctly separated

### Marketing site (`app/(marketing)/`) — `design-taste-frontend` house rules

- One section per screen at 1440×900; hero alone on the first screen.
- Equal left and right content edges.
- Every visual renders at 1440, 1024, 768 and 390.
- Hover micro-animations: cards lift 2px, images zoom 1.02–1.03, buttons step and press.
- No captions under images; licence credits in one footer line.
- Real photographs or real product UI, not generic stock collages.
- Bar: figma.com / x.ai. The home page stays on the existing HotelsVendors brand.

### Dashboards (`app/(dashboard)/[role]/`) — `hv-visual-design-system` + G7

- Institutional density; data tables are primary, not giant empty cards.
- Premium editorial restraint; clear display hierarchy, readable body copy, controlled tracking.
- Logo crisp, uncropped, proportion-correct, contrast-safe — never recreated as text.
- Status colour is functional and sparse. No rainbow gradients, no purple AI glow, no glassmorphism
  overload.
- Motion explains state change (a version superseding, a line pausing, a confidence band narrowing).
  It never performs for its own sake.

### Binding owner decision — G7 dark glassmorphism

Two project sources previously disagreed:

- **AGENTS.md G7** specifies *dark mode glassmorphism* — translucent layers, `bg-white/5`,
  `border-white/10`, `backdrop-blur`.
- **`hv-visual-design-system`** specifies porcelain/off-white and mist-grey surfaces with precise
  charcoal, restrained ice-blue, and advises against glassmorphism overload.

The owner has decided: **G7 dark glassmorphism is canonical for all five dashboards.** The
porcelain/charcoal/ice-blue "synthesis" is rejected, and the `hv-visual-design-system` warm-paper
language does not override this decision for dashboards. Public marketing may remain editorial.
Dashboard surfaces will use restrained translucent glass over a dark institutional shell, sparse
functional status colour, medium-high data density and AA contrast. This records a design decision
only: it is not a G7/CRO signature, audit sign-off, or claim of release readiness.

## 4. Screen inventory — one primary screen per role

| Role | Primary screen | What must be possible without leaving it |
|---|---|---|
| Hotel (buyer) | Decision Desk | See current vs superseded plan versions; confidence band per L0–L3; approved/committed/projected/actual budget; six KPIs; schedule lines with evidence drill-down, pause, request-change; referred vs platform-verified supplier panel; what-if simulator and budget revision request |
| Supplier | Supplier Central | Fixed price and quantity listing; batch/expiry/cold-chain data; qualification state; incoming anonymous demand signals without buyer identity leakage |
| Carrier (internal `SHIPPING`) | Route & Fulfilment | Delivery state, consolidation opportunities, HOVIN receipt events, delivery exceptions |
| Funder (internal `FACTORING`) | Credit & Liquidity | One facility holder per PO; reservation → drawn → repayment state; ETA UUID status; 48-hour target tracking; no funder API keys |
| Admin | **Unchanged** unless reconstruction instructions say otherwise | — |

Mobile (HOVIN) is the field companion to these screens: document intake, inspect delivery, record
goods receipt, funding status. It is not a separate five-tab consumer app.

## 5. Verification gate — how this actually gets built

1. **Reference lock:** approve this brief and the visual direction.
2. **Design image first:** use `image-to-code` to generate section-specific design images, analyse
   them, then implement against them. Generate fresh standalone images per section; no tiny
   composite boards.
3. **Browser check, not token check:** use `playwright-cli` / `design-taste-frontend` checker to
   render each role at 1440, 1024, 768 and 390. A screen passes only when every visual renders,
   edges align, and the role's task is completable.
4. **Honest data modes:** real-data view shows explicit empty states; demo view is clearly labelled
   `DEMO FIXTURE`. Never mix them silently.
5. **No merge, no deploy** until the owner has clicked through every role in the browser and
   confirmed the Version C workbench is the intended product.

This is the correction to the earlier failure: design is not a colour token file, and it is not done
until it is on screen.

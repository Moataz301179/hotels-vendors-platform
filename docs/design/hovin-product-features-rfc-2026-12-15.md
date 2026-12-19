# RFC — HOVIN mobile product-feature build (2026-12-15)

## Context

Stage 2 of the HOVIN capability scan found real gaps against a mature hospitality
procurement app: offline mode & sync, notifications, stocktake / real-time stock,
invoice approval on phone, reports & analytics, digital receipt signature, and a
visible multi-level approval chain. The owner chose "also build missing product
features". This RFC records the gates found before any such edit and asks for a
decision. Sources for the gap list are in `/tmp/hv-hovin-research/sources.md`.

## Gates found (verified this session)

1. **The UI harness cannot host product features.** `hv-harness-router/SKILL.md`
   Stage-4 allow-list is `components/marketing/**`, `app/(marketing)/**`,
   `app/palette.css` (read-only), `tests/p0/**`, `docs/design/**`,
   `specs/hv-ui-hardening/**`, `.opencode/skills/**`. It explicitly says anything
   else is out of scope and must be reported, not edited. `app/api/**`, `lib/**`
   and `prisma/**` are all excluded — exactly where a mobile feature would live.
2. **Required G11 specs are missing.** AGENTS.md requires reading
   `docs/ARCHITECTURE_OVERHAUL_PLAN.md`, `docs/authority-matrix-spec.md` and
   `docs/fintech-engine-spec.md` before auth/RBAC, invoice-approval or
   factoring/risk work. Only `docs/eta-integration.md` exists. The Architect/
   Security/Fintech domain rules also require a design doc and owner sign-off
   before code.
3. **Market-alignment limits (harness Stage 2).** External funders make credit
   decisions and disburse funds; the platform must not imply it lends, holds
   cash or guarantees payment. Factoring is non-recourse, ETA stays invisible,
   and supplier commercial data stays private until the authorized stage.
4. **Verification state.** Local `main` at `446b16a7`; S1–S8 homepage work and
   the staged `lib/marketplace/product-images.ts` are uncommitted. Production is
   not deployed. No deploy or force-push is authorized.

## Options

**A — Stay inside the UI harness (recommended default).** Do not claim unbuilt
product capabilities in marketing. Ship only truthful UI: the wordmark fix
(done) and, if wanted, a capability panel limited to what actually exists
(barcode sense receiving, quantity confirmation, photo evidence, catalogue,
delivery-code handoff). No API/schema/lib changes. No new product claims.

**B — Authorize a product build outside the harness.** Owner must explicitly
authorize work in `app/api/**`, `lib/**` and possibly `prisma/**`, and authorize
authoring the three missing G11 spec docs first. Then pick ONE slice, write a
design doc, get sign-off, and in the same PR provide Zod validation, RBAC
(`requirePermission`), tenant scoping, Authority Matrix evaluation for any order
mutation, and audit-log entries with before/after snapshots.

Candidate slices, in order of value vs. risk:
- **B1 — Offline receiving queue + sync** (`app/api/v2/mobile/**`, `lib/mobile/**`).
  Highest field value for dock staff; no new money movement; moderate sync/
  idempotency risk. Needs conflict-resolution rules documented.
- **B2 — Invoice-approval handoff on phone** (read-only approval status + action
  forwarding to the existing governed web flow). Touches G3 Authority Matrix;
  requires `authority-matrix-spec.md` and the architecture plan before code.
- **B3 — Stocktake / real-time stock view.** Touches G5 inventory sync
  (REST + webhooks only); needs `docs/inventory-*` design and tenant scoping.

Notifications, reports/analytics and digital signatures are deferred: they need
primary user research and product decisions not currently available.

## Decision required from owner

1. Choose **A** or **B**. If B, name the slice (B1 / B2 / B3).
2. If B, explicitly authorize editing outside the UI harness allow-list and
   authoring the missing G11 spec docs.
3. Confirm whether the missing spec docs should be created now or supplied by
   the owner.

## Decision and outcome (recorded 2026-12-15)

The owner first chose **B2**, then — after the finding that no governed invoice
approval flow exists — re-scoped to **B2b**: a truthful read-only mobile view.

Built:
- `app/api/v2/mobile/invoice-status/route.ts` — `GET` with 401/403/400/404 gates,
  Zod validation, `invoice:read` + `order:read` permissions, tenant + hotel
  scoping; returns invoice status facts, the linked order's `OrderApproval`
  chain and a bounded audit projection. No approval action, no supplier/ETA-
  credential/factoring/commercial disclosure.
- `tests/p0/hovin-invoice-status.spec.ts` — 4 cases (disclosure shape, gate
  order, permission denial, cross-tenant not found).
- `docs/ARCHITECTURE_OVERHAUL_PLAN.md` and `docs/authority-matrix-spec.md` — the
  missing G11 specs, authored as current-state records before code.
- `docs/design/hovin-invoice-status-design-2026-12-15.md` — slice design doc.

Verification: `tsc` exit 0; targeted test 4/4; full suite 220 files / 1107 tests;
`npm run build` exit 0; palette guard PASS; built-release PASS; compiled route
present in `app-paths-manifest.json`; live unauthenticated request returns 401.

Not built and still deferred: invoice approval actions (B2a), offline queue
(B1), stocktake (B3), notifications, reports, digital signatures. The marketing
demo was not wired to this endpoint — harness Stage 4 forbids live backend
calls from marketing UI. No deploy, no push, no PR.

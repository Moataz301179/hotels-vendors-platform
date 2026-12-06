---
name: hotelsvendors-b2b-procurement
category: b2b-marketplace
description: >
  Use when setting up, extending, or auditing the HotelsVendors B2B procurement
  platform (the Amazon of Egyptian Hospitality). Covers Neon Postgres + Prisma schema,
  Clerk auth + SSO, the B2B domain model, Authority Matrix, ETA invisible bridge,
  fintech layer, AI assistant (G6 + DSPy plugin), inventory sync, data provenance,
  mobile layer (hotels-vendors-mobile/), and cross-module audit.
metadata:
  source: "hotels-vendors-new (only active workspace per owner: 2026-09-14)"
---

# HotelsVendors B2B Procurement Platform — Setup & Governance Skill

This skill captures how to set up, extend, and audit the HotelsVendors digital
procurement hub. It is class-level (not a single-session fix) and applies to all
future changes to this codebase.

## When to load this skill

- Any change to the database schema (`prisma/schema.prisma`, client in `lib/prisma.ts`),
  or `.env.local` (Neon connection).
- Any auth/SSO change (`app/(auth)/`, Clerk provider, middleware).
- Any new module under `lib/auth/`, `lib/eta/`, `lib/fintech/`, `lib/ai/`, `lib/inventory/`,
  `lib/data-provenance/`.
- Any dashboard change (`components/dashboards/`, mobile layer).
- Before deploying (`npm run build` must pass; schema changes reach Neon through Prisma
  migrations, and the deployment gate verifies them).

## Always-on rules (apply to every instance)

### G1 — TENANT ISOLATION (non-negotiable)

- `db/index.ts` must inject `tenantId` filters (from Clerk session / middleware).
- `lib/tenant/scope.ts` (or equivalent) must scope all queries.
- Cross-tenant access is a security incident. Only Platform Admin with
  `admin:manage_tenants` may access cross-tenant data.
- `.env.local` DATABASE_URL points to Neon (`pg.neon.tech`) for production.
  Never commit `.env.local` with masked (`***`) credentials without real URL set.

### G2 — RBAC IS SERVER-SIDE ONLY

- `components/app/role-context.tsx` is DEPRECATED and must not exist.
- No `localStorage` role switching. `store.tsx` loads from real DB (`loadFromDB()`),
  not mock `data.ts`.
- Every API route must enforce `requirePermission(ctx, code)` before logic.
- Client never decides access. Server renders UI based on permissions.

### G3 — AUTHORITY MATRIX GOVERNS ALL ORDER MUTATIONS

- `lib/auth/authority-matrix.ts` owns multi-level approval rules.
- Rules: database-driven (`AuthorityRule` model), not hardcoded.
- `orders.approval_state` must pass `evaluateAuthorityMatrix()` before mutation.
- All approval/rejection writes to `audit_entries` with `beforeState`/`afterState`.
- `orders/[id]/decision` route returns 403 with `requiredApprovers` if rejected.
- Admin override requires dual authorization (`admin:manage_tenants`) + 20+ char reason.

### G4 — ETA BRIDGE IS INVISIBLE

- `lib/eta/` has ZERO UI routes. Background engine only.
- No page/component references `ETA_API_URL`, endpoints, or payloads.
- `docs/eta-integration.md` must reference official spec (`https://sdk.invoicing.eta.gov.eg/api/`).
- Invoice lifecycle (`invoice.status = ISSUED`) triggers submission via background queue.
- `invoices` table must include: `uuid`, `serialNumber`, `etaStatus`, `submittedAt`,
  `signedAt`, `signatureUuid`, `deadLetterReason`.
- `lib/eta/adapter.ts` maps internal `Invoice` -> ETA payload.
- `lib/eta/validator.ts` enforces UUID + serial + digital signature before submission.
- `lib/eta/queue.ts` handles dead-letter (3 retries, then manual resolution).
- `lib/fintech/idempotency.ts` uses key `invoice_eta:{invoiceId}`.

### G5 — INVENTORY SYNC: REST + WEBHOOKS ONLY

- NO WEBSOCKETS for inventory. Use REST + inbound webhooks.
- Webhook receivers: `app/api/webhooks/inventory/[provider]/route.ts`.
- `lib/inventory/sync.ts`: REST orchestration + audit-logged mutations.
- `prisma/schema.prisma`: inventory models are `InventorySnapshot`, `PhysicalInventoryCount`
  and `InventoryReconciliation`. There is no `inventory_items` or `inventory_movement` model,
  and `db/schema.ts` is an empty stub kept only so drizzle-kit can run.

### G6 — AI ASSISTANT: ROLE-SPECIFIC, NOT GENERIC

- `components/ai-assistant/prompts/[role]-prompt.ts` must exist for:
  `hotel`, `supplier`, `factoring`, `shipping`, `admin`.
- `lib/ai/config.ts`: `allowedDomains` per role, `tenantId` scoping, no cross-tenant exposure.
- System prompts reference role-specific DB context (not generic).
- `components/ai-assistant/` uses the Vercel AI SDK (`ai` + `@ai-sdk/react`).
- `lib/dspy/` plugin layer (manual TypeScript DSPy patterns): `signatures.ts`,
  `predict.ts`, `compile-optimize.ts` — keeps SDK intact, adds LM optimization.

### G7 — UI STANDARD: DESIGN.md TOKENS

- `DESIGN.md` is the design lock; the tokens live in `app/globals.css` (Tailwind v4).
- Surfaces: charcoal `#121417` (`--color-bg-dark`) with the paper and cool-mist ramps
  (`--paper-*`, `--slate-*`). Accent is ice/cobalt (`--ice-*`, `--cobalt-*`) for interactive
  signals and selected states; secondary purple `#9B839D`, accent tint `#CEC2CF`,
  highlight `#F5A623`. Green only for positive/verified, red only for destructive/error.
- Type: Plus Jakarta Sans variable weight (Arabic: Cairo) with intentional weight contrast:
  headings 600-700, body and labels 400-500. There is no "no bold" rule.
- Dashboards (`components/dashboards/[role]/`): scannable content, data tables primary,
  medium-high density, no decorative gradients, no nested cards.
- Glass is not part of the system. A few marketplace dropdowns still use `backdrop-blur`;
  treat that as a deviation to report, not a pattern to copy.

### G8 — DIRECTORY ENFORCEMENT

- New pages: `(marketing)`, `(auth)`, `(dashboard)/[role]`.
- New APIs: `api/v1/`.
- New UI primitives: `components/ui/`.
- New business logic: `lib/[domain]/`.
- No code in deprecated dirs (`app/(app)/`, `src/app/`).

### G9 — API VERSIONING

- All new routes: `app/api/v1/`.
- No flat legacy routes.
- Every route validates with Zod (`lib/validators/`) + RBAC + tenant scope.

### G10 — FINTECH & RISK LAYER (NON-NEGOTIABLE)

- `lib/fintech/fee-calculator.ts`: platform fee (1.5%-2.5%) deducted BEFORE
  factoring partner fee (`calculateNetToSupplier`).
- `lib/fintech/risk-engine.ts`:
  - Payment Guarantee Gate (`isPaymentGuaranteed`): no `CONFIRMED`/`IN_TRANSIT`/`DELIVERED` without `true`.
  - ETA Factoring Gate (`checkFactoringGate`): no factoring without `ACCEPTED` / `VALIDATED`.
  - Non-recourse only (`terms: non-recourse`).
  - Smart Fix autonomy (`lib/fintech/smart-fix.ts`): `generateSmartFix()` runs without manual intervention.
  - Admin override: `dual_auth_required()` + 20+ char reason + escalated alert.
  - TCP Report (`calculateTCP`): must be available for any order.
- `lib/fintech/idempotency.ts`: `checkIdempotency()` + `storeIdempotency()` for monetary mutations.
- `lib/fintech/fee-calculator.ts`: audit-logged fee deductions (`AuditLog` writes).

## Before you touch production code

- Read `docs/architecture/system-map.md` and `docs/architecture/v2-system.md` if change touches auth, RBAC, tenant isolation, or Authority Matrix.
- Read `docs/eta-integration.md` if change touches `lib/eta/`.
- Read `references/fintech-engine-spec.md` and `references/authority-matrix-spec.md` (stubs today)
  plus `lib/fintech/` and `lib/auth/` themselves if change touches those areas.
- Provide Zod validation + RBAC enforcement + tenant scoping in the same PR for any new `api/v1/` route.
- Default to `/docs/` RFC if domain unclear — ask user direction before production touch.

## Workflow (proven in this session)

1. `db/index.ts` re-exports the Prisma client from `lib/prisma.ts` (`export const db = prisma`).
   There is no drizzle-orm and no `pg` Pool in the current code.
2. `.env.local`: `DATABASE_URL=postgresql://user:***@pg.neon.tech/hotels_vendors?sslmode=require` (user-provided real URL).
3. `prisma/schema.prisma`: `provider = "postgresql"`, `url = env("DATABASE_URL")`, generator `prisma-client-js`.
4. Schema: `prisma/schema.prisma` — 187 models; the 16 core B2B tables are a subset (vendors mapped to `clerk_org_id`, users to `clerk_user_id`).
5. Migration: `npx prisma migrate dev` locally, `prisma migrate deploy` in the pipeline. Never `migrate reset` or `db push` against production.
6. Auth: Clerk Provider (`app/layout.tsx`) + `/login`, `/register`, `/sso-callback` routes.
7. SSO: `AuthenticateWithRedirectCallback` handles `#/sso-callback` correctly.
8. Security: no `localStorage` role state (`components/app/role-context.tsx` removed/deprecated per G2).
9. Authority: `orders/[id]/decision` enforces `evaluateAuthorityMatrix()` + `auditEntries` writes.
10. ETA: invisible (`lib/eta/`) — adapter, validator, dead-letter queue, `docs/eta-integration.md` (official spec reference).
11. Inventory: `lib/inventory/sync.ts` — REST + webhook, no sockets; `app/api/webhooks/inventory/provider/route.ts`.
12. Fintech: `lib/fintech/` — fee engine, smart-fix autonomy, idempotency, TCP report, non-recourse.
13. AI: `lib/ai/config.ts` (5 role configs) + `components/ai-assistant/prompts/[role]-prompt.ts`.
14. DSPy plugin: `lib/dspy/` (manual TypeScript implementation of Stanford DSPy signatures — framework Python-based, not npm-available).
15. Mobile: `hotels-vendors-mobile/` lives in its own repository, not in this one — same contracts, same DB.
16. Store: `lib/store.tsx` — `loadFromDB()` with no mock data (`lib/data.ts` no longer exists). Client fetches from `/api/v1/`.
17. Directory: `app/` groups `(marketing)`, `(auth)`, `(dashboard)/[role]`; `api/v1/` versioned; `components/ui/` primitives.
18. Theme: `app/globals.css` — Tailwind v4, charcoal `#121417` with paper/slate/ice/cobalt ramps per `DESIGN.md`, `Plus Jakarta Sans` (Arabic: Cairo).
19. Build: `output: "standalone"`, `npm run build` passes; `vercel.json` with `--legacy-peer-deps` override.
20. Audit: `docs/audit-log.md` — cross-module dependency verification, Zod + RBAC + tenant scoping confirmation.

## Proven pitfalls (imperative rules)

- `prisma/schema.prisma` is the only schema source. `db/schema.ts` is an empty stub kept for
  drizzle-kit and `drizzle.config.json` is legacy; adding models there does nothing.
- `.env.local`: change `DATABASE_URL` from `localhost` to `pg.neon.tech` for production deployment; never commit masked (`***`) without real URL.
- `db/index.ts`: re-exports the Prisma client from `lib/prisma.ts`. Do not reintroduce a second
  ORM or a raw `pg` Pool beside it.
- `store.tsx`: never import DB modules (`~/db`) from client (`"use client"`) — `pg` pulls `pgpass/lib/index.js` into browser bundle and breaks Turbopack. Use `/api/v1/` routes for client data access; server-side DB queries belong in API route handlers or server actions (`"use server"`).
- `app/login/page.tsx`: never inject terminal output (`mktemp(...)`) into source files (corruption from previous tool execution). Check source with `tail` after any terminal edit.
- SSO callback (`/register#/sso-callback` hash fragment): Clerk requires real `/sso-callback` route (`app/sso-callback/page.tsx` with `AuthenticateWithRedirectCallback`).
- Prisma Migrate against production is gated: production migration history contains out-of-band
  entries, so reconcile before using it (see the deploy harness). `prisma db push` is not a release path.
- `lib/auth/authority-matrix.ts`: `evaluateAuthorityMatrix()` must return `{ allowed: boolean, requiredApprovers: string[] }`; `orders/[id]/decision` returns 403 with `requiredApprovers` array when rejected.
- Audit log (`audit_entries`): every authority override writes `actor_id`, `timestamp`, `reason_code`, `beforeState`, `afterState`. Admin override requires dual authorization (`admin:manage_tenants`) + 20+ char reason.
- ETA adapter: never expose `ETA_API_URL`, `token`, or `payload` in any page/component (G4). Background queue only (`BullMQ` or equivalent).
- Inventory sync: never use WebSockets (`WebSocket` module breaks in `node-postgres`). REST + webhook (`app/api/webhooks/inventory/`) only.
- `components/dashboards/[role]/`: pure presentational; business logic belongs in `lib/` or server actions. Dashboards render HTML based on server-rendered permissions (G2 — no client-side role state).
- `lib/fintech/fee-calculator.ts`: platform fee (`1.5%-2.5%`) deducted BEFORE factoring partner fee (`calculateNetToSupplier`).
- `lib/fintech/smart-fix.ts`: autonomous fixes (`generateSmartFix`) run without manual intervention when `paymentGuaranteed = false` or `credit_limit.used >= total`.
- `lib/fintech/idempotency.ts`: monetary mutations (`invoice.status`, `financing_applications`) must use `checkIdempotency("invoice_eta:{invoiceId}")` to prevent duplicate submissions.
- DSPy plugin: framework is Python-based (`pip install dspy`); npm package `dspy-ai` or `dspy` does not exist. Manual TypeScript implementation (`lib/dspy/signatures.ts`, `predict.ts`, `compile-optimize.ts`) is required for Next.js integration.
- Data provenance: `lib/data-provenance/master-registry.ts` normalizes names/addresses; `pii-mask.ts` masks PII for committed seed data (`data/hospitality_suppliers.json`).
- Mobile (`hotels-vendors-mobile/`): uses same `api/v1/` contracts and DB schema; no separate database or schema required. Mobile tests run against production endpoint or `.env.local` endpoint.

## References (linked files within this skill — extend, don't duplicate)

- `references/eta-integration.md` (stub today) — the official API reference (`https://sdk.invoicing.eta.gov.eg/api/`) condensed.
- `references/authority-matrix-spec.md` (would contain the approval rules table, threshold definitions, audit log format).
- `references/fintech-engine-spec.md` (would contain fee tiers, smart-fix decision tree, TCP report format).
- `references/data-provenance.md` (would contain normalization rules, PII masking rules, master registry schema).

Note: `docs/eta-integration.md` and `docs/audit-log.md` in the repo cover these; this skill points to
them rather than duplicating. `docs/coo-strategic-roadmap.md` no longer exists in the repo.

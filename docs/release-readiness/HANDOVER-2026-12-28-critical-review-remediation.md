# Handover — critical-review remediation batch (H1–H4, M1–M6)

Date: 2026-12-28
Base production revision verified: `916269b8d` (`/api/health` database ready)
Schema change: **none** (the draft `Tenant.etaTaxUuid` migration was withdrawn;
ETA document UUIDs remain per-invoice `Invoice.etaUuid` issued by the ETA bridge).

## What changed

### H1 / H2 — Hybrid approval, separate tax verification, profile completion
- Hotel/supplier users with a Clerk-verified email are activated (`ACTIVE`) by
  `/api/v2/onboarding` when their organisation is created; the hotel signup also
  creates the first canonical `Property`. Carrier/funder remain admin-pending.
- `getOnboardingActor` now requires `isVerified` for pending accounts.
- Account approval and tax verification are separate admin decisions:
  - `PATCH /api/v2/admin/pending-users` requires an explicit
    `taxVerification: VERIFY | REJECT | PENDING` (no silent default).
  - New `GET/PATCH /api/v2/admin/tax-verification` queue manages tenant tax
    state (`VERIFIED | REJECTED | PENDING`) without changing user account status;
    `VERIFY` refuses a tenant with no tax ID (409 `TAX_ID_REQUIRED`).
- `requireFinancialAccess` now also requires the organisation's
  `commercialReg` (`PROFILE_IDENTIFIERS_REQUIRED`); missing is never treated as
  verified. `POST /api/v2/profile/completion` records commercial registration
  for the caller's hotel/supplier and audits `PROFILE_IDENTIFIERS`.
- Financial gates now cover RFQ, quotes, quote accept, checkout preview, catalog
  submission, funding order assignment, and hotel order `APPROVED` transition.
- `/account` shows post-approval profile completion; `/onboarding` is a single
  organisation step with city/governorate/address/phone and optional first
  property; dead `cr-uuid` step/route removed.
- **Owner correction:** ETA UUID is the ETA-issued invoice document UUID
  (`Invoice.etaUuid`), not a profile field. No generic ETA UUID field or
  migration exists.

### H3 — Pilot scorecard partial-property guard
- `evaluatePilot` accepts `expectedProperties` (default 3) and only fires the
  count-based kill criteria (`onboarding-asks`, `no-price-variance`,
  `no-first-po`) when all expected properties are measured. The verdict carries
  `measuredProperties` and `expectedProperties`.

### H4 — Invoice universe in close pack
- Clean invoices include only `ISSUED`, `SUBMITTED`, `VALIDATED`.
- `DRAFT` is excluded entirely.
- `DISPUTED` invoices and `CREDIT_NOTE` rows are returned separately
  (`pack.disputed`, `pack.creditNotes`) and summarised as `disputedCount/Total`
  and `creditNoteCount/Total`; they never enter clean matched/payable totals.
- Pilot page renders a separate "Disputed invoices and credit notes" section.

### M1 — Authenticated CI harness
- New `.github/workflows/authenticated-e2e.yml` with a guard job that refuses
  non-test keys and skips when dedicated secrets are absent
  (`HV_CLERK_TEST_PUBLISHABLE_KEY` / `HV_CLERK_TEST_SECRET_KEY`). When present:
  disposable Postgres + Redis, repository migration applier, isolated seeded
  organisations/users, Clerk test-user creation (isolated `*@hotelsvendors.test`
  identities), five-role storage-state generation, preflight, and the
  authenticated Playwright suite.
- `scripts/recovery/seed-auth-e2e.mjs` creates missing Clerk test users through
  the Backend API and requires local disposable DB + `pk_test_`/`sk_test_`.
- `scripts/recovery/batch-auth-states.mjs` uses isolated e2e emails and refuses
  non-local targets or non-test keys.
- Authenticated browser specs extended for unauthenticated redirects, hotel
  properties/account/onboarding + admin endpoint refusal, supplier separation,
  and admin trust/tax queues; public browser specs cover registration pages and
  absence of the old Ana launcher.

### M2 — Explicit approval selection
- `components/v2/pending-user-review.tsx` requires the admin to pick a
  tax-verification choice explicitly; `components/v2/tax-verification-queue.tsx`
  added to the admin trust panel.

### M3 — Canonical properties API
- `GET /api/v2/properties` now returns canonical `Property` rows for the
  actor's tenant/managed scope (same id space as `POST /api/v2/properties` and
  `/properties/[propertyId]/*`). `GET /api/v2/hotels` remains the legacy
  tenant-scoped hotel list for the Connections Center. The unused
  `PropertySwitcher` consumes the canonical shape.

### M4 — Pilot page read-only
- `app/(app)/properties/[propertyId]/pilot/page.tsx` no longer writes during
  render; it calls `buildClosePack` and `readPilotExceptions`.
- New `POST /api/v2/pilot/properties/[propertyId]/sync` (RBAC `order:read`,
  pilot-scoped query validation) refreshes derived exceptions and records the
  instrumented queue-open (only `OWNER`, `REGIONAL_GM`, `GM`,
  `FINANCIAL_CONTROLLER` count). Client `PilotVisitSync` calls it once after
  mount and refreshes only when `synced > 0`.

### M5 — Batched reads
- `loadPilotScorecard` loads weekly metrics for all reachable properties in one
  scoped query.
- `lib/requirements/plan.ts` extracts `loadPlanData`; `groupPlan` loads all
  plan inputs for every property in one read-only transaction via
  `loadPlanDataForGroup` and computes each plan with `computePropertyPlan`.

### M6 — Stale strategy state
- `docs/STRATEGY-2026-12.md` deployment state updated to verified `916269b8d`
  and now lists applied migrations; notes this batch has no schema change.

## Verification evidence (local)
- `npx tsc --noEmit`: PASS.
- `npx vitest run`: **285 test files, 1604 tests passed**.
- Integration on fresh disposable Postgres `hv_scratch_int_20261228` (migrated
  with `scripts/db/migrate-via-client.mjs`): **11 files, 57 tests passed**,
  including `group-plan-db.spec.ts` (real-DB batched plan/group execution; it
  caught and fixed an invalid `OrderItem` delivery filter that unit mocks had
  hidden) and rewritten `onboarding-owner.spec.ts` proving hybrid activation,
  first property creation, tax-verification gate, commercial-registration gate,
  approval, funding readiness, and funder assignment.
- `npm run build` (with non-secret build-only `SESSION_SECRET`) + all postbuild
  gates: PASS — palette/design/colour, intent (12 enforced, 5 partial, 1
  missing), copy, domain (7 sound), claims (2.0% supplier / 0% hotel / no
  reserve / 48h qualification), capabilities (34).

## Authenticated CI — verified
- Dedicated non-production Clerk test secrets are configured in the repository
  (`HV_CLERK_TEST_PUBLISHABLE_KEY`, `HV_CLERK_TEST_SECRET_KEY`; tested by the
  guard as `pk_test_`/`sk_test_`).
- GitHub Actions run **52412066456** on commit `7b96f7346` completed **success**:
  guard, Playwright install, schema + PostgreSQL controls, isolated seed,
  build, app start, five Clerk role states (`BATCH_AUTH_OK` ×5), preflight, and
  authenticated browser acceptance **14 passed**.
- The harness creates isolated `e2e-*@hotelsvendors-e2e.com` test users and a
  per-role test organisation through the Clerk Backend API, then signs in with
  an org-activated ticket so instances requiring choose-organization complete.
- Remaining caveat: if a future Clerk test instance has organizations disabled,
  the harness falls back to plain ticket sign-in (local dev instance path).

## Other checks
- No stale routes were found in the built output: the removed
  `/api/v2/onboarding/cr-uuid` route is absent, and
  `/api/v2/profile/completion`, `/api/v2/admin/tax-verification`, and
  `/api/v2/pilot/properties/[propertyId]/sync` are present in `.next`.
- Real-DB integration suite (11 files, 57 tests) passes on disposable Postgres.

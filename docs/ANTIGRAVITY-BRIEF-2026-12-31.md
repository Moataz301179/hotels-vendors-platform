# Antigravity Brief — Finish the Blockers, Solver Decision Plane & Missing Workspace Builds

**Prepared:** 2026-12-31
**Repo:** `/Users/Moatazi/hotels-vendors-new` (official workspace, branch `main`)
**Remote:** `git@github.com:Moataz301179/hotels-vendors-platform.git`
**Live code:** `d4725445` on production (`https://www.hotelsvendors.com`)
**Full context handover:** `docs/FULL-HANDOVER-2026-12-31.md`, `HANDOVER.md`
**Solver spec:** `docs/solver/SOLVER-DECISION-DASHBOARD.md`, `docs/adr/0002-procurement-decision-plane.md`

---

## 0. Mission (one paragraph)

You are the implementing engineer continuing HotelsVendors from a verified, deployed state.
The owner has asked for two programme-wide deliverables:

1. **Build the Solver decision plane end to end** — the L0–L3 procurement decision hierarchy
   described in ADR-0002, with its schema, permissions, auditor assurance, separate hotel and
   finance approvals, versioning/re-solve, approved-execution contract, sourcing step and
   re-solve loop, wired into the `/solver` dashboard and (where appropriate) the hotel workspace.
2. **Finish the missing builds across the user workspaces** — walk every route under
   `app/(app)/` and close the remaining read-only / stubbed / placeholder surfaces in priority
   order, without breaking any guardrail or gate.

Everything you ship must be honest about what it does (capability gates), tenant-isolated,
server-authorised, audit-logged and in the owner's palette.

---

## 1. Non-negotiables (read before touching code)

1. **Workspace** — work only in `/Users/Moatazi/hotels-vendors-new` on `main`. Do not create
   competing worktrees, branches, repos or deploy paths unless the owner explicitly asks.
   Preserve uncommitted work; never reset, clean, stash or reconcile without owner approval.
2. **No visual colour changes** without explicit owner instruction in the current task — palette
   tokens in `app/palette.css` are authoritative and `scripts/guard-colours.mjs` enforces them
   (19 guarded homepage surfaces, no colour literals outside `app/palette.css`). Never touch the
   catalogue pages' design (`/catalog`, `/catalogue`, `/marketplace` listing visuals).
3. **Tenant isolation is absolute** — every user belongs to one `TenantId`; every new query is
   tenant-scoped (`lib/tenant/scope.ts`); Platform Admin is the only cross-tenant exception and
   only with `admin:manage_tenants`. API routes extract tenant from the session, never from
   client headers/query params.
4. **RBAC is server-side only** — new permissions go into the capability matrix
   (`lib/auth/role-policy.ts` + capability definitions), enforced with `requirePermission` /
   `requireActorRole`, mirrored in `lib/dashboard/role-navigation.ts` and the guard
   (`scripts/guard-capabilities.mjs`: web 5 roles / HOVIN 3 roles / 34 capabilities en+ar labels,
   mobile i18n parity).
5. **Authority Matrix governs every order mutation** — rules are DB-driven (`AuthorityRule`),
   evaluated in `lib/auth/authority-matrix.ts`, all approvals/rejections write `AuditLog` with
   before/after snapshots. Admin override = two admin signatures + 20+ char reason + escalated
   alert. No order to `CONFIRMED`/`IN_TRANSIT`/`DELIVERED` without `order.paymentGuaranteed = true`.
6. **ETA bridge is invisible** — `lib/eta/` has zero UI routes; no client code references ETA
   keys/endpoints/payloads. Update `docs/eta-integration.md` if you touch ETA logic.
7. **Buyer-facing discovery and RFQ flows never disclose vendor identity, private commercial
   data, source URLs, stock or binding offers** before the authorised execution/invoicing stage.
8. **ADR-0002 status** — the ADR is still marked "Proposed — pending owner approval". The owner
   has instructed this build; when you start, record the owner's approval in `DECISIONS.md`
   (quote the owner's 2026-12-31 instruction) and update the ADR status to Accepted, or ask the
   owner if any wording in it needs to change first. Do not implement anything ADR-0002 forbids
   (e.g. the solver agent never executes/approves, auditor never proposes/approves).
9. **Migrations** — production DB is Neon PostgreSQL (`app/palette.css` irrelevant here; see
   `docs/FULL-HANDOVER-2026-12-31.md` §3 for project/branch IDs). Add Prisma migrations only in
   `prisma/migrations/` and rehearse on a disposable Neon branch / local Postgres first; never
   `prisma db push` on production. Production deploy gates migrations behind explicit inputs.
10. **Secrets** — never commit `.env*` files or copy secrets into docs. Use env variable names
    only. Production env is assembled from GitHub secrets by `deploy-production.yml`.
11. **Honesty gates** — the build runs `scripts/guard-public-pages.mjs` (composition), postbuild
    `guard-colours`, `guard-surfaces`, `guard-intent`, `guard-copy`, `guard-domain`,
    `guard-claims`, `guard-capabilities`. Keep every gate green; if you must add a legitimate
    exception, explain it in the PR, never game the guard. No hardcoded "savings" claims, no
    "live engine" claims without the live engine, no invented figures/testimonials.
12. **Do not touch** — `.hallmark/` (local, git-ignored), `docs/` archives of past debates/audits,
    catalogue design, Hermes integration (out of scope unless the owner explicitly scopes it).

---

## 2. Reading order (before the first commit)

1. `AGENTS.md` (root) — stack, directory rules, guardrails, swarm/LLM config.
2. `docs/FULL-HANDOVER-2026-12-31.md` — everything deployed, env/secrets layout, roles,
   dashboards, gates, remaining blockers.
3. `docs/adr/0002-procurement-decision-plane.md` — the solver decision plane spec (actors,
   permissions, levels L0–L3, correctness, auditor separation, change requests, hashing).
4. `docs/solver/SOLVER-DECISION-DASHBOARD.md` — what exists on `/solver` today and the exact
   gap table ("Explicitly not implemented" + "Remaining work to unlock approvals, assurance,
   versions and execution").
5. `docs/ARCHITECTURE_OVERHAUL_PLAN.md`, `docs/authority-matrix-spec.md`,
   `docs/fintech-engine-spec.md`, `docs/eta-integration.md` — required by AGENTS.md before
   touching auth/RBAC/tenant/authority/ETA/factoring.
6. Existing solver code: `app/(app)/solver/`, `components/solver-dashboard/`,
   `lib/solver-dashboard/{model,load,auditor,approval-gate}.ts`,
   `lib/procurement/solver/{scope,sourcing}.ts`, `lib/procurement/solver-surface.ts`,
   `lib/requirements/plan.ts`, `components/marketing/solver-demo-run.ts`.
7. Capabilities & nav: `lib/auth/role-policy.ts`, `lib/auth/` (capability files),
   `lib/dashboard/role-navigation.ts`.
8. Existing tests for solver: `tests/unit/solver-*.spec.ts`, `tests/p0/solver-*.spec.ts`,
   `tests/integration/solver-*.spec.ts`, `tests/browser/solver.spec.ts`,
   `tests/browser/authenticated.spec.ts` (solver block).

---

## 3. Deliverable A — Solver decision plane (ADR-0002)

### A1. Schema & persistence (additive Prisma migration)

Follow ADR-0002's bounded context **Procurement Decision Planning**. Minimum set (refine names to
fit the existing schema conventions — inspect `prisma/schema.prisma` first for tenant, user,
property, product, order, journal, budget and audit models):

- `ProcurementPlanDirective` (L0: strategic monthly envelope; tenant/property scope, period,
  budget envelope, parameters, tolerance rule ref, hash, `parentDirectiveId` nullable, status,
  confidence band, created/resolved by, timestamps).
- `ProcurementPlanSchedule` (L2 weekly category schedule: directive ref, category enum
  `F_AND_B | CONSUMABLES | GUEST_SUPPLIES | FFE | SERVICES`, week window, hash,
  `parentDirectiveId` -> directive, status, confidence band).
- `ProcurementPlanLine` (L3 SKU/batch execution line: schedule ref, product ref, supplier ref,
  quantity, unit price snapshot, delivery window, batch/expiry, status, hash).
- Level 1 category allocation model (or structured column/child table under directive).
- Versioning: every artifact is versioned (`version`, `supersededById`, `SUPERSEDED` status);
  lines in `CONFIRMED`, `IN_TRANSIT`, `DELIVERED` are immutable — later changes become change
  requests / returns / reconciliation records, never in-place edits.
- Auditor verdict record (`VERIFIED | FLAGGED | REJECTED`, actor/prompt/model metadata, hash
  re-computation, immutable).
- Approval records: hotel approval and finance approval as **distinct** authorities
  (`planning:approve_directive`, `planning:approve_schedule`); approval binds to a specific
  artifact hash/version.
- Execution record: bound to the approved decision version, idempotency key keyed to the
  directive, outcome + reconciliation fields.
- Re-solve runs / scheduler entries (nightly / weekly re-solve loop).

Every model is tenant-scoped (tenantId + optional propertyId) and audit-logged on mutation.
Add an index plan for tenant + period queries.

### A2. Permissions & RBAC

Add capability codes (names per ADR-0002, adjust to repo capability-id convention) to the
capability matrix and role mapping:

| Actor | Permissions |
|---|---|
| Solver agent | `planning:propose` (read tenant signals, write proposals only — no execute/approve/journal/verification) |
| Auditor agent | `planning:verify` (read artifacts + evidence, write immutable verdict only — isolated prompt/model context, deterministic re-computation, hash comparison) |
| Finance | `planning:approve_directive`, `planning:approve_schedule` (cannot approve without `VERIFIED`) |
| Hotel purchasing | `planning:supervise` (view, flag, pause with reason, simulate what-ifs, submit change requests; no create/approve/edit/resume) |

Update `scripts/guard-capabilities.mjs` inputs only via the established capability definition
path (34 capabilities today; new ones must have en+ar labels and mobile parity where relevant).

### A3. Library & services (`lib/planning/`)

- `lib/planning/*`: hierarchy build (L0→L1→L2→L3) with inheritance enforcement (a child may never
  exceed its parent's budget, products, parameters or tolerance), hashing (`parentDirectiveId +
  hash` chain), confidence band narrowing as evidence arrives, immutable-line guard,
  change-request creation.
- Auditor service: independent re-computation from evidence, verdict write, cannot approve.
- Approval service: hotel and finance approval as separate authorities; audit log with
  before/after snapshots; approval blocked unless latest verdict is `VERIFIED`.
- Sourcing step: wire offers/awards (use existing `lib/procurement/*` — e.g. `grid-auction.ts`
  currently has no caller; supplier verification, cheapest-in-window, fixed-price rules; think
  "the plan gates on recorded `Product.unitPrice` today").
- Execution contract: approve → execution endpoint bound to the approved version; revalidate
  changed data; idempotency key keyed to the directive; record outcome; no execution without an
  approved, verified decision version; respect payment guarantee gate and Authority Matrix.
- Scheduler: nightly/weekly re-solve loop (BullMQ in `lib/queues` — follow existing queue
  conventions; Redis may be absent locally, design for graceful failure).

### A4. APIs & UI

- Follow repo API convention: new versioned routes under `app/api/v2/...` (or `app/api/v1/...`
  where the repo's newer convention dictates; the solver brief APIs already live under
  `/api/v2/intelligence/solver*` — keep solver-related routes cohesive and documented).
- Endpoints: directives/schedules/lines CRUD-by-state (propose/verify/approve/supersede),
  change requests, re-solve trigger, execution, reconciliation, verdicts.
- `/solver` dashboard (`app/(app)/solver/page.tsx`): replace the "not_implemented" L0–L3
  placeholders with real hierarchy views bound to persisted artifacts, verdict state, approval
  state, versions, change requests, and role-appropriate actions. Keep existing property-scope
  gates (bound HOTEL property filter; ADMIN own tenant; unbound HOTEL only `OWNER` /
  `REGIONAL_GM` else 403 `SOLVER_PROPERTY_SCOPE_REQUIRED`; others 403 `SOLVER_ROLE_REQUIRED`).
- All controls role-gated server-side; client never decides. No action button that the server
  would reject.
- Homepage solver demo (`components/marketing/home-solver-motion.tsx` + `solver-demo-run.ts`)
  remains a recorded-run demo unless the owner asks to connect it; do not turn marketing copy
  into live-engine claims without the engine and claims-gate review.

### A5. Acceptance criteria for Deliverable A

- Migration added + applied on a disposable local/Neon branch; `npx prisma generate` clean.
- Unit + integration tests: hierarchy inheritance rejection, hash chain, immutability of
  `CONFIRMED`/`IN_TRANSIT`/`DELIVERED` lines, auditor isolation (verdict only), approval requires
  VERIFIED, distinct hotel/finance authorities, execution requires approved version +
  idempotency, tenant/property isolation (same-tenant two-property regression), role denials.
- Authenticated Playwright passes for HOTEL/ADMIN at `/solver`; supplier/carrier/funder denied.
- `npx tsc --noEmit`, full `npx vitest run`, `npm run test:browser`, `npm run test:browser:auth`,
  `SESSION_SECRET=$(openssl rand -hex 32) npm run build` all green (all postbuild guards pass).

---

## 4. Deliverable B — Missing builds across user workspaces

Walk `app/(app)/` and close stubbed / read-only / placeholder surfaces. Priority order:

1. **`/solver` + `/properties` (Group plan)** — Deliverable A covers `/solver`; bring
   `/properties/[propertyId]/pilot` and related pilot packs to the same honest state (real
   persisted plan artefacts or clearly labelled computed previews).
2. **Admin workspace** (`/admin`, `/admin/catalog`, `/admin/suppliers`, `?mode=operations`,
   `?mode=register`) — supplier verification, catalogue review queue, contracting register,
   operations view; verify each list obeys DESIGN-CONTRACT (`components/ops/primitives.tsx`,
   `guard-surfaces`).
3. **Hotel workspace** (`/hotel/integration`, `/orders`, `/invoices`, `/payables`, `/cashflow`,
   `/funding`, `/funding/network`, `/eta-compliance`, `/intelligence`, `/connections`,
   `/demand-aggregation`, `/properties`, `/workspace`, `/onboarding`, `/account`, `/activity`,
   `/audit`, `/security`, `/ai-wizard`, `/notifications`, `/supplier-fee-documents`) — audit
   each route for read-only stubs / missing empty states / missing role gating and finish in the
   order above. Keep two empty states (nothing recorded vs nothing matching filters) and one
   `OpsHeader` per page.
4. **Supplier workspace** (`/suppliers/...`, supplier-side orders, stock, RFQ responses,
   catalogue editing on desk, mobile quantities on HOVIN) — close whichever surfaces remain
   read-only; respect fixed-price rule (no bidding) and buyer-anonymity rule.
5. **Carrier & funder workspaces** (`/carrier`, `/funding/network`) — controlled-onboarding
   realities: no live courier booking, no telematics, referral-only funders (credit decisions
   stay with funder; no named institutional partner; no `CHV000`).
6. **Shared shell** — role navigation, tenant switcher, notifications, audit trail, account and
   security pages.

For each route, produce a short audit note (in the PR description, not a new doc per route):
what was stubbed, what you built, what remains genuinely blocked on external accounts/owner
decisions.

---

## 5. Verification checklist (must all pass before you ask to deploy)

```bash
cd /Users/Moatazi/hotels-vendors-new
npx tsc --noEmit
npx vitest run                        # full P0/unit suite
npm run test:solver                   # solver config (if present)
npm run test:browser                  # Playwright chromium (uses 127.0.0.1:3100 per config)
npm run test:browser:auth             # authenticated roles (needs disposable DB + Clerk test keys)
HV_RUN_DB_INTEGRATION=1 … npx vitest run --config vitest.integration.config.ts   # on disposable Postgres
SESSION_SECRET=$(openssl rand -hex 32) npm run build      # includes guard-public-pages + all postbuild guards
node scripts/guard-colours.mjs        # palette lock
node scripts/guard-public-pages.mjs   # composition gate
# live audits with dev server on :3000
node scripts/audit-contrast.mjs http://localhost:3000 / /about /contact /support /investors /solutions /solutions/hotels /solutions/suppliers /solutions/carriers /solutions/funders /hovin /register
node scripts/audit-bands.mjs http://localhost:3000 / /about /contact /support /investors /solutions /solutions/hotels /solutions/suppliers /solutions/carriers /solutions/funders /hovin /register
```

- Do **not** commit or push to `main` until local verification is green and the owner approves
  the deploy. A push to `main` auto-runs CI + Browser E2E + Authenticated E2E + Production
  Deploy; production deploy waits for green `build` + `chromium` on the same SHA.
- If a workflow fails, read the failed job log (`gh run view <id> --log-failed`) and fix the
  root cause; never bypass a gate by editing checks without explaining it.

---

## 6. Deliverable format for each PR / commit

- Conventional, descriptive commit message stating scope and gate results.
- PR/commit body:
  - What changed (files/areas).
  - Schema/migration: name + why; rehearsal evidence (branch/local DB).
  - Permissions added/changed (capability ids, roles) and guard-capabilities impact.
  - Tests added + command outputs (tsc, vitest, browser, build).
  - Open questions for the owner (e.g. ADR-0002 wording, naming, policy choices).
  - Explicit statement of anything still stubbed, with the dependency.
- Update `HANDOVER.md` (and `docs/FULL-HANDOVER-2026-12-31.md` blockers list) after each
  material phase — source revision, changed scope, verification evidence, unresolved risks,
  exact next action. Never record credentials, tokens or personal data.

---

## 7. Quick "do not" list

- Do not weaken or delete guards/tests to make a change pass.
- Do not enable `prisma db push` against production/Neon or run migrations without confirmation.
- Do not make the solver agent approve, execute or post journal entries; do not let the auditor
  propose or approve.
- Do not show supplier identity / private terms / stock / binding offers on public or
  pre-award surfaces.
- Do not change palette tokens, typography or marketing colours without explicit owner request.
- Do not touch Hermes, catalogue design, or the `.hallmark/` folder.
- Do not revert or reset existing uncommitted work without owner approval.

---

## 8. PRECAUTIONS — what Antigravity must NOT do (breaks, data, migrations, deploys)

This is the red-line list. If a step here seems needed, stop and ask the owner.

### 8.1 Workspace, git and secrets
- Do **not** create a new worktree, branch, repo or deployment path, and do not work outside
  `/Users/Moatazi/hotels-vendors-new` on `main` unless the owner asks for it.
- Do **not** `git reset`, `git checkout --`, `git clean`, `git stash`, rebase or force-push
  `main` or any branch. Uncommitted work is the owner's; never reconcile it away. Rollback =
  `git revert <sha>` + push (auto-deploy fires again).
- Do **not** commit `.env`, `.env.local`, `.env.staging`, `.auth/*.json`, tokens, keys,
  screenshots containing secrets or PII. `.env.local` holds a Clerk **test** publishable key and
  dev sign-in flags — never copy local env to production.
- Do **not** push to other release branches (`production-transformation`,
  `release/demand-network-20261005`, `release/premium-mvp-20261005`) — CI runs on them too.
- Do **not** force-dispatch `deploy-production.yml` or any deploy workflow unless the owner asks.

### 8.2 Database & migrations (highest risk)
- Do **not** run `prisma db push`, `prisma migrate reset`, `prisma db seed` or any destructive SQL
  against production/Neon/staging. **Never** run `db push` on production — the authorised path is
  committed migrations under `prisma/migrations/` applied through the deploy workflow's
  confirmation gates (`production_migration_confirmation`, `APPLY_AFTER_NEON_BACKUP`).
- Do **not** edit, delete, reorder or rename existing migration files or `migration_lock.toml`,
  and do not hand-edit `_prisma_migrations`. New work = new additive migration only.
- Rehearse every migration on a disposable Neon branch or local Postgres first (`npm run
  test:setup-db` accepts only explicit local `HV_TEST_DATABASE_URL` and refuses remote/Neon
  hosts); confirm the production branch has a backup branch before applying.
- Prefer additive changes: new nullable columns or columns with defaults first; avoid dropping or
  renaming columns/tables in use; backfill in a separate, idempotent step after the additive
  migration. Do not change existing enum values in place without a migration plan.
- Do **not** rotate, delete or recreate Neon projects/branches (`HotelsVendors`
  `wild-glade-15493181`, prod branch `br-green-block-b5wfx1ft`) or touch `PRODUCTION_DATABASE_URL`
  / `.env*` secrets. Secret rotation is owner-held; if a secret leaks, stop and report.
- Do **not** leave integration tests running against shared DBs; integration suites require
  `HV_RUN_DB_INTEGRATION=1` and a disposable DB only.

### 8.3 Deployment, VPS, PM2, nginx
- Do **not** bypass, disable or weaken CI checks; deploy-production waits for green `build` +
  `chromium` on the same SHA — never edit the workflow to skip that gate.
- Do **not** SSH into the VPS to patch files manually, restart/delete PM2 processes, touch
  `/var/www/hv-releases`, edit nginx config, or run the stale root `ecosystem.config.js`
  (`hotels-vendors`, `/var/www/hv-deploy`, port 3000). Production runs **`hotels-vendors-production`**
  on **port 3008** from `/var/www/hv-releases/github-<SHA>`; the deploy workflow owns it.
- Do **not** modify `scripts/reconcile-nginx-csp.mjs` or `deploy/pm2/start-protected.sh` unless
  the task is explicitly about deploy hardening.
- Do **not** reference Vercel/Docker for deployment, and do not add Vercel config changes.
- Do **not** claim "deployed" from a green push alone: verify `gh run list`, the deploy workflow,
  and `https://www.hotelsvendors.com/api/health` (`ok:true`, matching `sourceCommit`).
- Remember local Redis is absent (ECONNREFUSED 6379 during local build is expected); do not
  change health semantics or `HV_RELEASE_SMOKE` behaviour to hide it.

### 8.4 Auth, RBAC, tenant isolation and money gates
- Do **not** disable or weaken Clerk middleware / edge protection, `lib/security/protected-page-routes.ts`,
  or server-side permission checks. Production requires live Clerk keys (`pk_live_*`/`sk_live_*`)
  — local `pk_test_*` is dev-only.
- Do **not** add client-side role switching, localStorage role state, or trust client-supplied
  role/tenant headers. Tenant is always taken from the authenticated session.
- Do **not** add an API route without Zod validation + `requirePermission`/`requireActorRole` +
  tenant scoping in the same change. Do not use unscoped `findUnique`/`findMany` in new code;
  never let a missing property binding widen to tenant-wide.
- Do **not** let the solver agent approve/execute/post journals, and do not let the auditor
  agent propose/approve. Finance approval requires an auditor `VERIFIED` verdict. Never bypass
  the Authority Matrix, the payment guarantee gate (`order.paymentGuaranteed`), or the dual-admin
  override (two signatures + 20+ char reason + escalated alert).
- Do **not** expose vendor identity, private terms, stock or binding offers on public or pre-award
  surfaces; do **not** add UI actions the server would 403.
- Do **not** touch `lib/eta/` UI visibility or put ETA keys/endpoints in client code; ETA
  submission only with `ETA_SUBMISSION_ENABLED=true` + valid credentials; update
  `docs/eta-integration.md` if ETA logic changes.
- Do **not** claim live courier booking/telematics for carriers, name institutional funder
  partnerships, use `CHV000`, or state HotelsVendors lends/disburses — referral-only, credit
  decisions stay with the funder.
- Do **not** hardcode AI provider keys or send cross-tenant data to the assistant; Ollama is
  primary, fallbacks use env keys; keep the AI assistant role/tenant scoped.

### 8.5 UI, palette and content gates
- Do **not** change palette tokens, colours, typography or theme without explicit owner approval
  in the task; no colour literals outside `app/palette.css`; no gradients/shadows in guarded
  surfaces. Do not re-introduce `border-radius: 0 !important` wipes or the removed pointer aura.
- Do **not** touch catalogue pages' design (`/catalog`, `/catalogue`, marketplace listing chrome).
- Do **not** restore removed components or old copy (`HomeFitStrip`, `stacked-feature-carousel`,
  `.hv-cursor-aura`, old homepage static tagline in CI smoke markers).
- Do **not** pin the solver section in the homepage scroll stack (it must keep `pin={false}` so
  its internal sticky demo isn't broken); motion belongs on its cards.
- Do **not** overwrite a `public/*` image under the same filename — Next's image optimizer caches
  by URL (the about hero needed a new filename `about-hero-procurement.webp`). Do not delete
  `public/brand/hovin/screens/*` captures.
- HOVIN QR code: `qrcode` rejects CSS variables — the literal `#111111`/`#F2EEE8` fills in
  `components/marketing/hovin-install-qr.tsx` are intentional; don't "tokenise" them.
- Do **not** edit guards/tests to make a change pass; if a contract changed on request, update the
  contract test and say so. Never raise `copy-gate.baseline.json` casually; no "we provide / our
  platform / seamless / robust" copy; no invented metrics, testimonials or logos.
- Do **not** delete or break existing routes/tests (292 test files) — check
  `tests/browser/routes.spec.ts`, `tests/browser/text-overflow.spec.ts`, `guard-public-pages.mjs`
  (no bare sections, dark bands light text, no hollow cards) before restructuring pages.
- Do **not** commit `.next/`, `test-results/`, `.hallmark/`, screenshots, build artifacts or
  large binaries.

### 8.6 Verification discipline before any commit/push
- Do **not** commit with `tsc`, Vitest, Playwright or `npm run build` failing; all postbuild
  guards (`guard-colours`, `guard-surfaces`, `guard-intent`, `guard-copy`, `guard-domain`,
  `guard-claims`, `guard-capabilities`) must pass — `npm run build` runs them.
- Do **not** assume green CI equals working production: after deploy check `/api/health`
  `sourceCommit` equals the deployed SHA; if a deploy job is red, read the failed log
  (`gh run view <id> --log-failed`) and fix the cause — never retry blindly or bypass.
- Do **not** skip the disposable-DB rehearsal for migrations, and do not declare a phase done
  without updating `HANDOVER.md` (revision, scope, evidence, risks, next action; no secrets).

# HotelsVendors — Full Handover & Remaining Blockers

**Date:** 2026-12-31
**Repo:** `git@github.com:Moataz301179/hotels-vendors-platform.git` (branch `main`)
**Live code on production:** `d4725445` (verified via `/api/health`; latest `main` includes the doc-only handover commit `43277f75d` and this file).
**Production URL:** https://www.hotelsvendors.com
**Health check:** `GET /api/health` → `ok: true`, `database: ready`, `authorization: configured`, `sourceCommit`, `releaseId`.

No credentials, tokens, passwords or private keys are copied into this document. Secret values live only in `.env.local` (developer machine), `.env.staging` (staging), and GitHub repository secrets (production). See §3 for every variable name and where it belongs.

---

## 1. What this repository is

HotelsVendors is the Egyptian hospitality procurement network: hotels (buyers), suppliers,
carriers/logistics and independent finance partners working from one accountable procurement
record; plus the HOVIN mobile app (direct iPhone install, no App Store) and the invisible
infrastructure engines (ETA e-invoicing, Authority Matrix, fee engine).

Monorepo layout:

| Path | What lives there |
|---|---|
| `app/(marketing)/` | Public marketing site (home, about, contact, support, investors, solutions ×5, platform, pricing, hovin, hovin/install, catalog, …) |
| `app/(auth)/` | Login / register / forgot-password / verify-email |
| `app/(app)/` | Private workspaces / dashboards — gated in middleware + server RBAC |
| `app/api/` | API routes — new work under `app/api/v1/` and `app/api/v2/`; legacy flat routes deprecated |
| `components/marketing/` | Marketing sections, guards and page components |
| `components/ops/`, `components/v2/`, `components/dashboards/` | Operational primitives and role dashboards |
| `lib/` | Domain libraries: auth/RBAC, tenant, ETA, fintech, factoring, inventory, solver, catalog, ai, … |
| `prisma/` | PostgreSQL schema + **94 migrations** (`prisma/migrations`, lockfile present) |
| `mobile/` | HOVIN Expo app (iOS + Android) |
| `scripts/` | Guards, audits, recovery harness, operational scripts |
| `.github/workflows/` | CI, Browser E2E, Authenticated E2E, Production Deploy, HOVIN Mobile, Recovery Harness |
| `docs/` | ADRs, specs, design contract, this handover |

### Stack / toolchain (verified locally)

| Tool | Version / note |
|---|---|
| Node.js | **v22.23.2** (workflows use Node 20 for mobile, Node 22 for main CI where configured) |
| Python | **3.9.6** (`/usr/bin/python3`) — only helper scripts: `scripts/catalog-images-download.py`, `scripts/patch-entry.py` |
| Next.js | **16.3.1** (App Router, Turbopack dev, `output: 'standalone'`) |
| React | 18.3.1 |
| Styling | Tailwind CSS v4 (`@tailwindcss/postcss`), modules + `app/globals.css`, tokens in `app/palette.css` |
| DB / ORM | PostgreSQL (`provider = "postgresql"`) via Prisma (`@prisma/client ^6.6.0`, `@prisma/adapter-pg`, `@prisma/adapter-better-sqlite3` for local/test) |
| Auth | Clerk (`@clerk/nextjs ^7.9.5`) + custom server-side RBAC (`lib/auth/role-policy.ts`, capability matrix) |
| Motion | framer-motion ^12.40, GSAP, Lenis |
| AI | Vercel AI SDK (`ai ^7`), Ollama (primary), Groq / OpenRouter / xAI fallbacks |
| Queue | BullMQ + Redis (`ioredis`) — Redis is not running locally; harmless ECONNREFUSED noise during local builds |
| Mobile | Expo (see §6) |
| Tests | Vitest (292 files / 1675 tests), Playwright browser + authenticated E2E |

---

## 2. Git, CI and deployment pipeline

### Remote / branch
- `origin` = `git@github.com:Moataz301179/hotels-vendors-platform.git`
- Only `main` is the production branch. Never force-push or reset `main`; use `git revert`.

### GitHub Actions (`.github/workflows/`)

| Workflow | Trigger | What it does |
|---|---|---|
| `ci.yml` | push to main (+ other branches) | `npm ci --legacy-peer-deps`, prisma generate, test DB, `npm test`, lifecycle proof, lint, `npm run build`, package standalone, **smoke-test packaged runtime** (health + key routes + homepage markers + CSS file), upload artifact |
| `browser-e2e.yml` | push | Chromium build, start isolated app on `127.0.0.1:3100`, `npx playwright test` (includes text-overflow gate over public routes) |
| `authenticated-e2e.yml` | push | Seeded auth roles, authenticated Playwright run |
| `deploy-production.yml` | push to main (or manual dispatch) | `require-main-ref` waits for green **build** + **chromium** checks on the same SHA, then `database` (migration confirmation gate `APPLY_AFTER_NEON_BACKUP` / `production_migration_confirmation`), then `deploy` over SSH |
| `hovin-mobile.yml` | manual dispatch | Expo typecheck/config/unit specs/release readiness for `mobile/` |
| `recovery-harness.yml` | schedule + workflow_run | Recovery/acceptance harness |

### Deploy details (`deploy-production.yml`)
- Requires green CI `build` + Browser E2E `chromium` check on the exact SHA (red CI = no deploy).
- Secrets used (values in GitHub → Settings → Secrets):
  `PRODUCTION_DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (must be `pk_live_*`), `CLERK_SECRET_KEY` (must be `sk_live_*`), `ETA_API_URL`, `ETA_IDENTITY_URL`, `ETA_CLIENT_ID`, `ETA_CLIENT_SECRET`, `ETA_CALLBACK_API_KEY`, `ETA_REGISTRATION_NUMBER`, `ETA_ENVIRONMENT`, `ETA_SUBMISSION_ENABLED`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `XAI_API_KEY`, `OLLAMA_API_KEY`, `OLLAMA_URL`, `OLLAMA_MODEL`, `ANA_WHATSAPP_NUMBER`, `VPS_SSH_KEY`, `VPS_HOST`, `VPS_USER`, `VPS_SSH_HOST_KEY`.
- SSH: ed25519 key written from `VPS_SSH_KEY`; `known_hosts` from `VPS_SSH_HOST_KEY` (no `ssh-keyscan`); transport pinned `AddressFamily inet` (IPv6 unreachable on host).

### VPS / PM2 / Nginx (production)
- **VPS user/host:** `VPS_USER@VPS_HOST` — only in GitHub secrets; no root password is stored in this repo. The `deploy` user must be able to run `nginx -T` and `pm2`.
- **Release root:** `/var/www/hv-releases/github-<SHA>` (immutable per-SHA directory). Same SHA cannot be activated twice.
- **Runtime env:** written per release as `<release>/.runtime-env` (mode 600) from GitHub secrets during the workflow; not committed.
- **PM2 production app:** name **`hotels-vendors-production`**, started from the release's protected start script with `PORT=3008 NODE_ENV=production` (bash interpreter), `pm2 save`. Nginx proxies `www.hotelsvendors.com` → port 3008.
- **Nginx topology** is verified by the workflow (`nginx -T`) and CSP is reconciled by `scripts/reconcile-nginx-csp.mjs` (CSP headers live in nginx config on the VPS, not in this repo).
- **Legacy / stale config:** root `ecosystem.config.js` still names app `hotels-vendors`, cwd `/var/www/hv-deploy`, port 3000 — this is **not** what the workflow deploys; treat it as legacy (do not run it on the VPS).
- Rollback: do **not** reset main; push a `git revert` of the bad SHA (auto-deploy fires again), or on the VPS re-activate a previous immutable release + `pm2 reload` as the workflow's restore path does.

---

## 3. Environment files and secret ownership

### Files present locally
| File | Purpose | Variables (names only) |
|---|---|---|
| `.env.example` | documented template | `DATABASE_URL`, `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `SGAI_API_KEY`, `OLLAMA_API_KEY`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_HOVIN_API_ORIGIN`, `EXPO_PUBLIC_HOVIN_VISUAL_REVIEW`, `EXPO_TOKEN`, `NEXT_PUBLIC_IOS_DOWNLOAD_URL`, `NEXT_PUBLIC_ANDROID_DOWNLOAD_URL`, `HV_FUNDER_*` (providers, Oliv display name/referral-only/API key/webhook secret/base URL/path/capabilities), `ASC_APP_ID`, `APPLE_ID`, `APPLE_TEAM_ID`, `WHATSAPP_PROVIDER`, `WHATSAPP_BEARER_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `TWILIO_*`, `OTP_PROVIDER`, `ANA_WHATSAPP_NUMBER` |
| `.env.local` | developer machine only | `ANTHROPIC_BASE_URL`, `ANTHROPIC_MODEL`, `ANTHROPIC_FOSSIL_BACKUP`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, fallback redirects, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (**pk_test_…** test key — value in file), `CLERK_SECRET_KEY`, `DATABASE_URL`, `NEXT_PUBLIC_HOVIN_LOCAL_PREVIEW`, `HV_DEV_SIGNIN_ENABLED`, `HV_DEV_SIGNIN_KEY`, `OLLAMA_API_KEY` |
| `.env.staging` | staging | `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, Clerk URL vars, `SESSION_SECRET`, `HOVIN_STAGING`, `REDIS_URL`, `HV_ALLOW_TEST_KEYS` |

Rules: `.env*` files are never committed. Production env is assembled only inside `deploy-production.yml` from GitHub secrets and scp'd to the VPS as `/tmp/hv-runtime-<SHA>.env`.

### Clerk
- **Publishable key:** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (web) and `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` (mobile). Local `.env.local` holds a **test** key (`pk_test_…`); the deploy workflow refuses to deploy unless the GitHub secret holds a **live** publishable key (`pk_live_…`) and a live secret key (`sk_live_…`).
- Redirect URLs: `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL`.
- Role binding is written into Clerk `unsafeMetadata` at signup (`ActorSignup`); platform roles: web `HOTEL, SUPPLIER, SHIPPING, FACTORING, ADMIN`; HOVIN `HOTEL, SUPPLIER, ADMIN`.

### Neon / Postgres
- `DATABASE_URL` locally; `PRODUCTION_DATABASE_URL` + `DATABASE_URL` in production deploy secrets; `.neon.tech` referenced in deploy workflow and migration gate.
- Recorded authoritative Neon project (from `CODEX-FINAL-HANDOVER.md`, 2026-10-29): org **Hotelsvendors-B2B**, project **HotelsVendors** (`wild-glade-15493181`), production branch **br-green-block-b5wfx1ft**. Do not assume other signed-in Neon orgs are targets.
- Schema: `prisma/schema.prisma` (PostgreSQL), migrations under `prisma/migrations/` (94), `prisma migrate` is the migration path (production migrations gated by confirmation inputs in the deploy workflow; never `prisma db push` to production).

### Other service keys
- ETA e-invoicing: `ETA_*` (sandbox/preprod vs production via `ETA_ENVIRONMENT`; submission disabled unless `ETA_SUBMISSION_ENABLED=true`). Signer gateway script: `scripts/eta-signer-gateway.ts`.
- WhatsApp/OTP: Twilio / Meta env vars; Ana wa.me redirect route `/whatsapp` uses `ANA_WHATSAPP_NUMBER` (launcher renders only when a valid Egyptian number is configured).
- AI chain: Ollama primary (`OLLAMA_URL`, `OLLAMA_MODEL`, `OLLAMA_API_KEY`), Groq → OpenRouter → xAI fallbacks.
- Funders: `HV_FUNDER_OLIV_*` (referral-only integration, not a live lending connection); `HV_FUNDER_PROVIDERS`.

---

## 4. Roles, users, dashboards

### Roles and capability matrix
- `lib/auth/role-policy.ts`: `HOTELSVENDORS_PLATFORM_ROLES = ["HOTEL","SUPPLIER","SHIPPING","FACTORING","ADMIN"]`; `HOVIN_PLATFORM_ROLES = ["HOTEL","SUPPLIER","ADMIN"]`.
- Capability matrix: guarded by `guard-capabilities.mjs` — **web 5 roles, HOVIN 3 roles, 34 capabilities with en+ar labels**; mobile i18n must match the matrix.
- Authorization is **server-side only** (`requirePermission` / `requireActorRole` / middleware edge guard); no client-side role switching (localStorage role-context is removed/deprecated).
- Tenant isolation: every user belongs to a `TenantId`; all queries tenant-scoped via `lib/tenant/scope.ts` (Platform Admin exception only with `admin:manage_tenants`).
- Authority Matrix: DB-driven (`AuthorityRule`), evaluation in `lib/auth/authority-matrix.ts`; admin override requires dual authorization + 20+ char reason + escalated alert.
- Payment guarantee gate: no `CONFIRMED`/`IN_TRANSIT`/`DELIVERED` transition without `order.paymentGuaranteed = true`.

### Workspaces in `app/(app)/`
`account`, `activity`, `admin` (`/admin`, `/admin/catalog`, `/admin/suppliers`, `?mode=operations`, `?mode=register`), `ai-wizard`, `audit`, `carrier`, `cashflow`, `connections`, `dashboard`, `demand-aggregation`, `eta-compliance`, `funding` (+ `/funding/network`), `hotel/integration`, `intelligence`, `invoices`, `onboarding`, `orders`, `payables`, `po-journey`, `properties`, `security`, `solver`, `suppliers`, `workspace`; plus `notifications`, `sign-in`, `sign-up`, `supplier-fee-documents` at app root and `/whatsapp` redirect.

### Role navigation
`lib/dashboard/role-navigation.ts` drives sidebar by role; e.g. HOTEL/ADMIN see `/solver` ("Solver decisions"); admin sees `/admin?mode=operations`, `/admin`, `/admin?mode=register`, `/audit`, `/funding/network`.

### Registration / signup flows
- `/register` → role picker (image-led cards) → `/hotels/signup` or `/suppliers/signup`; `/register?type=hotel|supplier` redirects straight to the role signup.
- Carriers and funders join only through controlled onboarding (`/contact`), no self-serve signup.
- Post-auth completion: `/auth/complete` (no post-auth workspace picker; legacy `?choose=1` redirects there).

---

## 5. Solver — what is built and what is limited

Sources: `docs/solver/SOLVER-DECISION-DASHBOARD.md`, `docs/adr/0002-procurement-decision-plane.md`.

### Built
- `/solver` page: read-only decision dashboard for `HOTEL`/`ADMIN` (`requireActorRole(["HOTEL","ADMIN"])` + `order:read` + property scope), with briefs panel.
- Read-only brief APIs: `/api/v2/intelligence/solver`, `/suppliers`, `/budget` (tenant + property scoped).
- Requirement plan preview (computed, 7-day window): product/date requirement rows grouped by property with estimated planned spend, budget coverage, service impact, expandable evidence list; recomputed on read, **not stored**.
- Homepage "solver" section (`components/marketing/home-solver-motion.tsx` + `solver-demo-run.ts`): interactive demo on a **recorded run** — quantity steppers, budget cap, stock minimum, delivery window; recorded unit prices and supplier awards stay unchanged; no live engine claim, no savings claim.

### Explicitly not implemented (blockers)
- **L0–L3 decision hierarchy:** all levels marked `not_implemented` — no `ProcurementPlanDirective` / weekly schedule / execution-line models, no `lib/planning`, no `planning:*` permissions (`planning:propose`, `planning:verify`, `planning:approve_directive`, `planning:approve_schedule`, `planning:supervise`).
- No persisted weekly category schedule (L2) or SKU/batch execution lines with GRN/expiry/ledger match (L3).
- No independent auditor agent verdicts (`VERIFIED | FLAGGED | REJECTED`), no hash-chained child-artifact inheritance — ADR-0002 is **Proposed, pending owner approval**; no runtime behaviour authorized.
- Requirement calculator output is planning preview only; it is not finance-approved and never disburses.
- Scope edge: `HOTEL` with no property binding must be multi-property role (`OWNER`, `REGIONAL_GM`) else `403 SOLVER_PROPERTY_SCOPE_REQUIRED`; other roles `403 SOLVER_ROLE_REQUIRED`.

---

## 6. HOVIN

### Web pages
- `/hovin` — hero (taupe stage: HOVIN white logo on black box + real iPhone captures in device frames), **Smart layer** (six real app screens in app order: Catalogue → Orders → Hotel home → Receive → Supplier → Role scope, with record chip, callouts, autoplay/pause/step rail), **Tour** (charcoal stage + sideways scroll-snap rail of six screens), **Install** band (QR code → `/hovin/install`, 3-step compact rows), **Close** band.
- `/hovin/install` — install guide with QR + steps.
- Homepage HOVIN section (`components/marketing/home-hovin.tsx`) — real app captures in `ApplePhone` frames (4 screens, record chip, 01/04 counter, arrows, auto-advance).

### Assets
- Real captures: `public/brand/hovin/screens/{hotel-home,receive,orders,catalog,supplier-home,account}.jpg` (600×1304).
- Brand: `public/brand/hovin/hovin-logo.png` (white wordmark, 900×276), `wordmark-ivory.png`, `wordmark-purple.png`, `app-icon-*.png`; `public/brand/hovin/screens` used on web only.
- QR: generated client-side by `qrcode` from `https://www.hotelsvendors.com/hovin/install` (`components/marketing/hovin-install-qr.tsx`); canvas fill uses literal hex (`#111111`/`#F2EEE8`) because `qrcode` rejects CSS vars.

### Mobile app (`mobile/`) — Expo
- `mobile/app.json`: name **HOVIN**, slug **hotelsvendorsmobileapp**, scheme **hovin**, version 1.0.0, iOS buildNumber / Android versionCode 28, **Expo owner `hotelsvendorsmobileapp`** (Expo account/organisation).
- `mobile/eas.json`: CLI `>= 16.0.0`, `appVersionSource: remote`, build profiles `development` (development client, internal, iOS simulator, Android apk), `preview`, `production`.
- Env for mobile: `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_HOVIN_API_ORIGIN`, `EXPO_PUBLIC_HOVIN_VISUAL_REVIEW`, `EXPO_TOKEN` (CI secret), optional `NEXT_PUBLIC_IOS_DOWNLOAD_URL` / `NEXT_PUBLIC_ANDROID_DOWNLOAD_URL`, `ASC_APP_ID`, `APPLE_ID`, `APPLE_TEAM_ID` for store submissions.
- Workflow `hovin-mobile.yml` (manual dispatch): typecheck, Expo config resolution, unit specs, release readiness (warn-only until EAS project id is set; fails closed once EAS project id is configured).
- HOVIN backend API is the same Next app (`/api/v2/...`); `EXPO_PUBLIC_HOVIN_API_ORIGIN` points the app at the API origin. Mobile role gate: HOVIN allows `HOTEL`, `SUPPLIER`, `ADMIN`; other roles rejected `HOVIN_ROLE_NOT_ALLOWED`.
- Recorded log (§ from AGENTS/CODEX): HOVIN/receiving variance acceptance by hotel OWNER/REGIONAL_GM/GM/FINANCIAL_CONTROLLER via `POST /api/v2/grn/[grnId]/variance`; migration `20261029131500_add_grn_variance_acceptance`.

---

## 7. Gates & verification commands

### Build-time gates
- `npm run build` = `prisma generate && node scripts/guard-public-pages.mjs && next build`.
- `postbuild` (all run after build, fail the build on violation):
  1. `guard-colours.mjs --built .next` — palette lock: only `app/palette.css` holds colour literals; 19 homepage surfaces read colours only from tokens; token fingerprint printed. Includes `--pal-sage: #90D5FF`, `--status-ready: #6E8A5E`, `--hovin-brand: #7A4E9C` and social-brand tokens.
  2. `guard-surfaces.mjs` — DESIGN-CONTRACT ops primitives (`components/ops/primitives.tsx`), design-gate allowlist ratchet.
  3. `guard-intent.mjs` — intent gate.
  4. `guard-copy.mjs` — copy gate (we-as-subject / our-as-subject / solution-ese / internal vocabulary; baseline `copy-gate.baseline.json` ratchet, 7 allowed).
  5. `guard-domain.mjs` — domain gate (20 sector factors).
  6. `guard-claims.mjs` — claims gate (2.0% supplier fee, 0% hotel, no reserve, no unqualified 48h, no withdrawn premises).
  7. `guard-capabilities.mjs` — capability matrix (web 5 roles, HOVIN 3 roles, 34 capabilities en+ar, mobile i18n).
- `guard-public-pages.mjs` (now part of `build`): composition gate — every public `<section>` grounded (no bare sections), dark bands set light text, editorial routes carry imagery, no tall hollow cards.
- Tests: `npm test` (Vitest), `npm run test:browser` (Playwright), `npm run test:browser:auth` (authenticated), `npm run test:solver`, `npm run test:integration` (`HV_RUN_DB_INTEGRATION=1`), `npm run test:recovery`.
- Live audits (need dev server on `:3000`): `node scripts/audit-contrast.mjs http://localhost:3000 [routes…]` (text contrast vs effective background) and `node scripts/audit-bands.mjs http://localhost:3000 [routes…]` (no consecutive same-ground sections).
- Visual taste/finish skill gate: Hallmark `sloplint` (`.hallmark/` folder is local, git-ignored).

### Local dev commands
```bash
npm ci --legacy-peer-deps
npm run dev        # http://localhost:3000
npm run build && npm run start
npx tsc --noEmit
node scripts/audit-contrast.mjs http://localhost:3000 /about /
node scripts/audit-bands.mjs http://localhost:3000 / /about /contact /hovin
```
Note: `.next` image optimizer caches by URL — if a `public/*` image is replaced, give it a new filename (as was done for `/about-hero-procurement.webp`).

---

## 8. Remaining blockers / open items (prioritized)

1. **Solver / Decision Plane (ADR-0002 not implemented)** — L0–L3 persistence, `lib/planning`, planning permissions, auditor agent, directive approval flow, weekly schedule + SKU/batch execution lines; homepage solver is a recorded-run demo, `/solver` is read-only preview. Requires owner approval of ADR-0002 before schema/runtime work.
2. **Remaining gaps from ADR-0002 gap modules** — read-only stubs must stay read-only until explicitly authorized (no schema/persistence/migrations).
3. **VPS / secrets / access** — all production credentials live in GitHub repository secrets only; manual SSH root access, Neon console access and Clerk dashboard access are owner-held. If a secret needs rotation, rotate in the provider then update the GitHub secret; never commit.
4. **Env mismatch** — local `.env.local` has a Clerk **test** publishable key and dev-only vars; production deploy requires `pk_live_*` / `sk_live_*` in GitHub secrets. Staging values live in `.env.staging`.
5. **Legacy config drift** — `ecosystem.config.js` at repo root is stale (port 3000 `/var/www/hv-deploy`); production runs `hotels-vendors-production` on port 3008 from `/var/www/hv-releases/github-<SHA>`. Do not use the root file on the VPS; either update or delete it in a future cleanup.
6. **Redis / BullMQ queues** — local dev has no Redis (`ECONNREFUSED 6379` noise during build/static generation is expected); queue-dependent features need Redis configured in the deployment env.
7. **Payments / factoring / ETA** — ETA submission runs only when `ETA_SUBMISSION_ENABLED=true` with valid credentials; funder integration is referral-only (Oliv) — no registered institutional lending connection; carrier portal is scheduled/pickup workflow only (no live courier booking, no telematics).
8. **Mobile / EAS** — Expo project id not yet set for release readiness (warn-only today); `EXPO_TOKEN` must be set; iOS/Android store credentials (`ASC_APP_ID`, `APPLE_ID`, `APPLE_TEAM_ID`) are placeholders until the owner supplies them.
9. **Remaining content/design open items** — catalogue pages were intentionally left untouched; any further visual feedback on marketing pages should be confirmed before changing colour tokens (palette is guarded).
10. **Migrations** — production migrations gated by confirmation inputs in `deploy-production.yml`; always run against a Neon branch rehearsal first (backup + `prisma migrate deploy`); never `prisma db push` on production.

---

## 9. Key source files reference

- Palette: `app/palette.css`; globals: `app/globals.css`; design system: `DESIGN.md`; ops contract: `docs/DESIGN-CONTRACT.md`; ADRs: `docs/adr/0001…`, `docs/adr/0002…`.
- Guards/audits: `scripts/guard-*.mjs`, `scripts/audit-contrast.mjs`, `scripts/audit-bands.mjs`.
- Deploy: `.github/workflows/deploy-production.yml`, `ecosystem.config.js` (legacy), `deploy/pm2/start-protected.sh`, `scripts/reconcile-nginx-csp.mjs`, `scripts/recovery/verify-production-pm2-state.mjs`.
- Roles: `lib/auth/role-policy.ts`, `lib/auth/authority-matrix.ts`, `lib/tenant/scope.ts`, `lib/dashboard/role-navigation.ts`.
- HOVIN: `app/(marketing)/hovin/{page.tsx,install/page.tsx}`, `components/marketing/hovin-*.tsx`, `components/marketing/home-hovin.tsx`, `mobile/app.json`, `mobile/eas.json`.
- Solver: `app/(app)/solver/`, `components/solver-dashboard/`, `lib/solver-dashboard/`, `lib/procurement/solver/`, `components/marketing/solver-demo-run.ts`, `docs/solver/SOLVER-DECISION-DASHBOARD.md`.

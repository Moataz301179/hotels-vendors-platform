# P0 — Production authentication root cause (verified 2026-11-08)

**Status:** ROOT CAUSE REPRODUCED · code-side fix implemented locally · **not deployed**
**Method:** read-only production inspection (PM2 env, Clerk API, production Neon) + source audit.
No secret value is recorded here; no production record was mutated.

## 1. Production identity

| Item | Value | Evidence |
|---|---|---|
| PM2 process | `hotels-vendors-production`, online, PORT 3008 | `sudo -n pm2 ls` |
| Live release | `github-38a510f6cb4283c39bedae94b71ad66f92a4c2b8` | `pm2 env 0` → `HV_SOURCE_SHA` / `HV_RELEASE_ID` |
| `/api/health` | `ok:true`, `database:ready`, `sourceCommit:38a510f6…` | `curl https://hotelsvendors.com/api/health` |
| Nginx | one server block, `server_name hotelsvendors.com www.hotelsvendors.com`, `proxy_pass http://nextjs` | `/etc/nginx/sites-enabled/hotelsvendors.com` |
| Apex vs www | **identical** — both returned the same 78,648-byte HTML, same `<h1>` | `curl` body diff |
| main HEAD | `565c65a4` — 9 commits ahead of the deployed SHA, but `git diff 38a510f6 565c65a4 -- app components lib` is **empty** (docs-only commits) | `git diff --stat` |
| Local branch | `feat/hovin-mobile-execution` @ `1fc90003` (7 commits not on main: HOVIN mobile + marketplace images) | `git log` |

**Finding:** the "apex and www serve different homepages" hypothesis is **not reproduced**. Both hosts serve the same release. Production is not behind on application code relative to `main`.

## 2. Clerk instance topology (four instances)

| Environment | Clerk frontend API | Instance |
|---|---|---|
| Production | `clerk.hotelsvendors.com` | production, `pk_live_…` |
| Local dev (`.env.local`) | `probable-locust-9748.clerk.accounts.dev` | development, `pk_test_…` |
| E2E session states (`.auth/*.json`) | captured against instance `ifoEStna` | **different from local dev** |
| Staging (historical) | `united-treefrog-223.clerk.accounts.dev` | superseded |

**Finding:** the authenticated E2E suite cannot run — `.auth/*.json` were captured against
`ifoEStna` while the repository's `.env.local` now points at `probable-locust-9748`. Loading
`/dashboard` with those states redirects to `/login`. This is the same class of fault already
documented in `docs/hovin/E-run-report.md` ("Wrong Clerk instance … `401 jwk-kid-mismatch`").

## 3. Production Clerk configuration

Read from the public environment endpoint and the production PM2 environment:

| Setting | Value |
|---|---|
| `instance_environment_type` | `production` |
| `single_session_mode` | **`true`** — one active session per user |
| `organization_settings.enabled` | **`false`** — Clerk Organizations disabled |
| `username` | required |
| `email_address` | required, verified at sign-up |
| `captcha_provider` | turnstile (smart) |
| `after_sign_in_url` | `https://hotelsvendors.com` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | `/dashboard` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` / `SIGN_UP_URL` | `/login` / `/register` |
| `CLERK_REDIRECT_URL` | `https://hotelsvendors.com/sso-callback` — **route does not exist** |

## 4. The failure, reproduced

Production Clerk has **7** user identities; the production database has **20** user rows.
Matching them exactly (Clerk `unsafe_metadata.platformRole` is not authoritative; the DB
`platformRole` is):

| Clerk identity (redacted) | DB state | Result |
|---|---|---|
| `moz***t@gmail.com` | `PENDING_VERIFICATION` | **login loop** |
| `moh***n@gmail.com` | `PENDING_VERIFICATION` | **login loop** |
| `hot***s@gmail.com` | Clerk subject mismatch | **login loop** |
| `moa***o@hotelsvendors.com` | Clerk subject mismatch | **login loop** |
| `moz***w@gmail.com` | ACTIVE / HOTEL | OK |
| `hot***e@gmail.com` | ACTIVE / HOTEL | OK |
| `bus***n@gmail.com` | ACTIVE / HOTEL | OK |

**4 of 7 production identities cannot reach a workspace.**

Additionally **13 database users have no Clerk identity at all**, including:

- the only `ADMIN` account (`pss***a@gmail.com`)
- the `SHIPPING` account (`moz***t@gmail.com`)
- the `supplier@` / `reem@` organization accounts
- every `@test.hotelsvendors.com` role account (hotel, supplier, factoring, admin)

So the carrier, funder and administrator workspaces have **no signable production account**.

### Why it loops

`lib/v2-auth.ts` → `getActorInternal()` returns `null` when:

1. `user.status !== "ACTIVE"` (covers both `PENDING_VERIFICATION` rows), or
2. `user.clerkUserId && user.clerkUserId !== userId` (the two subject-mismatch rows).

`/auth/continue` then ran `redirect("/login")` unconditionally. The user had **already signed
in successfully**, so they were returned to the sign-in screen with no explanation — the exact
symptom reported as "authentication is not working correctly".

## 5. Code-side fix implemented (local, not deployed)

| Change | File | Effect |
|---|---|---|
| Completion handoff distinguishes "not signed in" from "signed in but unprovisioned" | `app/(auth)/auth/continue/page.tsx` | signed-in-but-unresolved now lands on an explicit state page instead of looping |
| New explicit terminal state page | `app/(auth)/auth/unlinked/page.tsx` | explains the three legitimate routes; offers sign-out; never provisions or rebinds |
| New compatibility route for the configured redirect | `app/(app)…` → `app/(auth)/sso-callback/page.tsx` | `CLERK_REDIRECT_URL` now resolves instead of 404ing |
| Edge routing acknowledges both paths | `proxy.ts` | Clerk context is established on both |

**Deliberately NOT done:** auto-rebinding a mismatched `clerkUserId`. A row whose stored
subject does not match the session is a provisioning fault; silently re-binding it would let
any verified email claim an existing elevated account. The correct fix is an administrator
provisioning action, not application code.

## 6. Remaining production work (requires owner / operator action)

1. **Provision the missing identities** in the production Clerk instance and bind them to the
   existing DB rows (or set the rows `ACTIVE` where the account is genuinely approved).
2. **Re-bind the two subject-mismatched rows** through a governed admin action.
3. **Create carrier / funder / administrator identities** — none can sign in today.
4. **Re-capture `.auth/*.json` against `probable-locust-9748`** so the authenticated E2E suite
   can run again.
5. **Decide on `single_session_mode`** — it is currently `true`, which invalidates other
   sessions on each sign-in and works against multi-device operators.
6. **Correct or remove `CLERK_REDIRECT_URL`** now that `/sso-callback` exists.

## 7. Verification status

| Check | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** |
| `npx vitest run` (P0 suite) | **715 passed / 8 failed** — 7 failures are in `tests/p0/firecrawl-catalog-import.spec.ts` and come from another session's uncommitted `lib/catalog/raw-dock.ts` work, not this change; 1 sparkline assertion was updated with the dashboard rewrite and now passes |
| Targeted auth/shell tests | **30/30 passed** |
| Production build | see run log |
| Rendered browser verification | **not performed** — the only valid local Clerk sessions are expired and production credentials were not available |

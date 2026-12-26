# Codex ASTRA 6.3 — Investigation Access Request & Provisioning Pack

**Date:** 2026-12-25
**Purpose:** Minimum access and evidence needed by **Codex ASTRA 6.3** to investigate:
1. Clerk authentication and session logs
2. Application user provisioning and organization/tenant assignments
3. Production API errors and deployment configuration
4. Failed onboarding and dashboard redirects

**Security rule:** Grant **least privilege, read-only, time-boxed, revocable** access. Never paste secret keys, passwords, tokens, database URLs, or PII into chat or repository files. Store credentials only in an approved secret manager or the owner's local environment; redact evidence before sharing. No production writes/config changes are authorized by this request.

---

## 1. Current access already available (owner's Mac / local session)

| Capability | Status | Notes for ASTRA |
|---|---|---|
| Canonical workspace `/Users/Moatazi/hotels-vendors-new` | Available to owner/OpenCode locally; **not available to Codex ASTRA cloud** | Use the sanitized workspace archive or owner-approved repo push (`docs/release-readiness/ASTRA-6.3-HANDOVER-PACK-2026-12-25.md`). |
| Clerk CLI session (`clerk whoami`) | Owner account `hotelsvendors@gmail.com`; linked app `HOTELSVENDORS` (`app_3JvrY8YMeb59ihYiANCesQ8p3kZ`) | Local only; ASTRA cloud does **not** inherit this CLI session. Production config already inspected read-only; sessions/users can be exported by owner or via granted access. |
| GitHub CLI (`gh auth status`) | Owner account `Moataz301179`, scopes `gist`, `read:org`, `repo`, `workflow` | Local only. ASTRA cloud needs its own read-only GitHub access or owner-exported workflow logs. |
| Production health endpoint | Reachable from owner Mac: `https://hotelsvendors.com/api/health` and `https://www.hotelsvendors.com/api/health` → `ok:true`, `database:"ready"`, `authorization:"configured"`, `sourceCommit/releaseId:"github-47140dcbfd1ca0d63dd5216741195ca2021c01a7"` | Read-only public endpoint; ASTRA cloud needs outbound HTTPS to the production domain. |
| Production DB / VPS / Sentry secrets | Not available in local `.env.local` (only names checked; `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `VPS_HOST`, `VPS_USER`, `NEON_API_KEY` absent) | Must be owner-provisioned (see §2–§5). |

**Clerk production instance:** `HOTELSVENDORS` → production `ins_3KKUPsCmYzXdeALCABgRxRPNBHS` (`clerk.hotelsvendors.com`, ~25 users); development `ins_3JvrYAeTnQDVGhsrkeIE8qXYmT4` (`probable-locust-9748.clerk.accounts.dev`, ~28 test users). `HOVIN Preview` (`app_3NkfAaBmQu2ThX9KiyHqynDs8Dr`) is unconfigured/empty and **not** the canonical HOVIN app.

---

## 2. Required access for investigation

### A. Clerk authentication and session logs

**Needed from owner — choose one least-privilege path:**

1. **Preferred (no sharing of production secret keys): owner-run read-only exports.**
   - Export Clerk Dashboard → `HOTELSVENDORS` → production → **Logs** filtered by incident time window (sign-in / session / failed attempts; redact raw tokens and full IPs if policy requires).
   - Export user/session/admin data via the authenticated local Clerk CLI into redacted JSON/CSV:
     ```bash
     # Run on owner Mac, output redacted/minimized; do not print secret keys.
     clerk users list --instance ins_3KKUPsCmYzXdeALCABgRxRPNBHS --limit 100 > /tmp/clerk-users-prod.json
     clerk api --instance ins_3KKUPsCmYzXdeALCABgRxRPNBHS /sessions > /tmp/clerk-sessions-prod.json
     clerk api --instance ins_3KKUPsCmYzXdeALCABgRxRPNBHS /organization_memberships > /tmp/clerk-org-memberships-prod.json 2>/dev/null || true
     ```
     (`clerk api` endpoint availability should be verified with `clerk api ls`; session list endpoint `/sessions` exists. For Dashboard logs not exposed by CLI, owner downloads/redacts from Clerk Dashboard.)
   - Provide redacted outputs with: user id, email (or masked email + last 4), created/updated timestamps, last sign-in, external accounts/providers, session id/status/created/expire/last active, failed sign-in error codes/messages, relevant Clerk log entries for the failing user/time. Do not include secret keys, session JWTs, passwords, OTP codes, or raw cookies.
2. **If direct access is required:** temporary Clerk Dashboard member access with read-only/least role (owner-controlled, time-boxed, revocable), or an approved temporary non-production/test export. **Avoid sharing production `CLERK_SECRET_KEY` with cloud ASTRA** — Clerk Backend API keys are highly privileged (can mutate users/sessions).
3. For mobile auth specifically: confirm the failing build's publishable key host (should be `clerk.hotelsvendors.com`), the failing sign-in method (email / Google / Apple / email code), exact error shown in app and Clerk Dashboard logs, device model/iOS build, timestamp UTC.

**Investigation questions to answer with this data:**
- Did a Clerk session get created? If not, which sign-in step/provider failed (email, password, email code, Google, Apple)?
- Does the Clerk user exist and is email verified? Which external accounts are linked?
- Is the failure specific to native iOS (`com.hotelsvendors.hovin`) vs web (`clerk.hotelsvendors.web`)?
- Are there redirect/allowlist/origin errors on `clerk.hotelsvendors.com`?

---

### B. Application user provisioning and organization/tenant assignments

**Current architecture:** HV/HOVIN authorization reads `User` rows bound by `clerkUserId`/email in PostgreSQL; tenant/property roles use app `Tenant`, `Hotel`, `Supplier`, `Role`, `RolePermission`, `Permission` — not Clerk Organizations. Clerk Organization data is useful only to compare/investigate if Clerk orgs were used/invited.

**Needed from owner — read-only database access OR owner-run exports:**

- **Preferred:** a **read-only PostgreSQL role** (or read-only Neon branch/replica) with `SELECT` only on the required tables, time-boxed and revocable; network access restricted to ASTRA/owner IP; connection string delivered via secret manager, never chat.
- If read-only role is not feasible: owner runs the following **read-only** queries and provides redacted results:
  ```sql
  -- Users and app-level tenancy/roles for the failing account(s)
  SELECT u.id, u.email, u."clerkUserId", u."platformRole", u.role, u.status,
         u."emailVerifiedAt", u."tenantId", u."hotelId", u."supplierId",
         u."departmentId", u."factoringCompanyId", u."deletedAt", u."createdAt", u."lastActive"
  FROM "User" u
  WHERE lower(u.email) = lower('REPLACE_WITH_USER_EMAIL');

  SELECT t.id, t.name, t.slug, t.type, t.status, t."verificationStatus", t."deletedAt"
  FROM "Tenant" t
  WHERE t.id = 'REPLACE_WITH_TENANT_ID';

  SELECT r.id AS role_id, r.name AS role_name, p.code AS permission_code
  FROM "Role" r
  LEFT JOIN "RolePermission" rp ON rp."roleId" = r.id
  LEFT JOIN "Permission" p ON p.id = rp."permissionId"
  WHERE r.id = 'REPLACE_WITH_ROLE_ID';

  -- Tenant/property/supplier integrity for the user
  SELECT id, name, "tenantId", status FROM "Hotel" WHERE id = 'REPLACE_WITH_HOTEL_ID';
  SELECT id, name, "tenantId", status, "isVerified" FROM "Supplier" WHERE id = 'REPLACE_WITH_SUPPLIER_ID';

  -- Recent audit activity for that user/tenant (if needed; redact before sharing)
  SELECT id, "actorId", "actorRole", "entityName", "entityId", "actionType", "createdAt"
  FROM "AuditLog"
  WHERE "actorId" = 'REPLACE_WITH_USER_ID'
  ORDER BY "createdAt" DESC LIMIT 50;
  ```
- **Exports needed:** app users vs Clerk users comparison (missing `clerkUserId`, mismatched email, duplicate email, status PENDING_VERIFICATION/SUSPENDED, missing tenant/hotel/supplier role binding, cross-tenant mismatch), plus any Clerk organization memberships if present.
- **Do not grant write access** to production DB for this investigation. No `UPDATE`/`DELETE`/migration.

**Investigation questions:**
- Does the failing login's Clerk subject match an active `User` row? Is `clerkUserId` bound, or is it null/legacy email-match?
- Is the user `ACTIVE`, verified, non-deleted, with correct `tenantId`/`hotelId`/`supplierId` and role permissions?
- Does `getActor()` return null/redirect due to tenant status (`ACTIVE` + `VERIFIED`), tax verification, onboarding pending state, or duplicate identity conflict?
- Is onboarding provisioning failing at `/auth/continue` or `/api/v2/onboarding` because of role/tenant/policy trigger or missing department/policy?

---

### C. Production API errors and deployment configuration

**Needed from owner:**
1. **GitHub Actions / deployment config:**
   - ASTRA cloud: read-only GitHub repository access (fine-grained token: `Contents: read`, `Actions: read`, `Deployments: read`, `Environments: read`; or a short-lived owner-approved clone/archive). Current local `gh` login is owner-only and not available to cloud ASTRA.
   - Owner-exported workflow run logs for the relevant production deploy/recovery runs (run id, SHA, job logs; redact secrets — GitHub masks secrets in logs).
   - Non-secret deployment inventory: GitHub `production` environment variable names/values (`ETA_ENVIRONMENT`, `ETA_SUBMISSION_ENABLED`, model names, etc.) and secret **names only** (not values); VPS hostname/user (public/connection metadata) if needed; production release SHA check via `/api/health` (currently `47140dcbfd1ca0d63dd5216741195ca2021c01a7`).
   - Workflow definition is in repo: `.github/workflows/deploy-production.yml`; production env contract requires Neon host `.neon.tech` + `sslmode=verify-full`, live Clerk keys, VPS SSH secrets, `APPLY_AFTER_NEON_BACKUP`.
2. **Production logs / error reporting:**
   - **Sentry (currently no DSN in local env):** owner provides read-only Sentry project access/invite or exports issues/events for the incident window; project org/region. Do not paste Sentry auth tokens.
   - **VPS / PM2 / Nginx logs:** owner either grants a temporary read-only SSH user (no sudo/deploy rights) or runs read-only diagnostic commands and shares output:
     ```bash
     pm2 list
     pm2 logs hotels-vendors-production --lines 500 --nostream
     journalctl -u nginx --since '2026-12-25 00:00' --no-pager | tail -500
     # release/runtime identity (do not print env secrets)
     curl -fsS https://www.hotelsvendors.com/api/health
     ```
   - If API errors are client-visible, owner provides failing request: URL, method, timestamp UTC, HTTP status, response body/error code (redacted), request id/trace id if present, user role/tenant.
3. **Runtime env/config names (not values):** list of keys present on VPS/GitHub `production` (e.g., `DATABASE_URL`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `ETA_*`, `SENTRY_DSN`, `REDIS_URL`) and whether configured; never values.

**Investigation questions:**
- Is the production release healthy and on expected SHA? Any recent deploy/migration/regression in logs?
- Are API errors 401/403/404/409/5xx? Correlate with Clerk session and DB user state.
- Is Sentry capturing errors (DSN configured? alert routing)?
- Are ETA/queue/Redis/DB healthy and migrations aligned (`_prisma_migrations` read-only count)?

---

### D. Failed onboarding and dashboard redirects

**Needed from owner / reporter:**
1. **Reproduction details (no secrets):**
   - exact account email (or user id; masked if sharing broadly), UTC timestamp, browser/device/OS, whether this was web or HOVIN mobile.
   - exact URL sequence and status codes: sign-in → `/auth/continue` → `/onboarding` → `/onboarding/readiness` → `/dashboard` (include query strings like `?access=denied`, `redirect_url=…`).
   - screenshots/screen recording of the failing screen; browser console/network errors (HAR redacted of cookies/tokens/PII).
   - result of `GET /api/v2/me` while signed in (status + JSON).
   - Clerk Dashboard log entries for the session/time and whether session is authenticated/active.
   - app DB `User`/`Tenant`/role query results from §B for the same account.
2. **Access for live diagnosis:** staging/reproduction environment is strongly preferred over production; for production use owner's browser/session or a read-only test account. Do not share owner's Clerk password/OTP; use Clerk impersonation/session tooling only if owner explicitly approves and it is audited. ASTRA cloud cannot access the owner's Mac working directory/browser.
3. **Local source paths already available to owner/ASTRA archive (can be reviewed without prod access):**
   - `proxy.ts` (Clerk middleware, protected paths and `/login` redirect with `redirect_url`)
   - `lib/v2-auth.ts` (`getActor`, `requireActorRole`, `getOnboardingActor`; redirects to `/login` or `/dashboard?access=denied`)
   - `app/auth/continue/page.tsx` / `app/(auth)/auth/continue`
   - `app/(app)/dashboard/page.tsx` and `app/(app)/onboarding/...`
   - API routes under `app/api/v2/onboarding`, `/api/v2/me`, `/api/v2/auth/*`
   - Clerk session/DB-binding rules in `tests/p0/clerk-auth-routing.spec.ts`, `auth-handoff.spec.ts`, `auth-tenant-recovery.spec.ts`, `pending-tenant-request-gate.spec.ts`, `onboarding-owner.spec.ts`, etc.

**Investigation questions:**
- Does Clerk sign-in complete (session cookie/`/api/v2/me` 200) before redirect fails?
- Is redirect logic choosing `/login`, `/dashboard?access=denied`, `/onboarding`, or a loop? Why (role not in allowed roles, actor unresolved, status `PENDING_VERIFICATION`/`SUSPENDED`, missing tenant/hotel)?
- Is the failing account missing a `User` row/tenant/role, or has mismatched email/`clerkUserId`?
- Is onboarding failing at tenant creation, owner-role grant, approval policy creation, or financial-access/tax verification gate?

---

## 3. Least-privilege provisioning checklist (owner action)

| # | Access / artifact | Owner action | Grant to ASTRA? |
|---|---|---|---|
| 1 | Clerk production logs/users/sessions | Export redacted JSON/Dashboard logs from owner session; or temp read-only dashboard access | Prefer exported redacted files, not production secret key |
| 2 | Production DB read-only user/branch or query exports | Create temp read-only role on Neon branch/replica; deliver via secret manager | Read-only `SELECT` only, time-boxed |
| 3 | GitHub repo Actions/Deployments read | Fine-grained read-only token or owner-run `gh run view --log` export | Read-only, no write/admin |
| 4 | Production Sentry errors | Invite read-only / export issues for incident window; confirm DSN exists | Read-only |
| 5 | VPS/PM2/Nginx logs | Temp read-only SSH user or owner-run diagnostic export | No sudo/deploy; logs only |
| 6 | Reproduction bundle (URLs, screenshots, HAR redacted, `/api/v2/me`, timestamps) | Owner/affected user provides | No cookies/passwords/OTP |
| 7 | Non-secret env/config inventory | Owner lists variable names and configured/unconfigured status | No secret values |
| 8 | Explicit authorization scope/time | Owner states which of A–D is authorized and expiry; no production mutations | Record in task log |

**Never share:** production `CLERK_SECRET_KEY`, Neon/VPS passwords, session cookies/JWTs, OTP codes, private keys, full `.env.local`/`.env.staging`, raw PII exports beyond investigation need.

---

## 4. What can be investigated immediately without new access (owner-local)

- Review redirect/onboarding code and tests locally in `/Users/Moatazi/hotels-vendors-new` (or sanitized archive).
- Query Clerk production users/config read-only locally via authenticated `clerk` CLI (already used for app/config inventory: `HOTELSVENDORS` prod ~25 users; HOVIN Preview empty; Apple `bundle_id` just set to `com.hotelsvendors.hovin`, Google/email/password enabled).
- Query GitHub Actions run history read-only via local `gh` (owner session).
- Check public production health (`https://www.hotelsvendors.com/api/health` → `ok:true`, release `github-47140dcb…`).
- Run read-only SQL exports locally **only after owner authorizes use of production Neon URL** and connection is read-only (`BEGIN TRANSACTION READ ONLY` / read-only role); no writes.

## 5. Ready-to-send request to owner / Codex ASTRA

```text
Please provision least-privilege, read-only, time-boxed access for Codex ASTRA 6.3 to investigate the four incident areas:

1. Clerk (HOTELSVENDORS production ins_3KKUPsCmYzXdeALCABgRxRPNBHS):
   redacted user/session/org-membership export + Dashboard auth/session logs for the failing time/user; do not share production CLERK_SECRET_KEY.
2. Production Postgres: read-only SELECT role (or read-only Neon branch) OR owner-run query exports for User/Tenant/Hotel/Supplier/Role/RolePermission/AuditLog for the failing account. No write credentials.
3. GitHub Actions/deployment: read-only repo/Actions/Deployments access or exported run logs + non-secret production env variable names/status; Sentry read-only errors/DSN status; VPS PM2/Nginx logs via read-only SSH or owner-run export.
4. Onboarding/redirect incident: UTC timestamp, affected user id/email (masked if needed), exact URL sequence/status codes, redacted HAR/console, screenshots, /api/v2/me response, and Clerk session id/status for the same time.

Also confirm the authorization window and that no production writes/config changes are permitted. Deliver secrets via secret manager, never chat/repo.
```

## 6. Evidence / docs references

- `docs/release-readiness/ASTRA-6.3-HANDOVER-PACK-2026-12-25.md` (§5.1a Clerk configuration finding, §7 access checklist)
- `docs/release-readiness/SOURCE-OF-TRUTH-2026-12-25.md`
- `docs/hovin/HOVIN-STAGING-E2E-PLAN.md` (P1–P7 auth/staging prerequisites)
- `docs/hovin/TESTFLIGHT-EVIDENCE-2026-12-24.md` (§3.1 staging device auth blockers)
- `docs/hovin/HOVIN-PRODUCTION-DEPLOYMENT-PLAN-2026-12-24.md` (deployment gates/rollback)
- `.github/workflows/deploy-production.yml`
- `proxy.ts`, `lib/v2-auth.ts`, `app/auth/continue`, `app/(app)/dashboard/page.tsx`, `app/(app)/onboarding`, `app/api/v2/onboarding`, `app/api/v2/me`

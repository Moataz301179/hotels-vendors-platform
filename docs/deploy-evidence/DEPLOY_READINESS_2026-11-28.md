# Deploy Readiness — 2026-11-28

## Scope
- Repo/worktree: `/Users/Moatazi/hv-work/hv-port`
- Branch: `codex/hv-port-verify`
- HEAD at evidence capture: `33852a01`
- Limits honored: no push, no deploy, no shared Neon/production DB, local throwaway Postgres only (`localhost:55432`), `hv-dm` untouched, no outreach. `EMBEDDED_FUNDER_FEATURE=false`.

## Dev bypass / clean-run statement
- Real Clerk sign-in could **not** be proven locally: `.env` has no `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` values (keys absent). Clean-branch browser proof without bypass was **not possible**.
- Dev bypass was applied **only in a temporary detached worktree** `/tmp/hv-bypass-proof` (from `local/dev-bypass-only` + missing untracked bypass files restored from `/tmp/hv-dev-bypass-backup`: `app/api/dev-auth/login/route.ts`, `app/api/dev-auth/logout/route.ts`, `lib/dev/use-auth-safe.ts`, `scripts/dev-seed-test-users.ts`; env set `HV_DEV_AUTH_BYPASS=true`, `NEXT_PUBLIC_HV_DEV_AUTH_BYPASS=true`).
- Bypass replaces Clerk sign-in/UI by: cookie-based dev login endpoint (`/api/dev-auth/login?email=...` sets `hv_dev_user_email`), proxy/server actor resolution accepting that cookie, and dev-safe client auth shim. It does **not** replace business API authorization logic beyond the existing bypass branch; it also removes ClerkProvider in layout, which caused Clerk-dependent client components to crash during this proof.
- Bypass was **not** committed to `codex/hv-port-verify`; temporary worktrees removed.

## Throwaway DB / seed
- DB: `postgresql://postgres@localhost:55432/hv_roleproof_20261128` (local throwaway only).
- Migrations: `npx prisma migrate deploy` applied `20261128120000_baseline_current_schema`.
- Seeded proof users (script `/tmp/hv-seed-roleproof.ts`, run with repo node_modules): `hotel.proof@local.hv` (HOTEL), `supplier.proof@local.hv` (SUPPLIER), `carrier.proof@local.hv` (SHIPPING/carrier profile), `factoring.proof@local.hv` (FACTORING/factoring company), `admin.proof@local.hv` (ADMIN/platform).
- Catalog proof seed: `PROOF-SKU-001` Proof Bath Towel, ACTIVE, MANUAL, HYBRID, 125.50 EGP, rfqThresholdQty 20, resolved EvidenceRecord. **Note:** catalog Buy now/RFQ UI could not be exercised because hotel dashboard crashed under bypass layout.

## Validation evidence
- Full vitest: `docs/deploy-evidence/vitest-final.log` — 205 files passed, 1039 tests passed.
- tsc: `docs/deploy-evidence/tsc-final.log` — clean.
- next build: `docs/deploy-evidence/build-final.log` — pass (`SESSION_SECRET` provided).
- Fresh migrate deploy: `docs/deploy-evidence/fresh-migrate-deploy.log`.
- Fresh schema diff empty: `docs/deploy-evidence/fresh-schema-diff.clean.log`.
- Live-like resolve + no-op deploy: `docs/deploy-evidence/live-resolve-baseline.log`, `docs/deploy-evidence/live-deploy-after-resolve.log`.

## Browser proof (temp bypass worktree, localhost:3212)
Evidence in `docs/deploy-evidence/roleproof/`. All role dashboard captures hit the same client crash: `@clerk/react: useAuth can only be used within the <ClerkProvider /> component` from `app/(app)/dashboard/page.tsx:95` because bypass layout omits ClerkProvider while dashboard still imports `@clerk/nextjs` `useAuth`. This makes dashboard/buy-now/RFQ UI proofs **NOT PROVEN**.

| Role | Dashboard | Main workflow | Screenshot(s) | Working | Exact error / observation |
|---|---|---|---|---|---|
| HOTEL | `/dashboard` | `/workspace/marketplace` | `roleproof/hotel-dashboard.png`, `roleproof/hotel-main.png` | NOT PROVEN | Dashboard 500 client crash: `@clerk/react: useAuth can only be used within the <ClerkProvider /> component` (`app/(app)/dashboard/page.tsx:95`). Main marketplace page rendered but console shows 403 resource failures. |
| SUPPLIER | `/dashboard` | `/suppliers` | `roleproof/supplier-dashboard.png`, `roleproof/supplier-main.png` | NOT PROVEN | Same ClerkProvider/useAuth 500 crash on dashboard. `/suppliers` rendered but console shows 403 resource failures. |
| SHIPPING | `/dashboard` | `/carrier` | `roleproof/shipping-dashboard.png`, `roleproof/shipping-main.png` | NOT PROVEN | Same ClerkProvider/useAuth 500 crash on dashboard. `/carrier` rendered but console shows 403 resource failures. |
| FACTORING | `/dashboard` | `/funding` | `roleproof/factoring-dashboard.png`, `roleproof/factoring-main.png` | NOT PROVEN | Same ClerkProvider/useAuth 500 crash on dashboard. `/funding` rendered but console shows 403 resource failures. |
| ADMIN | `/dashboard` | `/admin` | `roleproof/admin-dashboard.png`, `roleproof/admin-main.png` | NOT PROVEN | Same ClerkProvider/useAuth 500 crash on dashboard. `/admin` console shows 503 Service Unavailable resource failures. |

## Required flow proofs
| Flow | Screenshot | Working | Exact error / observation |
|---|---|---|---|
| Unauthenticated `/dashboard` redirect | `roleproof/unauth-redirect.png` | PROVEN (redirect target observed) | Redirected to `/login?redirect_url=%2Fdashboard`. Login page showed hydration mismatch warning in dev; redirect itself observed. |
| Wrong-role supplier -> `/hotel/solver` | `roleproof/wrong-role-redirect.png` | PROVEN (redirect target observed) | Redirected to `/dashboard?access=denied`; dashboard then hit ClerkProvider/useAuth 500 crash. |
| Hotel catalog cards | `roleproof/hotel-catalog-cards.png` | NOT PROVEN | Dashboard crashed before catalog could render; screenshot shows “This page couldn’t load”. |
| Buy now order | `roleproof/buy-now-flow.png` | NOT PROVEN | Could not find `Buy now` button; dashboard crashed with ClerkProvider/useAuth 500. |
| RFQ flow | `roleproof/rfq-flow.png` | NOT PROVEN | Could not find RFQ button; dashboard crashed with ClerkProvider/useAuth 500. |

## HOVIN inventory (this branch, no new build)
### Exists
- Marketing page: `app/(marketing)/hovin/page.tsx`
- API routes: `app/api/v2/hovin/requisitions/route.ts`, `app/api/v2/hovin/sense/route.ts`
- App pages: `app/(app)/hotel/requisitions/page.tsx` (HOVIN requisitions UI)
- Components: `components/invo/hovin-phone-mockup.tsx`, `components/marketing/download-hovin-app.tsx`, `components/marketing/home-hovin-camera.tsx`, `components/marketing/home-hovin-screens.tsx`, `components/marketing/home-hovin.tsx`, `components/marketing/hovin-app-tabs-preview.tsx`, `components/marketing/hovin-availability-note.tsx`, `components/marketing/hovin-hero-phones.tsx`, `components/marketing/hovin-logo.tsx`, `components/marketing/hovin-receiving-preview.tsx`, `components/marketing/hovin-store-badges.tsx`, `components/v2/hovin-gps-client.tsx`, `components/v2/hovin-scanner-client.tsx` (+ CSS modules).
- Lib/docs/assets: `lib/hovin/`, `lib/hovin-motion/`, `docs/hovin/`, `docs/designs/hovin-receiving-companion/`, `public/brand/hovin/`.

### Not present / not proven
- No native mobile app source, no end-to-end HOVIN device/browser proof, no proof of HOVIN requisitions/sense workflows against live/throwaway UI in this run. No new HOVIN features built.

## Live DB reviewer steps (existing DB)
1. Do **not** apply `20261128120000_baseline_current_schema/migration.sql` on a live DB with existing schema.
2. Mark baseline applied: `npx prisma migrate resolve --applied 20261128120000_baseline_current_schema`.
3. Run `npx prisma migrate deploy` (expect no-op for this baseline).
4. Verify with `npx prisma migrate status` and smoke tests.

## Not proven
- Production-safe/no-bypass Clerk-authenticated browser proof.
- Role dashboard rendering under bypass due ClerkProvider/useAuth mismatch.
- Hotel catalog cards / Buy now / RFQ flows in browser (blocked by dashboard crash).
- Any shared Neon/production migration or deployment.

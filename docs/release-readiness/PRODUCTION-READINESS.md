# Production readiness — 2026-12-27

Honest status. "Done" means verified in the running release, not planned.

## 1. Web platform

| Item | Status | Evidence |
|---|---|---|
| Deploys are repeatable | ✅ | `deploy-production.yml`; SSH pinned to IPv4 with a 20s timeout and 4× upload retry after two release-blocking drops |
| Deploy is gated on CI | ✅ | `require-main-ref` refuses a sha whose required checks are not green |
| Design drift is prevented | ✅ | `scripts/guard-surfaces.mjs` runs in `postbuild`; invented tables/headers fail the build; allowlist is a ratchet |
| Colour drift is prevented | ✅ | `scripts/guard-colours.mjs` palette guard in `postbuild` |
| Type safety | ✅ | `tsc --noEmit` clean |
| Test coverage of contracts | ✅ | 1422 tests |
| Administrator can see the network | ✅ | Monitor + autonomy + orders/returns/people |
| Verification by tools, not approvals | ✅ | `lib/suppliers/verification-tools.ts`; admin keeps suspend/reinstate/remove |
| **Design migration complete** | ⛔ | **29 surfaces still on the migration allowlist** |

## 2. HOVIN (iOS)

| Item | Status | Evidence |
|---|---|---|
| Administrator has an in-app workspace | ✅ | `workspace: "admin"`, `app/(phone)/admin.tsx`; deployed `3c3a0a2aa` |
| **In-app account deletion (Apple 5.1.1(v))** | ✅ | `DELETE /api/v2/me` + two-tap confirm in Account; tests in `tests/p0/account-deletion.spec.ts` |
| Privacy manifest | ✅ | `mobile/ios/HOVIN/PrivacyInfo.xcprivacy` |
| Sign in with Apple available | ✅ | Clerk hosted sign-in offers Apple and Google |
| Privacy policy / terms / support reachable | ✅ | `/privacy`, `/terms`, `/support`, `/contact` |
| OLED dark theme, no light surfaces | ✅ | Ivory blocks removed; ground `#000000` |
| **Crash and error reporting** | ⛔ | No `@sentry/react-native`; a production crash is invisible |
| **App Store listing assets** | ⛔ | Screenshots, description, keywords not produced |
| **Device accessibility pass** | ⛔ | No VoiceOver/Dynamic Type verification on a real device |
| Mobile a11y lint | ⛔ | `eslint-plugin-react-native-a11y` not installed |

## 3. Customer onboarding

| Item | Status | Evidence |
|---|---|---|
| Registration → verification → approval | ✅ | `/register`, `/auth/complete`, admin review queue |
| Supplier self-service | ✅ | Supplier workspace, catalogue submission, invoice recording |
| Hotel procurement flow | ✅ | Requests → quotes → orders → receiving → invoices |
| **E-invoicing submission enabled** | ❓ | `ETA_SUBMISSION_ENABLED` state in production is unverified |
| **Payment / funding live** | ❓ | Funder assignments exist; no confirmed live funder |
| **Support SLAs and runbook** | ⛔ | No documented incident path |

## The three real blockers

1. **App Store submission.** Crash reporting and listing assets are missing. Both
   are days, not weeks. Account deletion — the one that gets apps rejected — is
   now done.
2. **Design migration.** 29 surfaces. The gate stops new drift; the count is the
   remaining work. It goes down one screen at a time and cannot go up.
3. **Operational proof.** Nobody has yet run a full order end to end in
   production with a real supplier and a real invoice. Until that happens,
   "ready for customers" is an assertion, not a fact.

## Recommended order

1. Crash reporting (`@sentry/react-native`) — without it every production failure is blind.
2. One real end-to-end order with a real supplier, recorded as evidence.
3. Finish the design migration, highest-traffic screens first.
4. App Store assets and a device accessibility pass.
5. Only then open onboarding to customers.

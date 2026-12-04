# HOVIN transaction proof

## Screenshot provenance

- `temporary-proof/` contains screenshots from a temporary proof page. That page is not an application route and has been removed. These images are supplementary evidence only.
- `real-screens/` contains screenshots from the real application: stock `/suppliers/stock`; hotel order `/orders`; funder decision `/funding`; supplier tracking `/orders`; delivery `/orders?view=receiving`; fee `/supplier-fee-documents`. It includes Excel preview rows with one rejected row, a pending funder order with visible Accept/Decline controls, and a decided funder order. During local capture only, a proof-only header selected an existing scratch-database user so Clerk could be bypassed without changing authorization in the committed code. The temporary bypass was removed after capture.
- Desktop captures use 1440×1000 and phone captures use 390×844. Light and dark captures exist for every real screen. The fee document is additionally captured in Arabic at both widths.
- The production server was used for capture, so the Next.js development issues overlay is absent.

## Transaction evidence

Latest completed scratch transaction:

- Order: `HV-6F075F5D-CAD` (`cmx9g9ztw002x8zpt5yk25i24`)
- Pending funder example: `HV-2026-PENDING-001`
- Hotel: `Cairo Riverside Hotel`
- Supplier: `Nile Hospitality Supplies`
- Funders in the proof rows: `Sample Network Funder`
- Payment guarantee: `FND-2026-0002`
- ETA invoice: `IT-MATCHED-INV-5d8ce8a98024`, status `ACCEPTED`
- Delivery receipt: `GRN-MX9GA00Q-D683B362`
- Fee document: `HVF-EEE46F5D-548`

VAT explanation: the prior 18 EGP value was wrong sample fixture data, not a runtime VAT calculation. The quote fixture now supplies 14% of the 550 merchandise subtotal: VAT 77, delivery 25, total 652. The fee base remains 550 and the supplier fee remains 5.50 at 1%.

## Verification

- Full Vitest suite: 191 files, 942 tests passed.
- Scratch-database procurement lifecycle: 6 tests passed.
- `real-screens/blue-scan.json`: 50 real-screen images scanned with zero blue pixels; the computed-style page scan also found zero blue violations.
- Hotel order page and order API scan: no fee keys, platform-fee text, supplier-fee text, or “Hotel total unchanged” wording.

## New-hotel OWNER approval — 5 December 2026

Source: local `feat/hovin-transaction-lift`, based on `c82d83c8`; see the commit titled
`fix(onboarding): appoint verified hotel owner as default approver` for this change.

Scope:
- Hotel onboarding atomically appoints its creator OWNER, records an unrestricted
  default procurement approval policy and matching authority rule, and audits it.
  Account status remains unchanged. The existing verification route activates access.
- Quote acceptance snapshots the default policy even when the requester has no
  department. Existing department-specific policies keep their precedence.
- No financing-readiness record is created by onboarding. Its status starts as
  **Not started**. Onboarding and Orders explain the separate account-verification
  and funder-selection blocks. Existing readiness enforcement remains unchanged.
- No schema migration, push, deployment, or production operation.

Verification run on the final application source:
- `npm test`: **191 files, 943 tests passed**.
- `npx tsc --noEmit`: exit 0.
- `npm run build`: exit 0, including Next.js TypeScript validation.
- New scratch integration: **1 passed**. Real onboarding, account-verification,
  order-approval and funder-assignment route handlers, real RBAC/authority checks
  and database records; only Clerk identity and outbound order notifications are
  simulated. Assertions cover pending OWNER denied, verified OWNER first approval
  stored, zero auto-created readiness records, missing/incomplete readiness denied,
  and completed readiness allowing funder assignment. Order and readiness inputs
  are explicitly sample test fixtures, not a new browser-driven transaction proof.
- New integration plus existing procurement lifecycle: **7 passed** using the
  harness's existing scratch mode below. Without that option the first run was
  **6 passed, 1 failed**: this scratch projection does not have the SQL-only
  append-only ledger trigger, so the attempted tamper was not rejected. Ledger
  immutability is **not verified** here; no unrelated trigger/schema change was made.
- Local Redis was unavailable; notification/release-worker delivery is not proven.
- `git diff --check`: passed.

Database confirmed before access: host `127.0.0.1`, port `5432`, database
`hv_lift_transaction_scratch_20261204`. Local scratch only; no hosted URL or secrets.
Re-run from `/Users/Moatazi/hv-lift`:

```sh
npm test
npx tsc --noEmit
SESSION_SECRET=local-scratch-build-only \
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_ZXhhbXBsZS5jbGVyay5hY2NvdW50cy5kZXYk \
DATABASE_URL=postgresql://Moatazi@127.0.0.1:5432/hv_lift_transaction_scratch_20261204 \
npm run build
HV_RUN_DB_INTEGRATION=1 HV_EXPECT_NETWORK_LEDGER_IMMUTABILITY=0 \
DATABASE_URL=postgresql://Moatazi@127.0.0.1:5432/hv_lift_transaction_scratch_20261204 \
npx vitest run --config vitest.integration.config.ts \
tests/integration/onboarding-owner.spec.ts \
tests/integration/procurement-lifecycle.spec.ts --reporter=verbose
```

Screenshot provenance for the six new `real-screens/owner-*` images:
- Actual `/onboarding` and `/orders` app routes, not a temporary proof page.
- Chrome at 390×844 and 1440×1000; all six document widths equal their viewport
  widths. Onboarding is scrolled to keep the new step visible at phone size.
- `owner-onboarding-*`: pending account, recorded default rule, readiness not started.
- `owner-unverified-orders-*`: pending account, both blocks explained, no order actions.
- `owner-readiness-blocked-orders-*`: active sample account, readiness not started,
  with the existing readiness-screen link. This sample account's status was changed
  directly in scratch for the visual state; the verification route itself was
  independently exercised by the integration test above.
- A temporary, localhost-only GET capture setup selected the scratch identity and
  removed Clerk widgets; external requests were blocked. It was removed before final
  tests. Development indicators were disabled during capture. No bypass or capture
  setup is committed. These images do not verify live Clerk sign-in.

Next action: owner review of these screens. No further code changes are required
for the requested OWNER/readiness scope. Before asserting ledger immutability,
separately test a scratch database with the existing SQL trigger installed.

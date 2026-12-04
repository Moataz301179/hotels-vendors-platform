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

# HOVIN transaction proof

## Screenshot provenance

- `temporary-proof/` contains screenshots from a temporary proof page. That page is not an application route and has been removed. These images are supplementary evidence only.
- `real-screens/` contains screenshots from the real application: stock `/suppliers/stock`; hotel order `/orders`; funder decision `/funding`; supplier tracking `/orders`; delivery `/orders?view=receiving`; fee `/supplier-fee-documents`. During local capture only, a proof-only header selected an existing scratch-database user so Clerk could be bypassed without changing authorization in the committed code. The temporary bypass was removed after capture.
- Desktop captures use 1440×1000 and phone captures use 390×844. Light and dark captures exist for every real screen. The fee document is additionally captured in Arabic at both widths.
- The production server was used for capture, so the Next.js development issues overlay is absent.

## Transaction evidence

Latest completed scratch transaction:

- Order: `HV-C5885B68-C9A` (`cmx9bdovb002x8zsqei5mlu3n`)
- Hotel: `Cairo Riverside Hotel`
- Supplier: `Nile Hospitality Supplies`
- Funders in the proof rows: `Sample Network Funder`
- Payment guarantee: `FUNDER-MATCHED-6ccfcc32`
- ETA invoice: `IT-MATCHED-INV-b535e262b443`, status `ACCEPTED`
- Delivery receipt: `GRN-MX9AEVNL-43CAB876`
- Fee document: `HVF-CC13D1A3-304`

VAT explanation: the prior 18 EGP value was wrong sample fixture data, not a runtime VAT calculation. The quote fixture now supplies 14% of the 550 merchandise subtotal: VAT 77, delivery 25, total 652. The fee base remains 550 and the supplier fee remains 5.50 at 1%.

## Verification

- Full Vitest suite: 191 files, 942 tests passed.
- Scratch-database procurement lifecycle: 6 tests passed.
- `blue-scan.json`: 26 real-screen images scanned with zero blue pixels and zero computed-style blue violations in the page scan.
- Hotel order page and order API scan: no fee keys, platform-fee text, supplier-fee text, or “Hotel total unchanged” wording.

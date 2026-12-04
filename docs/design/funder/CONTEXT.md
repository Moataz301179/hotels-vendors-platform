# Funder module: shared context (binding for every agent)

AGENCY line required at the top of every output: "AGENCY: <agents used>".

## What is being built (design only in this stage)
A complete funder module for HotelsVendors (HV): funder workspace and dashboard, components, control panel, monitoring, API-key integration, data-sharing consent controls (the data owner chooses what each funder sees; aligned to FRA only where research VERIFIES it), and a purchase-order to ETA e-invoice workflow view (Request, Approve, Order, Receive/GRN, Invoice with Tax UUID, held amounts, 14% VAT reconciliation) showing funders the shared controls and guard rails by design.
Existing code to start from (read only): app/(marketing)/funders/page.tsx, app/(marketing)/funders/portal/page.tsx, app/(app)/funding/, app/api/v2/funders/route.ts, app/api/v2/funding/{apply,check,readiness}, lib/funding/*, lib/funders/gateway.ts, lib/accounting/funding.ts, lib/procurement/solver/funder-readiness-row.ts. Read PRODUCT.md first.

## Binding rules from Mozi and the product
1. HV is not a lender and does not underwrite, approve, price, contract or disburse. External funders decide. Say so wherever relevant.
2. NO fee, commission, charge, pricing or revenue wording on any page, in any copy, email or UI. Any monetization thinking stays in internal notes only and is labelled INTERNAL, never page copy.
3. NEVER name or compare HV with any other platform or company in copy meant for pages or emails ("we lead, we don't follow"). Research notes may cite sources by name; mark that none of it may reach external copy.
4. Savings or return numbers only from real solver output or clearly marked illustrative. Never promise results. No invented dates, specs, rates, thresholds or customer names. Every legal or regulatory claim is VERIFIED (source URL you opened) or OPEN. A false pass is worse than a fail.
5. Palette (design stage): dark mauve and gold from the HOVIN tokens already in the code (read them there, not from memory); no green, blue or indigo.
6. Local files only inside this worktree (docs/design/funder/). No deploy, merge, push, commit. Do not read /proc, /tmp/opencode or any path outside this worktree (the runtime auto-rejects it and kills the run). Subagent names are DISPLAY names, called through the Task tool. If a call fails, retry once, then record it. Write each output to its own file as you finish it so progress is visible.
7. Research framing: the two specialist agents (Funding and Factoring Specialist; Financial Instruments and FRA Compliance Specialist) write research for the founder and a lawyer, not legal advice.
8. Egypt context. Funders and carriers go through controlled partner onboarding. Mozi's "founder" means funder.

## ADDED SCOPE (from Mozi via main, 20:40 EET): "Request a call" landing page
A minimal public landing page used by outreach emails. A personalised link token prefills name, company, position (and phone only when HV already holds it). The recipient reviews the prefilled details and clicks send. The submission lands in an HV inbox/notification. No account required. Spam-protected. A consent line is included. No fee wording, no platform names. Local only like everything else; any deploy needs Mozi's explicit go. Phase 2 designs the page and copy (UX, UI, Content). Phase 3 security review MUST cover the token design: signed, expiring, single recipient, replay and enumeration resistance, what personal data the link carries or exposes, consent and retention for submitted data, rate limiting and bot protection. Outputs: 05b-request-call-design.md (phase 2) and a section in 08-security.md (phase 3).

## SCOPE REPLACEMENT (from Mozi via main, 20:44 EET) - supersedes the single prefilled "Request a call" link above
Outreach emails carry TWO personal answer links per recipient:
1. "Yes, we like it": opens the funder portal with ONE onboarding form of only 4-5 fields: name, phone, company, position/contact person, prefilled where HV already holds the value. Nothing else.
2. "Let's talk": records the interest and leads to a short request page (the earlier "Request a call" page, minimal, review-then-send, consent line, spam-protected, lands in an HV inbox/notification, no account).
Each click logs the funder's answer (which link, when, which recipient token). NO minutes figures in any copy (no "15 minutes", no durations). No fee wording, no platform names. Phase 2 designs both link targets, the onboarding form and the answer log; phase 3 security review covers token design for BOTH links: signed, expiring, single recipient, scoped per answer, replay and enumeration resistance, link-prefetch/scanner safety (email security scanners can auto-click links, so a click must not silently register an answer without a confirm step, or the design must say how it avoids false answers), what personal data the links carry, consent, retention, rate limiting. Output names: 05b-answer-links-design.md and a section in 08-security.md.

## ADDITIONAL REQUIREMENTS FOR THE TWO ANSWER LINKS (from Mozi's funder task via main, 20:45 EET)
1. Each recipient gets two links, each a unique opaque token tied to exactly one funder record, with expiry and revoke.
2. Onboard link ("Yes, we like it"): funder portal, one form of 4-5 fields: name, phone, company, position, optional email. Prefilled where known; phone starts blank.
3. Talk link ("Let's talk"): records interest, leads to a short request page: name, company, position, phone, best time. No duration promised.
4. The answer is recorded ONLY when the recipient presses a confirm button, never on page load, so email scanners and previews cannot log false answers.
5. A short privacy line on both pages referencing the Egyptian personal data protection law as "Law 151 of 2020" as Mozi's funder task states it. The Compliance Specialist must VERIFY this law's number, year and applicability from an official source before the line is used; until verified it is OPEN. No open-tracking pixel in emails.
6. NO fee, lending, referral or data-sharing statements anywhere in the portal until a counsel check is done. The page behind "Yes" says it is an expression of interest, not a contract.
Phase 2 designs this; phase 3 security review tests the design against it (token entropy and storage as hashes, single-use confirm, expiry, revoke, replay, enumeration, prefetch safety, consent and retention).

## ADDED SCOPE (from Mozi via main, 20:48 EET): funder-facing supplier registry as a prospect pool
The supplier registry is HV's strongest asset; for funders the listed suppliers are potential clients. Phase 2 designs a funder-facing view of the supplier registry as a prospect pool (browse, filter by category and city, shortlist, express interest). The design MUST define the data-sharing boundary: what supplier information a funder may see BEFORE the supplier has consented (candidate default: nothing beyond what is already public on the registry page; anything else only after supplier consent), what requires the supplier's consent, what is never shown, and how consent is recorded, scoped, revoked and logged. Aligned with the counsel check: until counsel confirms, the boundary stays at the most conservative setting and every fee, lending, referral and data-sharing statement stays out of the pages. No commission or fee wording anywhere. Phase 3 security and compliance review tests this boundary (the FRA/data-protection specialist marks every legal point VERIFIED or OPEN). Design only, no build until Mozi's go.

## STANDING RULES FROM MOZI FOR THE WHOLE FUNDER APPROACH AND PLAN (20:51 EET)
1. REVIEW GATE: everything Mozi says or decides in the funder area is reviewed by a regulatory agent (the "Financial Instruments and FRA Compliance Specialist"; Mozi wrote "era agent", read as FRA/regulatory, to be confirmed with him) AND a data auditor (the "Data Auditor" agent) BEFORE it is acted on or shown, so no inappropriate step is taken. Both write their verdict (PASS / FAIL / OPEN with evidence) into the output file for that item. Everything is done professionally. Phase 3 includes this gate for every phase 2 output, and any later send, publish or deploy repeats it.
2. LANGUAGE: all correspondence with founders, owners and CEOs is English only. No Arabic in funder or executive correspondence, emails, landing pages reached from those emails, or answer-link pages.

## DESIGN REQUIREMENTS FROM THE FRA / DATA REVIEW (via main, 20:52 EET)
Add to the funder module design (both answer-link forms, the portal, the prospect pool and the outreach emails): opt-out recorded and honoured; a consent notice on both forms stating purpose, who sees the data, retention and how to withdraw; a consent log; a record of processing; a breach process; a processor inventory including the hosting region of the database and mail providers (cross-border transfer question, Art 14 of the personal data protection law as cited by the review: the Compliance Specialist must VERIFY the article from an official source, otherwise OPEN); NO phone prefill; the email sender block must include a postal address. OPEN question for Mozi: whether HV holds a marketing permit from the personal data protection authority (asked, unanswered): until answered, treat outreach as blocked on that point.

## STANDING RULES ADDED 20:58 (from Mozi via main)
(a) NO partnership outreach to any funder until BOTH hold: its licence is verified from an FRA primary source, AND it has a paperless / fully automated funding model comparable to Oliv. Until then funders stay research only.
(b) Outreach email copy must align with the homepage positioning and must never describe HV as "a procurement platform". Use the homepage positioning text only (see main report of 20:58 for the exact current wording and file paths).

## DESIGN ITEM ADDED 21:06 (main): ETA INVOICE-INTAKE (docs only, no build without Mozi's go)
Fact base (read-only audit 21:04): app/api/v2/hotel/e-invoices/ingest today only logs an intake REQUEST (hash + counts, status PENDING, consent-gated, audited). It does not parse invoices, check UUID or signature, call ETA, match PO/receipt, or touch Invoice. Prod ETA_SUBMISSION_ENABLED=false. Safe public wording today: intake request recorded; no claim of ETA integration.
Design to produce: intake of issued e-invoices (document, or ETA UUID plus signed payload) from the hotel's or supplier's ETA-integrated system; validate via ETA document lookup (cite ETA SDK pages, mark VERIFIED/OPEN); store link to Invoice; match to PO and ACCEPTED goods receipt with stated tolerance; only then set taxInvoiceVerified; reject and log mismatches; duplicate UUID guard across tenants; consent (HOTEL_EINVOICE_INGESTION) and minimisation; data audit and FRA review gates before any build or display; no money movement; no fee wording; English only; no other platform named.

## ETA INTAKE ADDITION 21:08 (main, confirmed by Mozi 21:08; phase 4 not approved to build)
- Supplier and hotel enter their tax number plus the ETA UUID. Mask on screen; the full value is what gets checked.
- First tally of the tax number against the funder's own KYC opens the gate, per supplier per funder only (not global).
- Every later invoice must match the same tax number and carry its own UUID, verified against ETA. The per-UUID check also blocks double financing (a UUID can be referred once across funders).
- ETA lookup capability is UNVERIFIED: confirm from ETA docs which endpoints return a document by UUID and what the taxpayer must authorise; mark VERIFIED/OPEN with URL.
- Cross-party data matching (supplier tax number against a funder's KYC) needs consent from the supplier, a stated purpose, minimisation (match result only, no KYC contents leaving the funder), and Data Auditor plus FRA review (Law 151/2020, unverified until the specialist confirms). No build.

## ETA FACTS (single source for ETA status; read this first, never re-derive; added 21:11)
Rule: do not assert that HV has or lacks an ETA registration, credentials or certificate. Absence of repo evidence is not absence of fact. Update this section only when Mozi (via main) supplies or corrects a fact.

### A. Verified in code (repo d6ba8efb and the live prod process, read 21:04-21:09)
- ETA adapter, client, UBL 2.1 XML generator, submit queue and notification callback exist (lib/eta/adapter.ts, client.ts, xml-generator.ts, queue.ts). XML is marked simulated for sandbox/preprod.
- Prod flag ETA_SUBMISSION_ENABLED=false; when not "true", adapter.ts:92 and client.ts:187 fail before any network call. Flag added in commit b43cdda5 (2026-10-31).
- Signing is not implemented: lib/eta/signer.ts throws ETA_HARDWARE_SIGNING_NOT_CONFIGURED; PKCS#12 parsing marked not yet implemented. A signing-bridge interface and HMAC gateway contract exist (signer-bridge.ts, signer-gateway-contract.ts).
- Prod process env has ETA_CLIENT_ID, ETA_CLIENT_SECRET and ETA_SUBMISSION_ENABLED set by name; ETA_API_URL and ETA_IDENTITY_URL are not in the process env. Secret values were not read.
- app/api/v2/hotel/e-invoices/ingest only records an intake request (digest and counts, status PENDING, consent-gated, audited). It does not parse invoices, check UUID or signature, call ETA, or match PO/receipt.
- Funding, GRN and order gates require etaStatus ACCEPTED, etaUuid, digitalSignature and taxInvoiceVerified; nothing in app/ or lib/ sets the last two from an external source.

### B. Per Mozi (pending his answer on what HV and its suppliers/hotels hold)
- HV is meant to accommodate invoices issued by ETA-integrated systems (hotels' and suppliers' own systems, funders), not to submit to ETA itself (21:04).
- Mozi states he has told the agents about HV's ETA position several times. The content of that is NOT yet recorded here. Placeholder: awaiting his answer (registration status, credentials, certificate/token, preprod access, who issues invoices).

### C. Unknown (do not assert either way)
- Whether HV, any supplier or any hotel holds an ETA taxpayer registration, client credentials, a signing certificate or preprod access.
- Whether the ETA_CLIENT_ID/SECRET set in prod are real taxpayer credentials.
- Whether ETA offers document lookup by UUID to a third party, and under what taxpayer authorisation (confirm from ETA docs; mark VERIFIED/OPEN).
- Whether HV may act as an ETA-registered intermediary.

### ETA FACTS, A2: repo-history sweep (21:15; supersedes any contrary line above; read-only, all branches and tags)
- Earlier work exists and is dated: ETA adapter and doc canonicalization (24-25 Oct 2026: 4d2eac8e preprod config, d268e7e2 separate identity/invoicing endpoints, ec623e85 authenticated ETA document notifications, 443f8585 registration probe `PUT /ping`, ac0b0b78, fabf5e59, 7044c60c fail closed for unsigned); ETA eSeal certificate chain, token detection and signing probe recorded in CODEX-FINAL-HANDOVER.md (77b73878, e4238fe3, edf46e72, 63d5ae6c); preprod root CA bundled (4ff10694, 17 Nov, on main); flag ETA_SUBMISSION_ENABLED added 31 Oct (b43cdda5).
- A working local USB e-seal signer exists but is NOT on main: branch origin/cursor/eseal-local-signer-d37d (12 commits ahead, 332 behind main; last 11 Nov 2026), files lib/eta/eseal-pkcs11.ts, eseal-provider.ts, eseal-cades.ts, preprod-submission.ts, scripts/eta-eseal-preprod.ts. Per its HANDOVER.md (self-reported, not independently confirmed): on the owner's laptop, 11 Nov, the USB token signed a local test invoice as CAdES-BES and the signature matched the token's certificate; preprod health check answered (identity HTTP 400 without creds, submission route HTTP 401); submit-preprod stopped at ETA_PREPROD_NOT_CONFIGURED, then at 01:20 on 12 Nov ETA_PREPROD_AUTH_FAILED:400 (the test identity service rejected the ERP client ID/secret in use). NO invoice was ever accepted by ETA preprod. Next action recorded there: retry with the client ID/secret issued for the test system. A local stand-in accepted a signed document in unit tests only.
- Registration/credential evidence, by name only: deploy workflow references secrets ETA_API_URL, ETA_IDENTITY_URL, ETA_CLIENT_ID, ETA_CLIENT_SECRET, ETA_CALLBACK_API_KEY and ETA_REGISTRATION_NUMBER (.github/workflows/deploy-production.yml); the pilot seed (scripts/pilot/pilot-seed.json, commit ec8333a6, 17 Nov "Arabic legal name from the ETA registration") holds a pilot supplier with a tax ID; the preprod invoice names "the USB taxpayer" as issuer, so a registered e-seal certificate exists. Whose registration it is, and whether the secrets hold real preprod or production values, remain UNKNOWN (list C).
- Correction to my 21:09 report: "signing not implemented / no ETA registration evidence" was true only for main's lib/eta/signer.ts. The signer and preprod submit were built and partly tested on the unmerged branch, and registration-related artefacts exist. The accurate statement: ETA integration was built to preprod-test stage and stalled at test-system credentials; main has the fail-closed gate only.
- Also on record (CODEX-FINAL-HANDOVER.md, 31 Oct, self-reported): ETA/eDariba acceptance inputs still required: taxpayer system registration, API client credentials, registered eSeal plus local PKCS#11 bridge, ETA preprod root trust and test tenant, allowed public callback URL/API key, code/type mapping sign-off. ETA e-invoicing is an invoice/receipt API, not an onboarding-KYC provider (24 Oct commit note).

### ETA FACTS, B2: per Mozi (relayed 22:12, restricted 22:39; his statements, UNVERIFIED)
- The USB e-seal belongs to HV.
- Per Mozi, a second ETA credential set exists. NOTHING else about it is recorded here, by his rule: never print, quote, hash-compare, describe or write any detail of it into chat, briefs, docs or reports. Only the secure vault route may be used, and only on his explicit go.

### ETA FACTS, A3: identity checks of the pair running in prod (22:41-22:42, Mozi-approved, token requests only)
- PreProd identity service (id.preprod.eta.gov.eg): REJECTED, HTTP 400 invalid_client.
- Production identity service (id.eta.gov.eg): ACCEPTED, HTTP 200, token type Bearer, scope InvoicingAPI, 3600 s. Token not kept or logged. No document or invoice call was made.
- Reading: the pair in prod authenticates as a PRODUCTION ETA ERP client. It is not a preprod pair. What it is entitled to do (issue, read documents) was not tested.

### ETA FACTS, A4: read-only lookup test with the production pair (22:45, Mozi-approved, GET only)
- VERIFIED by call: GET https://api.invoicing.eta.gov.eg/api/v1.0/documents/recent?pageNo=1&pageSize=5 with the production token returned HTTP 200, 0 documents (totalCount 0, totalPages 0; metadata keys: queryContainsCompleteResultSet, remainingRecordsCount, totalCount, totalPages). So the pair has read access to the list endpoint and the taxpayer system it belongs to has no sent or received documents in the default recent window. No 401/403/429.
- NOT TESTED: GET /documents/{uuid}/details and /raw (no UUID to use; none was invented). No write call of any kind was made. Token not kept.
- Documented (https://sdk.invoicing.eta.gov.eg/einvoicingapi/04-get-recent-documents/, 08-get-document/, 11-get-document-details/): recent lists documents sent or received by the calling taxpayer system; details/raw return a document the caller issued or received (as receiver only when status Valid, Rejected or Cancelled), and return 403 if ETA has set the "B2B Deny ERP Document Retrieval" tag on the caller profile. INFERRED from this: lookup by UUID works for documents where the caller is issuer or receiver; a third-party invoice between two other parties is not documented as retrievable by an arbitrary UUID. Verify with a real UUID shared by the supplier or hotel.

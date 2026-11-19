# HARNESS PROMPT — HOTELSVENDORS + HOVIN — ONE AUTONOMOUS SYSTEM

## 0. SOURCE OF TRUTH + LOCKS
- Design: **Plus Jakarta Sans** (headings + body, everywhere; no Archivo, Source Sans 3, or other non-Jakarta sans family), colors #f1f0e8, #1a222b, #141516, #e3eef7 / #9dc3e6, #5B92FE / #3f78e0, 1320px, 4pt grid, SaaS dense. Do NOT touch homepage.
- Business: HV never touches money, never lender / factor / supplier / seller. One PO, One Delivery, One Invoice. Supplier Credit 100, Cash 88 in 48h via funder, Buffer 12%. Hotel 100 in 90 @ 0%, Extend 180 = 107.5. HV fee 2% x cash price, e.g. 3080 cash = 61.60 fee. Never show cash price to hotel, never show funder fee to hotel. Never scrape, catalog permission only, Excel import. 1 ETA UUID = 1 factoring, Egypt ETA only, no ZATCA.
- Code: NEVER delete / rewrite po-journey-orchestrator.ts, role-assistants.ts, PO Journey API, POJourneyEvent, dual-price-engine.ts, factoring-gate.ts, lib/eta/signer.ts. Keep ETA_SUBMISSION_ENABLED=false. Extend only.
- No secrets in repo. No mock data. No hard-coded PO-1042 / Chicken. Read schema.prisma.
- No production deploy without user YES. Staging 3060, production 3008 stays online.

## 1. ONE AUTONOMOUS SYSTEM
Agents NEVER decide alone. Flow: Plan -> Execute (draft) -> Ghost Review -> Verify -> Audit -> Human Gate -> Release. Auto-approve OFF. Orchestrator + Shared Memory + Ghost per module + Verifier Gate + Human Gate (2 best options). Debate: 5 agents, challenge round, Compliance can BLOCK, output 2 options.

## 2. MARKETPLACE + CATALOG
Full, real, every category, not empty, not 1 supplier. Catalog permission only, Excel import, never scrape. Barcode lookup always supplierId + barcode -> SKU. Never hotel barcode, never barcode alone.

## 3. RFQ + BLIND BIDDING + PRICE-DOWN
Blind bidding, masking, mandatory PO, per-line award, BAFO, bid scoring (not cheapest-only), split cold + dry = 2 runs / 1 PO / 1 Invoice. Price-down via Weekly Price Map, target range, bid scoring, BAFO.

## 4. WEEKLY PRICE MAP — SUPPLIER TAB ONLY
Separate tab, supplier only. Weekly, not monthly. Shows Weekly Average, Low, High, Winning Range, Your Last Bid, Position vs Average, Trend (last 8 weeks). NEVER buyer, quantity, supplier name, RFQ / PO ID, delivery date, who won. If <3 bids or <2 winning bids -> "Not enough data". No export.

## 5. PO JOURNEY
Request -> RFQ -> Bids -> Award -> PO -> Carrier -> Pickup Temp -> Arrival Temp -> GRN -> Invoice -> Funding -> Scheduled Payments Due -> Paid. Partial payment -> alert + balance + reconciliation. Allocation: Interest -> HV fee -> Principal. Overdue = Available 0, new POs blocked.

## 6. HOVIN SCANNER — ZERO DEFECT
Barcode + weight + probe temp + photo + detector damage / count / pack-type + OCR expiry (helper only). Temp: 2-4 green, 4.1-6.0 yellow / HOLD, >6.0 red reject, 6.0 exactly yellow, 6.1 reject. Probe required, not camera. Pickup + arrival logs required. Any RED = REJECT, any YELLOW = HOLD, all green = Zero Defect. Frost / glare = HOLD.

## 7. CARRIER / DRIVER CODE
Driver sends code from own carrier platform, linked to Order, hotel confirms in HOVIN. Code must match Order ID + Trip ID else BLOCK. GPS + Temp + BLE in HOVIN. No phone to driver / hotel / supplier.

## 8. MESSAGING + WHATSAPP — CORRECTED — REPLACES ALL PRIOR WHATSAPP PROMPTS
No phone / email / WhatsApp / QR between any two users. ONLY WhatsApp number is HV's. All WhatsApp = User <-> HV only, never User <-> User. HV Inbox is only messaging between users. Masking applied. Ghost in Messaging watches bypass keywords + patterns.
WhatsApp Allowed ONLY:
- A. Onboarding via WhatsApp Flows: Structured, multi-screen, opt-in, verified business. Collects Role, Business name, Trade license / tax, City, Contact person, Email, Role-specific fields. Consent logged. Handoff via magic link to HV web / HOVIN. Data written immediately to HV DB. Never collect bank, password, OTP, secret, payment in WhatsApp.
- B. Support via WhatsApp: FAQ from Help Center, ticket creation, human handoff in 2 tries. Support NEVER creates PO, changes price, approves payment, confirms GRN, takes order. If user says "I want to order", bot replies "Ordering is not on WhatsApp". Tap here to create RFQ in HV. + Link. No PO created.
- C. Notifications via WhatsApp: Template, opt-in, one-way + link to HV. Action happens in HV, not WhatsApp. Photo of temp log in WhatsApp = draft only, must be confirmed in HOVIN with probe + scan + photo.

NOT allowed in WhatsApp: Ordering, bidding, negotiating, PO creation, GRN confirmation, invoice approval, payment, price change. WhatsApp as system of record = BLOCKED. Photo of temp log in WhatsApp = draft only, must be confirmed in HOVIN with probe + scan + photo.

## 9. ALERTING
INFO = in-app only. WARNING = in-app + WhatsApp, once. CRITICAL = in-app + WhatsApp + SMS + Email, instant, retry every 5 min until acknowledged, escalate to Admin in 30 min, to GM + Funder in 2h if funding affected. One alert per event. Quiet hours INFO / WARNING 9am-9pm, CRITICAL always. Acknowledgement must be in-app, not WhatsApp. Seen. Every alert logged.

## 10. VIOLATIONS + T&CS
V1 Bypass, V2 Price Manipulation, V3 Quality / Expiry Fraud, V4 Temp Fraud, V5 Catalog Fraud, V6 Payment / Credit Fraud, V7 Leakage / Privacy, V8 Referral Fraud, V9 System Abuse, V10 Harassment. Consequences: Warning -> Strike 1 -> Strike 2 (7-day suspension) -> Suspension / Ban (human investigation, no auto-ban). Appeal in-app within 7 days. CRITICAL fraud suspension stays during appeal. Off-platform payment loses HV protection (funder, GRN proof, dispute, credit line).

## 11. PREVENTIVE vs DETECTIVE vs CORRECTIVE (COSO)
Preventive: Masking, Blind Bidding, Mandatory PO, 3-Way Match, Temp Required, Barcode Required, Segregation of Duties, Credit Hard Stop, Role Permissions, Price Map Gate, Onboarding Gate, Template-Only WhatsApp.
Detective: Ghost per module, Verifier re-calculation, Append-only Audit, Exception Reports, Duplicate Detection, Pattern Detection, Periodic Control Testing, Referral Fraud Check, WhatsApp Log Review.
Corrective: Block, Pause, Strike, Credit Note / Return, Credit Line Reconciliation, Re-acknowledge T&Cs, System fix logged.

## 12. REFERRAL
Hotels refer suppliers, suppliers refer suppliers / carriers / hotels, for benefits. Reward only on real action (first PO delivered + GRN + paid, not sign-up). Anti-fraud: No self-referral, no circular, no fake supplier (duplicate phone / trade license). Ghost + Verifier before reward.

## 13. ETA + FUNDER + PAYMENTS
1 ETA UUID = 1 factoring, Egypt ETA only, no ZATCA. ETA_SUBMISSION_ENABLED=false.

## 14. DASHBOARDS
Hotel, Supplier, Carrier, Funder, Admin, HOVIN mobile. Design lock in Section 0.

## 15. ARABIC TRANSLATION — OPTION A
Decision (locked): Option A — Professional Human Translation + Glossary. NO AI-only translation. NO Option B / C for HV.
- T&Cs, Violations, ETA, Funding, Temp alerts, Onboarding consent = Human translation only, never AI-only.
- General UI = Human translation with locked glossary, no AI draft without human review.
- Glossary file: ar-glossary.json (locked terms, no synonyms; if a term is not there, stop and ask human, do not translate).
- Font stays Plus Jakarta Sans for both languages.

TODO (all PENDING, none DONE — plan only, do not build yet):
1. PENDING — Create locked glossary file: ar-glossary.json + glossary.md — Terms below, no synonyms allowed.
2. PENDING — Create i18n structure: en.json + ar.json, all strings via keys t("po.create"), no hard-coded strings in code.
3. PENDING — Add language switch: English / Arabic, persisted per user, RTL when ar, LTR when en.
4. PENDING — Implement RTL correctly: dir="rtl" on <html> when lang=ar, use logical properties (margin-inline-start, not margin-left). Do NOT flip with CSS transform.
5. PENDING — Add product / category dual fields: name_en + name_ar, category_en + category_ar. Never overwrite name_en. Search works in both languages.
6. PENDING — Implement mixed-content rule: Every English / number token in Arabic sentence wrapped in <span dir="ltr">. PO numbers, SKU, Barcode, GTIN, UUID, temp, weight, price stay LTR.
7. PENDING — Numbers: Use Western digits 0-9 in both languages for PO, temp, weight, price. Do NOT use Arabic-Indic digits ٠-٩ for numbers in PO / temp / price.
8. PENDING — Human translator task: Hire / assign one Arabic translator (Egyptian, food / hospitality / procurement background). Translator translates glossary first, then all strings. Agent does NOT translate.
9. PENDING — Human review gate: No Arabic string goes live without translator approval + human gate. Ghost checks: brand names still English, PO numbers still LTR, glossary terms used, no invented synonyms.
10. PENDING — QA checklist per Arabic screen: Layout not broken, numbers not flipped, brand names still English, PO number + temp + status correct, button text fits, alert shows PO + temp + status correctly.
11. PENDING — Legal / Safety gate: T&Cs, Violations, ETA, Funding, Temp alerts, Onboarding consent must be human-translated + lawyer reviewed before release. No AI translation for these.

Glossary (LOCKED): PO -> أمر شراء; RFQ -> طلب عرض سعر; GRN -> إشعار استلام البضاعة; Invoice -> فاتورة; Funding -> تمويل; Credit Line -> خط الائتمان; Temp HOLD -> تعليق بسبب الحرارة; REJECT -> مرفوض; HOLD -> معلق; Zero Defect -> بدون عيوب; Buffer -> احتياطي; Supplier -> مورد; Carrier -> شركة شحن; Funder -> جهة التمويل; Hotel -> فندق; Marketplace -> السوق; Weekly Price Map -> خريطة الأسعار الأسبوعية; Onboarding -> التسجيل; Support -> الدعم; Alert -> تنبيه; Violation -> مخالفة; Appeal -> اعتراض.

NEVER TRANSLATE (Latin script, LTR inside RTL): HotelsVendors, HOVIN, HV, brand names, company / supplier / hotel legal names, SKU, Barcode, GTIN, UNSPSC code, UUID, PO / RFQ / Invoice numbers, ETA UUID, person names as in ID, kg, °C.
ALWAYS TRANSLATE (Arabic, RTL, with glossary): main titles, navigation, workflow steps, buttons, messages, alerts, violations, onboarding questions, help, empty states, error states, product display names (name_ar), category names (category_ar).

## 16. WHAT OPENCODE MUST DO — AS ONE SYSTEM
1. Restore Marketplace to full, real, every category, verify counts, prevent wipe, staging first.
2. Build Weekly Price Map + connect to Bidding + Price-Down.
3. Build HV Inbox + HV WhatsApp only (Onboarding + Support + Notifications) + Masking + Ghost. DO NOT build WhatsApp ordering / bidding / user-to-user messaging.
4. Build Alerting Engine + connect to Temp, 3-Way Match, Overdue, Bypass, Credit, Funding.
5. Build Violations Engine + Preventive + Detective + Corrective matrix.
6. Build Referral (anti-fraud, reward on real action).
7. Build Phase 1: Supplier Stock Upload, Hotel Integration stub + Excel / manual, Carrier + Driver Code, Funder check, HOVIN GPS + Temp + BLE, HOVIN Scanner, RFQ blind + matrix + BAFO + award per line, split cold + dry.
8. Verify end-to-end as one chain.
9. Verify with real visible output on staging 3060, production 3008 stays online.

Show less

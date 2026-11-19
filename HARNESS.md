# HARNESS — Agent Flow — Source of Truth

Flow for EVERY material action:
Plan -> Execute (draft only) -> Ghost Review -> Verify -> Audit -> Human Gate -> Release

- Agents NEVER decide alone. Agents FIND best to be done, PRESENT evidence + % math, WAIT for human approval. Auto-approve = OFF.
- No agent releases directly. No agent pays, approves, publishes, sends money without human gate.
- Orchestrator / Supervisor: One supervisor, assigns tasks, collects evidence, runs debate.
- Shared Memory: One memory for all agents.
- Ghost per module: Challenges, does not approve.
- Verifier / Auditor Gate: Re-calculates math, checks evidence, tenant isolation, sequence, 3-Way Match, temp, barcode, credit line. If fail, BLOCK.
- Human Gate: Human sees 2 best options, Approves / Changes / Skips. Decision logged, audit cannot be edited.
- Debate: 5 agents present evidence + % math, challenge round, Compliance can BLOCK, output 2 best options to human.

Design Lock:
- Font: Plus Jakarta Sans — headings + body, everywhere.
- Colors: #f1f0e8, #1a222b, #141516, #e3eef7 / #9dc3e6, #5B92FE / #3f78e0, green verified, red destructive.
- Font: **Plus Jakarta Sans** only — headings + body, everywhere. No Archivo, Source Sans 3, or any other non-Jakarta sans family.
- Layout: 1320px, 4pt grid, SaaS dense.
- Do NOT touch www.hotelsvendors.com homepage / marketing page. Dashboards / interface only.

Locked files — NEVER delete / rewrite:
po-journey-orchestrator.ts, role-assistants.ts, PO Journey API, POJourneyEvent, dual-price-engine.ts, factoring-gate.ts, lib/eta/signer.ts
ETA_SUBMISSION_ENABLED=false. 1 ETA UUID = 1 factoring, Egypt ETA only, no ZATCA.
No mock data. No hard-coded PO-1042 / Chicken. Read schema.prisma for field names.

## Section 15 — ARABIC TRANSLATION — OPTION A

Decision (locked, do not change): **Arabic Translation = Option A: Professional Human Translation + Glossary.**
- NO AI-only translation. NO Option B / C for HV.
- T&Cs, Violations, ETA, Funding, Temp alerts, Onboarding consent = Human translation only, never AI-only.
- General UI = Human translation with locked glossary, no AI draft without human review.

### TODO (all PENDING, none DONE — plan only, do not build yet)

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

### Glossary (LOCKED — copy exactly, do not invent synonyms)
- PO -> أمر شراء
- RFQ -> طلب عرض سعر
- GRN -> إشعار استلام البضاعة
- Invoice -> فاتورة
- Funding -> تمويل
- Credit Line -> خط الائتمان
- Temp HOLD -> تعليق بسبب الحرارة
- REJECT -> مرفوض
- HOLD -> معلق
- Zero Defect -> بدون عيوب
- Buffer -> احتياطي
- Supplier -> مورد
- Carrier -> شركة شحن
- Funder -> جهة التمويل
- Hotel -> فندق
- Marketplace -> السوق
- Weekly Price Map -> خريطة الأسعار الأسبوعية
- Onboarding -> التسجيل
- Support -> الدعم
- Alert -> تنبيه
- Violation -> مخالفة
- Appeal -> اعتراض

### NEVER TRANSLATE — stays exactly as is, Latin script, LTR inside RTL
- HotelsVendors, HOVIN, HV
- Brand names, company legal names, supplier legal names, hotel legal names
- SKU, Barcode, GTIN, UNSPSC code, UUID, PO / RFQ / Invoice numbers, ETA UUID
- Person names as in ID / trade license
- Units codes: kg, °C, SKU, PO, GRN — keep abbreviation, with Arabic label next to it if needed: GRN (إشعار استلام)

### ALWAYS TRANSLATE — Arabic, RTL, with glossary
- Main titles, navigation, workflow steps, buttons, messages, alerts, violations, onboarding questions, help, empty states, error states
- Product display names (name_ar), Category names (category_ar)
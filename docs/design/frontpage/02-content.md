# Front page — final EN / AR copy deck

Status: content deck for implementation. No application code.
Scope: front page only. Voice: executive, precise, calm, commercially useful.
Rulings applied: (a) pricing-mechanism wording per the brief; (b) the banned legacy title removed; (c) stage cards keep one layout; (f) no savings promises; (g) one consolidated sample-data disclosure.

How to read this deck:
- `OPEN-xx` = claim needs legal or operations confirmation before release.
- All figures are illustrative sample values, not live Solver output. No savings are claimed.
- Arabic uses Western digits. Keep `EGP`, `ETA`, `GRN`, `PO`, `INV`, `HOVIN`, `Solver`, `Tax UUID`, `SAP`, `Odoo` and `API` in Latin where shown. Wrap each Latin/number token in `<span dir='ltr'>…</span>` in RTL layout.
- Top-nav destinations for Hotels and Suppliers are preserved; only labels change.
- One disclosure only: section 9. No sample-data tags inside individual widgets.
- Glossary anchors: `PO` = أمر شراء; `GRN` = إشعار استلام البضاعة; `INV` = فاتورة; Credit line = خط الائتمان.

## 0. Global navigation and shell

| Section id | English | Arabic | Notes |
|---|---|---|---|
| nav.hotels | For Hotels | للفنادق | Top nav label only. Preserve href `/solutions/hotels`. |
| nav.suppliers | For Suppliers | للموردين | Top nav label only. Preserve href `/solutions/suppliers`. |
| nav.catalogue | Catalogue | الكتالوج | Preserve existing `/catalog` path. |
| nav.hovin | HOVIN | HOVIN | Preserve existing `/hovin` path. |
| nav.language | العربية | English | Existing toggle labels; keep behaviour. |

## 1. Hero

| Section id | English | Arabic | Notes |
|---|---|---|---|
| hero.h1 | The full procurement system built for Egyptian hotels. | نظام المشتريات الكامل المبني للفنادق المصرية. | H1. Approved 29 Nov hero. |
| hero.sub | Approve your orders in one tap from your mobile app. | اعتمد طلباتك بلمسة واحدة من تطبيق الموبايل. | Approved subline. |
| hero.tagline | Integrated with your ERP. | متكامل مع نظام الـ ERP لديك. | Approved tagline. |
| hero.cta.hotels | Hotels | الفنادق | Primary button. Preserve href `/solutions/hotels`. |
| hero.cta.suppliers | Suppliers | الموردون | Secondary button. Preserve href `/solutions/suppliers`. |
| hero.scrollHint | Scroll to open the plan | مرر لفتح الخطة | Scroll cue on the hero cover. |
| hero.cover.alt | Lounge seating and chandeliers inside a hotel | مقاعد وثريات داخل فندق | Keep existing hero image and composition at rest. |
| hero.supplierStrip.label | Listed suppliers on the HotelsVendors registry. Photos are the suppliers' own product shots. | موردون مدرجون في سجل HotelsVendors. الصور من منتجات الموردين. | One line only. No partnership or endorsement claim. |

## 2. Executive decision view — Solver

Sample record used across sections 2 and 5: `PO-2481 · Hurghada Resort · 3 lines`.
Values: plan net `EGP 97,965`; held `EGP 598`; VAT 14% `EGP 13,631`; total after hold `EGP 110,998`.
Interaction: property selection updates plan lines and totals; line selection updates "Why this plan" and the variance emphasis; exception selection updates the held amount. All values are sample.

### 2.1 Header and decision basis

| Section id | English | Arabic | Notes |
|---|---|---|---|
| exec.kicker | SOLVER · DECISION VIEW | سولفر · عرض القرار | Small caps kicker per UI spec §2.3-A. English keeps `SOLVER` Latin; Arabic uses the UI-spec transliteration. |
| exec.title | The plan before spend. | الخطة قبل الإنفاق. | Replaces the banned legacy title. Neutral decision statement per UI spec §2.3-A. |
| exec.badge | Awaiting approval | في انتظار الاعتماد | Product-state badge per UI spec §2.3-A; not a data disclaimer. |
| exec.basis | Selected from 6 sample offers per line against budget, credit and delivery calendar. | اختيرت من 6 عروض توضيحية لكل بند وفق الميزانية والائتمان وتقويم التسليم. | One line. Sample values. OPEN-01. |
| exec.inputsLabel | Decision inputs · demand, stock, calendar, budget, credit, offers | مدخلات القرار · الطلب، المخزون، التقويم، الميزانية، الائتمان، العروض | Micro-label above the input ribbon. |
| exec.propertyLabel | Choose a property | اختر عقارًا | Group label / aria label. |
| exec.property.hurghada | Hurghada Resort | منتجع الغردقة | Selectable property. |
| exec.property.sharm | Sharm Bay Hotel | فندق خليج شرم | Selectable property. |
| exec.property.cairo | Cairo Nile Suites | أجنحة النيل بالقاهرة | Selectable property. |

### 2.2 Input ribbon

| Section id | English | Arabic | Notes |
|---|---|---|---|
| exec.input.demand | Demand · 2,335 units | الطلب · 2,335 وحدة | Sample value. |
| exec.input.stock | Stock · 4 lines low | المخزون · 4 بنود منخفضة | Sample value. |
| exec.input.calendar | Calendar · 3 deliveries due | التقويم · 3 تسليمات مستحقة | Covers delivery calendar. |
| exec.input.budget | Budget · 82% committed | الميزانية · 82% ملتزم بها | Sample value. |
| exec.input.credit | Credit limit · within limit | خط الائتمان · ضمن الحد | Sample value. Glossary uses `خط الائتمان` for credit line. OPEN-07. |
| exec.input.offers | Supplier offers · 6 per line | عروض الموردين · 6 لكل بند | Sample value. OPEN-01. |

### 2.3 Plan lines

| Section id | English | Arabic | Notes |
|---|---|---|---|
| exec.plan.title | Plan lines | بنود الخطة | Panel heading. |
| exec.plan.col.item | Item | الصنف | Table column. |
| exec.plan.col.qty | Qty | الكمية | Table column. |
| exec.plan.col.unit | Unit | الوحدة | Table column. |
| exec.plan.col.lead | Lead | التسليم | Table column. |
| exec.plan.col.total | Line total | إجمالي البند | Table column. |
| exec.plan.col.status | Status | الحالة | Table column. |
| exec.plan.row.towels | Bath towels 70×140 · 200 · EGP 168 · 5d · EGP 33,600 · Ready | مناشف حمام 70×140 · 200 · EGP 168 · 5 أيام · EGP 33,600 · جاهز | Exact line status. Sample values. |
| exec.plan.row.linen | Bed linen 300TC · 135 · EGP 299 · 4d · EGP 40,365 · Short 2 · Held for review | طقم ملاية 300TC · 135 · EGP 299 · 4 أيام · EGP 40,365 · ناقص 2 · معلّق للمراجعة | Exact badge. Sample values. |
| exec.plan.row.shampoo | Shampoo 30 ml · 2,000 · EGP 12 · 2d · EGP 24,000 · Matched · ETA | شامبو 30 مل · 2,000 · EGP 12 · 2 أيام · EGP 24,000 · مطابق · ETA | Exact badge. Sample values. |

### 2.4 Why this plan

| Section id | English | Arabic | Notes |
|---|---|---|---|
| exec.why.title | Why this plan | لماذا هذه الخطة | Panel heading. |
| exec.why.summary | Selected on total subject to budget, credit and delivery constraints (sample). | اختيرت وفق الإجمالي مع مراعاة قيود الميزانية والائتمان والتسليم (عينة). | One-line summary above the line rationales. No promise. OPEN-01. |
| exec.why.towels | Lowest valid total among the compared sample offers inside the 5-day window. No receiving exception on this line. | أقل إجمالي صالح بين العروض التوضيحية المقارنة داخل نافذة 5 أيام. لا استثناء استلام في هذا البند. | One-line rationale. Scoped to sample offers. OPEN-01. |
| exec.why.linen | Held: receiving is 2 units short of both the order and the invoice. EGP 598 stays held until the dock exception is cleared. | معلّق: الاستلام ناقص وحدتين عن أمر الشراء والفاتورة. يبقى 598 جنيهًا معلّقًا حتى إغلاق استثناء الرصيف. | One-line rationale. Sample arithmetic. |
| exec.why.shampoo | Matched across purchase order, receipt and invoice. ETA fields reconcile before settlement. | مطابق بين أمر الشراء والاستلام والفاتورة. تتطابق حقول ETA قبل التسوية. | One-line rationale. OPEN-05. |
| exec.why.tokens.towels | Valid plan · 5-day lead · No exception | خطة صالحة · تسليم 5 أيام · لا استثناء | Token row. |
| exec.why.tokens.linen | 2 units short · EGP 598 held · Awaiting sign-off | ناقص وحدتين · 598 جنيهًا معلّقة · في انتظار الاعتماد | Token row. |
| exec.why.tokens.shampoo | PO = GRN = INV · No variance · ETA matched | PO = GRN = INV · لا فروق · ETA مطابقة | Token row. |

### 2.5 Variance ledger

| Section id | English | Arabic | Notes |
|---|---|---|---|
| exec.variance.title | Variance ledger | سجل الفروق | Panel heading. |
| exec.variance.meta | PO · GRN · INV | PO · GRN · INV | Keep acronyms. Arabic context is in the title. |
| exec.variance.col.item | Item | الصنف | Table column. |
| exec.variance.col.po | PO | PO | Table column. |
| exec.variance.col.grn | GRN | GRN | Table column. |
| exec.variance.col.inv | INV | INV | Table column. |
| exec.variance.col.delta | Δ | Δ | Table column. |
| exec.variance.col.held | Held | معلّق | Table column. |
| exec.variance.row.towels | Bath towels 70×140 · 200 · 200 · 200 · 0 · 0 | مناشف حمام 70×140 · 200 · 200 · 200 · 0 · 0 | Sample values. |
| exec.variance.row.linen | Bed linen 300TC · 135 · 133 · 135 · −2 · EGP 598 | طقم ملاية 300TC · 135 · 133 · 135 · −2 · EGP 598 | Sample values. |
| exec.variance.row.shampoo | Shampoo 30 ml · 2,000 · 2,000 · 2,000 · 0 · 0 | شامبو 30 مل · 2,000 · 2,000 · 2,000 · 0 · 0 | Sample values. |
| exec.variance.exception | Dock exception · short 2 on bed linen; damaged units hold the same amount until GRN, PO and INV agree. | استثناء الرصيف · نقص 2 في أطقم السرير؛ وتحتفظ الوحدات التالفة بالمبلغ نفسه حتى تتطابق GRN وPO والفاتورة. | One line. OPEN-09. |

### 2.6 VAT and ETA

| Section id | English | Arabic | Notes |
|---|---|---|---|
| exec.vat.title | VAT and ETA | الضريبة وETA | Panel heading. |
| exec.vat.meta | 14% · Egyptian VAT | 14% · ضريبة مصرية | Panel meta. |
| exec.vat.planNet | Plan net · EGP 97,965 | صافي الخطة · EGP 97,965 | Sample value. |
| exec.vat.held | Held before settlement · EGP 598 | المعلّق قبل التسوية · EGP 598 | Sample value. |
| exec.vat.netAfterHold | Net after hold · EGP 97,367 | الصافي بعد التعليق · EGP 97,367 | Taxable base. OPEN-04. |
| exec.vat.vat | Egyptian VAT 14% · proportional · EGP 13,631 | ضريبة القيمة المضافة المصرية 14% · تناسبية · EGP 13,631 | Sample value. OPEN-04. |
| exec.vat.total | Total after hold incl. VAT · EGP 110,998 | الإجمالي بعد التعليق شامل الضريبة · EGP 110,998 | Sample value. |
| exec.vat.eta | ETA e-invoice · Matched · ETA | الفاتورة الإلكترونية ETA · مطابق · ETA | Exact badge. OPEN-05. |
| exec.vat.taxUuid | Tax UUID · reconciled before settlement | Tax UUID · مطابق قبل التسوية | OPEN-05 / OPEN-06. |

### 2.7 Approval and handoff

| Section id | English | Arabic | Notes |
|---|---|---|---|
| exec.approval.handoff | Handoff for approval | تسليم للاعتماد | Section label. |
| exec.approval.primary | Primary approver · Hotel GM | المعتمد الأساسي · المدير العام للفندق | Role label. |
| exec.approval.primaryStatus | Ready | جاهز | Readiness badge; primary has no held line. |
| exec.approval.deputy | Deputy approver · Finance Director | المعتمد البديل · المدير المالي | Role label. OPEN-03. |
| exec.approval.deputyStatus | Held — 1 exception | معلق — استثناء واحد | Derived: any held line makes the deputy held. OPEN-03. |
| exec.approval.gate | Exception review | مراجعة الاستثناء | Gate badge when a held line exists; use the ready state only when no held line. |
| exec.approval.note | Automated agents act only after approval; no order is issued before sign-off. | لا يتصرف الوكلاء الآليون إلا بعد الاعتماد؛ ولا يصدر أي أمر قبل الاعتماد. | One line. OPEN-02. |

## 3. Audience panels

| Section id | English | Arabic | Notes |
|---|---|---|---|
| audience.hotels.kicker | FOR HOTEL TEAMS | لفرق الفنادق | Kicker. |
| audience.hotels.title | One controlled route from need to receipt. | مسار منضبط واحد من الاحتياج إلى الاستلام. | Panel heading. |
| audience.hotels.body | Plan across properties, approve before spend and receive against the same order record. | خطط عبر العقارات، واعتمد قبل الإنفاق، واستلم مقابل سجل الطلب نفسه. | One line. |
| audience.hotels.link | Explore hotel workflows | استكشف مسارات الفنادق | Button / text link. |
| audience.supply.kicker | FOR THE SUPPLY NETWORK | لشبكة التوريد | Kicker. |
| audience.supply.title | Clear requirements. Traceable fulfilment. | متطلبات واضحة. تنفيذ قابل للتتبع. | Panel heading. |
| audience.supply.body | Suppliers, carriers and funders work from the purchase record without replacing hotel authority. | يعمل الموردون وشركات الشحن وجهات التمويل من سجل الشراء دون استبدال صلاحيات الفندق. | One line. Glossary terms used. |
| audience.supply.link | Explore supplier workflows | استكشف مسارات الموردين | Button / text link. |
| audience.eta | ETA e-invoice fields, reconciled before settlement. | حقول الفاتورة الإلكترونية ETA، تُطابق قبل التسوية. | Trust line. OPEN-05. |

## 4. Retired slide carousel — removed

`HomeSlideCarousel` is retired from the front page (UI spec D3). Its approve and invoice moments are absorbed into stage 02 (Approve) and stage 05 (Reconcile) of the five-stage flow. Do not implement a horizontal band or a separate two-card carousel.

## 5. Product tour — Request → Approve → Order → Receive → Reconcile

| Section id | English | Arabic | Notes |
|---|---|---|---|
| tour.kicker | THE PURCHASE RECORD, END TO END | سجل الشراء من أوله إلى آخره | Kicker. |
| tour.title | Five steps, one purchase record. | خمس خطوات، سجل شراء واحد. | Section heading. |
| tour.sub | Every step writes to the same record; no re-keying between teams. | كل خطوة تُسجّل على السجل نفسه؛ دون إعادة إدخال بين الفرق. | Subhead. |
| tour.tabs | Request · Approve · Order · Receive · Reconcile | طلب · اعتماد · طلبية · استلام · تسوية | Step navigation labels. |
| tour.step1.title | Request | طلب | Step 1. |
| tour.step1.body | Capture demand, specification and stock context. | سجّل الطلب والمواصفة وسياق المخزون. | One line. |
| tour.step1.mock.kicker | HURGHADA RESORT · HOUSEKEEPING | منتجع الغردقة · التدبير المنزلي | Mock kicker. |
| tour.step1.mock.item | 200 hotel bath towels · 70×140 | 200 منشفة حمام فندقية · 70×140 | Sample item. |
| tour.step1.mock.offers | 6 offers | 6 عروض | Sample count; matches the 6 offers per line. |
| tour.step1.mock.note | Active spec · 6 on hand · PO-2481 draft | مواصفة نشطة · 6 متاح · مسودة PO-2481 | One line. |
| tour.step2.title | Approve | اعتماد | Step 2. |
| tour.step2.body | Route the plan to the primary or deputy approver before an order is issued. | وجّه الخطة إلى المعتمد الأساسي أو البديل قبل إصدار الأمر. | One line. OPEN-03. |
| tour.step2.mock.kicker | SOLVER · DECISION VIEW | سولفر · عرض القرار | Mock kicker; matches the exec header. |
| tour.step2.mock.badge | Awaiting approval | في انتظار الاعتماد | Status badge; matches the exec header. |
| tour.step2.mock.po | PO-2481 | PO-2481 | Mock reference. |
| tour.step2.mock.rows | Net EGP 97,367; VAT 14% EGP 13,631; Total EGP 110,998; Primary Hotel GM · Ready; Deputy Finance Director · Held — 1 exception; Held EGP 598 · 1 line short; Open variance | الصافي EGP 97,367; ضريبة 14% EGP 13,631; الإجمالي EGP 110,998; المعتمد الأساسي · المدير العام للفندق · جاهز; المعتمد البديل · المدير المالي · معلق — استثناء واحد; معلق EGP 598 · بند واحد ناقص; فتح الفرق | Decision card; supplier masked. |
| tour.step2.mock.actions | Approve · Send back | اعتماد · إرجاع | Action labels. |
| tour.step2.mock.note | No order is issued until approval is recorded. | لا يصدر أي أمر حتى يُسجّل الاعتماد. | One line. OPEN-02. |
| tour.step3.title | Order | طلبية | Step 3. |
| tour.step3.body | Issue the PO with agreed quantities, units and prices. | أصدر أمر الشراء بالكميات والوحدات والأسعار المتفق عليها. | One line. |
| tour.step3.mock.kicker | ALL PROPERTIES · THIS WEEK | كل العقارات · هذا الأسبوع | Mock kicker. |
| tour.step3.mock.rows | Hurghada Resort · PO-2481 · Total EGP 110,998 · Confirmed · Awarded supplier; Sharm Bay Hotel · Total EGP 61,881 · Queued; Cairo Nile Suites · Total EGP 45,215 · Draft | منتجع الغردقة · PO-2481 · الإجمالي EGP 110,998 · مؤكد · المورد المُرسى; فندق خليج شرم · الإجمالي EGP 61,881 · في الانتظار; أجنحة النيل بالقاهرة · الإجمالي EGP 45,215 · مسودة | Three sample rows; single dataset; total PO values; "Awarded supplier" only from Order onward. |
| tour.step3.mock.note | PO-2481 · 200 towels, 135 bed linen sets and 2,000 shampoo units at agreed unit prices. | PO-2481 · 200 منشفة و135 طقم ملاية و2,000 عبوة شامبو بالأسعار المتفق عليها. | One line. |
| tour.step4.title | Receive | استلام | Step 4. |
| tour.step4.body | Record dock quantity and exceptions against the PO. | سجّل كمية الرصيف والاستثناءات مقابل أمر الشراء. | One line. |
| tour.step4.mock.kicker | GRN-0412 · PO-2481 | GRN-0412 · PO-2481 | Mock reference. |
| tour.step4.mock.rows | Bath towels · 200/200 · OK; Bed linen sets · 133/135 · Short 2; Shampoo 30 ml · 2,000/2,000 · OK | مناشف حمام · 200/200 · تم; أطقم ملاية · 133/135 · ناقص 2; شامبو 30 مل · 2,000/2,000 · تم | Three sample rows. |
| tour.step4.mock.note | Short 2 on bed linen · flagged before invoice release | نقص 2 في أطقم السرير · أُبلغ قبل إصدار الفاتورة | One line. |
| tour.step4.mock.evidence | Barcode scan · photo evidence | مسح الباركود · إثبات بالصورة | HOVIN evidence cue. |
| tour.step5.title | Reconcile | تسوية | Step 5. |
| tour.step5.body | Match PO, GRN and invoice; hold variances; reconcile the ETA Tax UUID before settlement. | طابق أمر الشراء وGRN والفاتورة؛ وعلّق الفروق؛ وطابق Tax UUID الخاص بـ ETA قبل التسوية. | One line. OPEN-05. |
| tour.step5.mock.kicker | AUDIT TRAIL | سجل التدقيق | Mock kicker. |
| tour.step5.mock.rows | PO-2481 ↔ GRN-0412 · Quantities checked; INV-2481 ↔ PO-2481 · VAT 14%; Bed linen · Short 2 · EGP 598 · Held for review | PO-2481 ↔ GRN-0412 · تم فحص الكميات; INV-2481 ↔ PO-2481 · ضريبة 14%; أطقم ملاية · ناقص 2 · EGP 598 · معلّق للمراجعة | Three sample rows. |
| tour.step5.mock.note | One record links PO, GRN and INV; the variance clears before settlement. | سجل واحد يربط PO وGRN والفاتورة؛ ويُغلق الفرق قبل التسوية. | One line. |
| tour.step5.mock.badge | Matched · ETA | مطابق · ETA | Exact badge. |

## 6. Category strip

Category names reuse existing `areas.*Short` keys; no new category claims.

| Section id | English | Arabic | Notes |
|---|---|---|---|
| categories.title | Hotel supplies, by category. | مستلزمات الفنادق، حسب الفئة. | Section heading. |
| categories.intro | Browse a category; compare supplier offers against the same requirement. | تصفح فئة؛ وقارن عروض الموردين على المتطلب نفسه. | One line. |
| categories.cta | Browse full catalogue | تصفح الكتالوج الكامل | Button / text link. |

## 7. Supplier network

| Section id | English | Arabic | Notes |
|---|---|---|---|
| supplier.kicker | SUPPLIER NETWORK | شبكة الموردين | Kicker. |
| supplier.title | Find suppliers on the HotelsVendors registry. | اعثر على موردين في سجل HotelsVendors. | Section heading. Replaces the unsubstantiated "biggest network" claim. |
| supplier.basis | Registry presence only — not a confirmed partnership, endorsement or completed onboarding. | وجود في السجل فقط — وليس شراكة مؤكدة أو تزكية أو تسجيلًا مكتملًا. | One line. OPEN-08. |
| supplier.cta | Browse registry | تصفح السجل | Button / text link. |
| supplier.status | Status: Directory listed | الحالة: مدرج في الدليل | Status line. |
| supplier.marks | Supplier names and product photos belong to their respective owners. | أسماء الموردين وصور المنتجات مملوكة لأصحابها. | One line. |

## 8. HOVIN

| Section id | English | Arabic | Notes |
|---|---|---|---|
| hovin.bandTitle | Receiving and ordering on mobile with HOVIN. | الاستلام والطلب من الهاتف مع HOVIN. | Band heading. Keep `HOVIN` Latin. |
| hovin.rail | Barcode · Camera · Exception · Ready | الباركود · الكاميرا · الاستثناء · جاهز | Evidence rail. |
| hovin.note | Dock teams scan, record and flag exceptions on the phone; buyers approve from the same purchase record. | يسجّل فريق الرصيف ويلتقط ويثبت الاستثناءات من الهاتف؛ ويعتمد المشترون من سجل الشراء نفسه. | One line. |
| hovin.item.dock.title | Dock receiving | استلام الرصيف | Item 1 title. |
| hovin.item.dock.body | Match each delivery line to its PO and attach photo evidence for exceptions. | طابق كل بند تسليم مع أمر شرائه وأرفق صورة إثبات عند وجود استثناء. | One line. |
| hovin.item.incoming.title | Incoming deliveries | التسليمات الواردة | Item 2 title. |
| hovin.item.incoming.body | See what is due, what has a variance and who handles it next. | اعرف المستحق وما به فرق ومن يتولاه بعد ذلك. | One line. |
| hovin.item.supplier.title | Add your supplier | أضف موردك | Item 3 title. |
| hovin.item.supplier.body | Add a supplier, search the catalogue and start a request from the app. | أضف موردًا، وابحث في الكتالوج، وابدأ طلبًا من التطبيق. | One line. |
| hovin.cta | Learn more about HOVIN | اعرف المزيد عن HOVIN | Text link. |

## 9. Single consolidated data-scope disclosure

Render once at the foot of the front page. Keep the two groups visually separate: one sample-data group, then a divided "not yet integrated" group. Each unintegrated module carries its own "Not connected" outline badge per UI spec §9.

| Section id | English | Arabic | Notes |
|---|---|---|---|
| disclosure.label | Data scope | نطاق البيانات | Section aria label / small heading. |
| disclosure.sample.label | Sample data | بيانات توضيحية | Group 1 label. |
| disclosure.sample.body | All screens, figures and records on this page are illustrative. | جميع الشاشات والأرقام والسجلات في هذه الصفحة توضيحية. | Group 1 body. One sentence. |
| disclosure.notIntegrated.label | Not yet integrated | غير مدمج بعد | Group 2 label, visually separated by a rule. |
| disclosure.notIntegrated.list | Solver engine integration (unintegrated) · SAP · Odoo · Accounting · API connectors | تكامل محرك Solver (غير مدمج) · SAP · Odoo · المحاسبة · موصلات API | Group 2 list. Render each as a separate item with a "Not connected" badge. Do not present as live. |
| disclosure.notIntegrated.badge | Not connected | غير متصل | Outline badge attached to each module. |
| disclosure.notLive | These modules are not presented as live. | لا تُعرض هذه الوحدات كوظائف مباشرة. | Closing line. |

## 10. OPEN claims for legal / ops confirmation

| ID | Claim in copy | Where | Why it needs confirmation | Interim until confirmed |
|---|---|---|---|---|
| OPEN-01 | "Selected on total subject to budget, credit and delivery constraints (sample)"; "lowest valid total among the compared sample offers"; "6 offers per line" | exec.why.summary, exec.why.towels, exec.basis, exec.input.offers | Confirm the Solver objective is a constrained total selection and that "lowest valid total" is defensible and not read as a price guarantee. | Keep sample labels; do not add savings claims. |
| OPEN-02 | "Automated agents act only after approval; no order is issued before sign-off." | exec.approval.note, tour.step2.mock.note | Confirm the autonomy boundary: what agents can draft, what requires human approval, and what audit trail exists. | Keep "no order before approval" as the firm statement. |
| OPEN-03 | "Deputy approver" role naming and delegation rules | exec.approval.deputy, tour.step2.body | Confirm deputy-approver role naming and delegation rules. Readiness is now derived: any held line → "Held — 1 exception". | Use "Deputy approver" only if the role exists in the product model. |
| OPEN-04 | Egyptian VAT 14% · proportional; net after hold as taxable base | exec.vat.netAfterHold, exec.vat.vat | Tax/legal must confirm the rate, the taxable base, proportional treatment of held amounts, rounding and invoice display rules. | Keep figures labelled as sample; no tax advice implied. |
| OPEN-05 | ETA e-invoice / Tax UUID reconciliation before settlement | exec.vat.eta, exec.vat.taxUuid, exec.why.shampoo, audience.eta, tour.step5.body | Confirm actual ETA integration status (sample vs live), what "reconciled" means, and whether it is a hard settlement gate. | Show ETA fields as designed workflow with the single disclosure; do not say "live". |
| OPEN-06 | "before settlement"; "held until the dock exception is cleared" | exec.vat.taxUuid, exec.why.linen, exec.variance.exception | Confirm the product does not promise settlement and that held/release language matches the actual settlement path. | Keep "review" and "reconcile"; avoid timing promises. |
| OPEN-07 | "Credit limit · within limit" | exec.input.credit | Confirm the credit-limit source, freshness and whether "within limit" is computed or only sample. | Keep as sample input only. |
| OPEN-08 | Supplier-directory listing basis | supplier.basis | Confirm the registry/listing definition and remove any date-based or "biggest" claim until verified. | Keep "catalogue or registry presence only". |
| OPEN-09 | Damaged units hold the same amount as short lines | exec.variance.exception | Ops must confirm the hold rule for damaged units and how the amount is calculated. | Keep as one-line description; no formula shown. |
| OPEN-10 | Native Arabic review of all revised strings | whole deck | New labels, especially "Held — 1 exception", "Exception review" and the scope note, need native review. | Ship English; treat Arabic as draft until reviewed. |

Remaining design/owner OPEN (carried from the gate, not copy claims):
- Top-nav direct links: `site-nav.tsx` is outside front-page scope; hero CTAs remain the direct paths.
- Dark-theme rendering confirmation.
- Supplier-identity masking confirmation, although the repository rule already requires masking in Request/Approve.

## 11. Strings to delete

- The banned legacy title, in English and Arabic — do not reintroduce.
- Repeated panel disclaimer: "Plan totals are sample data. VAT is not inferred for live invoices." / "إجماليات الخطة بيانات توضيحية. لا تُحتسب ضريبة القيمة المضافة للفواتير الفعلية تلقائيًا."
- Old bottom disclosure (replace, do not duplicate): "Screens on this page show sample data. Solver integration, SAP, Odoo, Accounting and API connectors are not live yet." / "تعرض الشاشات في هذه الصفحة بيانات توضيحية. تكامل Solver وتكاملات SAP وOdoo والمحاسبة وواجهات API ليست متصلة بعد."
- Repetitive micro-labels: "Sample data · not a live screen", "Sample data, not live", "PARTIAL", "PLANNED", "Scope review" wherever they sit inside a widget.
- Live-integration implication: "Integrated with your ERP." / "متكامل مع نظام الـ ERP لديك."
- Unsubstantiated scale claim: "Join the biggest supplier network for the hospitality sector in Egypt" / "انضم إلى أكبر شبكة موردين لقطاع الضيافة في مصر".
- Legacy/unused settlement promise: "48h Settlement & ETA", "48h requested", "48h route requested" and the `procurementStages` copy that carries them.
- Ruling (a) pricing-mechanism wording and any legacy pricing or offer strings; see the brief's guardrails. Do not reintroduce them.
- Savings / result promises: "Cost Reduction", "savings", percentage savings, "reduce costs", "guaranteed".
- Inconsistent legacy status strings: "Buyer authorization · Pending" beside "Confirmed"; "VAT 14% · illustrative" and "Matched · sample" (replace with the badge system and the single disclosure).

## 12. Gate resolution

| Gate item | Fix in this deck |
|---|---|
| 1. Pricing-mechanism wording | Reworded the "Rulings applied" line and the delete list; no banned pricing terms remain. |
| 2. Banned legacy title | Removed the literal string; the deck now refers only to "the banned legacy title". |
| 3. Exec header | Kicker "SOLVER · DECISION VIEW", title "The plan before spend.", badge "Awaiting approval"; the old badge and claim title deleted. |
| 4. Approval readiness | Deputy set to "Held — 1 exception"; gate set to "Exception review" because linen is held. |
| 5. Stage-02 first card | Replaced with the Decision card: Net EGP 97,367; VAT 14% EGP 13,631; Total EGP 110,998; Primary Hotel GM Ready; Deputy Finance Director Held — 1 exception; Held EGP 598 · 1 line short; Open variance. |
| 6. Supplier identity | Supplier names removed from Request/Approve and the public page; "Awarded supplier" used only from Order onward. |
| 7. Single dataset | Removed the off-dataset properties, document numbers and amounts; now Sharm Bay Hotel / Cairo Nile Suites with UI-spec figures; the offer count is corrected to 6. |
| 8. Unverified total claims | Replaced the unverified total claims with scoped sample language; no promise. |
| 9. Obsolete carousel | Deleted the slide-carousel section; noted its approve and invoice moments moved to stages 02 and 05 per UI spec D3. |
| 10. Single disclosure | Kept one consolidated sample-data disclosure with a separated not-yet-integrated list (Solver engine, SAP, Odoo, Accounting, API) and per-module "Not connected" badges. |

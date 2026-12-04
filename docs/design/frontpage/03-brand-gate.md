# Front-page redesign — Brand Guardian gate

File: `docs/design/frontpage/03-brand-gate.md`
Scope: front page only. LOCAL RENDER ONLY. No deploy, merge, push, commit, or application-code edits.
Inputs reviewed: `00-brief-context.md`, `01-ui-design.md` (743 lines), `02-content.md` (294 lines),
`DESIGN.md`, `components/marketing/home-hovin.module.css`,
`components/marketing/home-slide-carousel.module.css`.

---

## Final gate — after blocking fixes

**Verdict: APPROVED.**

The two blocking items from the previous re-gate are fixed and verified in the current files.

| Blocking item | Status | Verified evidence |
|---|---|---|
| Stage-03 order rows mixed total and net amounts | **RESOLVED** | `02:183` now uses total PO values for all three rows and labels each: Hurghada `Total EGP 110,998`; Sharm `Total EGP 61,881`; Cairo `Total EGP 45,215`. Arabic uses `الإجمالي` for all three. These match the §2.1 dataset (`01:74–76`). |
| Stage-02 header and deputy example | **RESOLVED** | `02:174` kicker is `SOLVER · DECISION VIEW`; `02:175` badge is `Awaiting approval`. `02:177` and `01:407` both show `Deputy: Finance Director · Held — 1 exception`. The UI spec header matches at `01:125`, `01:128`, `01:404`. |

Re-verified in the final pass: zero matches for fee/commission/charge language and the banned title;
no supplier names or off-dataset figures; one consolidated disclosure; palette and no-savings rules
intact; dataset arithmetic consistent.

### Final tally

- 11 required checks: **10 PASS / 0 FAIL / 1 OPEN**
- Additional brand/product-rule findings A–G: **7 PASS / 0 FAIL / 0 OPEN**
- Combined: **17 PASS / 0 FAIL / 1 OPEN**

The single OPEN item is the top-nav direct links, because `site-nav.tsx` is outside the allowed
front-page file list. It is not a blocker for the two deliverables: the hero CTAs to
`/solutions/hotels` and `/solutions/suppliers` are the guaranteed direct paths in this pass.

### Clearance

- **UI Designer deliverable (`01-ui-design.md`): cleared for Frontend Developer implementation.**
- **Content Creator deliverable (`02-content.md`): cleared for Frontend Developer implementation.**

No application code was edited, and no file other than this gate was touched.

---

## Gate history

The first gate found 7 FAIL / 3 OPEN. The first revision resolved the banned-language, banned-title,
supplier-masking, single-dataset, Decision-card and derived-neutral findings. The second re-gate left
two items: the stage-03 total/net mix (F) and the deputy example alignment (G). Both are now resolved.

### Prior findings — final status

| Finding | Final status | Evidence |
|---|---|---|
| Check 2 — fee / commission / charge | RESOLVED | Case-insensitive search returns no matches. Both docs use "pricing-mechanism wording" (`01:24`, `01:664`, `01:738`; `02:5`, `02:277`, `02:285`). |
| Check 3 — banned title | RESOLVED | No match for the literal title. Both docs refer only to "the banned legacy title" (`01:24`, `01:665`, `01:739`; `02:5`, `02:49`, `02:270`, `02:286`). |
| Check 5 — stage-02 Decision card | RESOLVED | `02:177` supplies Net EGP 97,367; VAT 14% EGP 13,631; Total EGP 110,998; Primary Hotel GM Ready; Deputy Finance Director Held — 1 exception; Held EGP 598 · 1 line short; Open variance. |
| Check 8 — telemetry / approval readiness | RESOLVED | `02:136` deputy "Held — 1 exception"; `02:137` gate "Exception review"; `02:50` "Awaiting approval"; `02:49` "The plan before spend." The old Ready/Held contradiction is gone, and the stage-03 rows now use a single total basis (`02:183`). |
| A — supplier identity | RESOLVED | No supplier name. `02:177` is marked "supplier masked"; `02:183` uses "Awarded supplier" only from Order onward; `02:188` and `02:194` carry no supplier name. |
| B — single dataset | RESOLVED | No off-dataset property, PO or amount. `02:170` "6 offers"; `02:183` uses Sharm Bay Hotel and Cairo Nile Suites with §2.1 totals. |
| C — Sharm numeric precision | RESOLVED | `01:413` "Sharm Bay Hotel · Net EGP 54,282 · Queued" matches §2.1 net after hold (`01:75`); `01:414` matches Cairo (`01:76`). |
| D — obsolete slide carousel | RESOLVED | `02:154` retired; `02:156` forbids a horizontal band or two-card carousel; `01:18`, `01:688` record the same. |
| E — derived neutrals | RESOLVED | `#F6F2EA` and `#D8D0C2` verified in the marketing CSS; correctly described as derived tints. |
| F — stage-03 total/net mix | **RESOLVED** | `02:183` all three rows are total PO values with `Total` / `الإجمالي` labels. |
| G — deputy example | **RESOLVED** | `01:407` now `Deputy: Finance Director · Held — 1 exception`, consistent with `01:205` and `02:177`. |

---

## 11 required checks

### 1. Palette — PASS

Only the HOVIN mauve/gold/cream family is proposed. `01` §7.1 defines the tokens (lines 487–496);
§7.2 forbids gradients and sheen (line 523); §7.3 replaces green/red status hues with shape +
weight + label (lines 529–538); §3.5 forbids the shiny repeated pattern (line 354). `#F6F2EA` and
`#D8D0C2` are documented as derived surface/border tints of `#EFEAE1` (lines 491–503) and are
verified in the current marketing CSS. No green, blue or indigo is proposed. The legacy green/red
hexes in `01:445`, `01:505` and `01:707` appear only as values to replace, not as the proposed
palette; the developer must not carry them forward.

### 2. Ruling (a): no fee / commission / charge language — PASS

A case-insensitive search across both documents returns no matches for the banned terms. The
revision consistently uses "pricing-mechanism wording" (`01:24`, `01:664`, `01:738`; `02:5`,
`02:277`, `02:285`). The rendered copy tables contain no pricing-mechanism text. PASS.

### 3. Ruling (b): banned title absent — PASS

A search for the title returns no matches. Both documents refer only to "the banned legacy title"
(`01:24`, `01:665`, `01:739`; `02:5`, `02:49`, `02:270`, `02:286`). The proposed title is "The plan
before spend." (`01:126`, `01:245`; `02:49`). PASS.

### 4. Ruling (c): slide cards identical size/layout — PASS

`01` §4.2 (lines 376–397) locks one identical StageCard frame for all five stages: same width,
height, radius, border, background, shadow, header bar, body padding and grid. `02` section 4
(lines 154–156) retires the old carousel and explicitly forbids a separate two-card band, so the
five stage cards are the only cards in scope and share one frame. PASS.

### 5. Ruling (d): dashboard main first card changes — PASS

`01` §4.3 (lines 399–417) defines the Decision card, and `02:177` supplies its copy: Net EGP
97,367; VAT 14% EGP 13,631; Total EGP 110,998; Primary Hotel GM Ready; Deputy Finance Director
Held — 1 exception; Held EGP 598 · 1 line short; Open variance. The old Supplier/Total/Reviewer
card is gone. PASS.

### 6. Ruling (f): no promised savings — PASS

No savings number or savings promise appears in rendered copy. `02:9` states "No savings are
claimed." The word "savings" appears only in the guardrail/delete-list lines (`01:24`, `01:666`,
`01:689`, `01:740`; `02:5`, `02:9`, `02:278`). The claim language is scoped: `02:89` says
"Selected on total subject to budget, credit and delivery constraints (sample)"; `02:90` says
"Lowest valid total among the compared sample offers"; `02:93` uses "Valid plan." OPEN-01 still
governs the defensibility of "lowest valid total," but the copy is no longer a promise. PASS.

### 7. Ruling (g): one consolidated disclosure — PASS

`01` §9 (lines 638–646) defines exactly one `HomeScopeNote` with two separated groups: sample
data, and "Not connected yet" for Solver engine integration, SAP, Odoo, Accounting and API
connectors, each with a "Not connected" badge. `02` §9 (lines 236–246) provides one disclosure
with the same separated list, a per-module "Not connected" badge (`02:245`) and the closing line
"Do not present as live." (`02:244`). No per-widget sample tag remains in proposed copy. PASS.

### 8. Brief rule 2: telemetry completeness — PASS

All required telemetry is present: inputs (`01` §2.3-C; `02` §2.2), why-it-won (`01` §2.3-E;
`02` §2.4), approval handoff and primary/deputy readiness (`01` §2.3-H; `02` §2.7), variance
GRN/PO/INV/held (`01` §2.3-F; `02` §2.5), net + 14% VAT (`01` §2.3-G; `02` §2.6), ETA/Tax UUID
(`01` §2.3-G; `02` §2.6) and interactive inspection (`01` §2.4). The original Ready/Held
contradiction is fixed: `02:136` is "Held — 1 exception" and `02:137` is "Exception review." The
prior stage-03 precision defect is also fixed: `02:183` now lists total PO values for all three
rows, each labelled `Total` / `الإجمالي` (110,998 / 61,881 / 45,215), matching `01:74–76`. PASS.

### 9. Brand voice — PASS

The deck states the right register (`02:4`: "executive, precise, calm, commercially useful"). Copy
is product-specific, not generic SaaS; no fake testimonials or invented customer metrics. The
unverified "It wins on total" and "lowest-total" phrasing is gone; `02:89–90` uses scoped sample
language. The stage-03 amount labels are now explicit and consistent. PASS.

### 10. Accessibility / RTL / reduced motion — PASS

Present and specific in the UI spec: reduced-motion fallback §3.3 (lines 327–336); contrast §8.3
(lines 586–597); 44px targets, focus-visible and keyboard maps §8.4 (lines 601–613); reduced
motion §8.5 (lines 617–622); Arabic RTL and logical properties §8.6 (lines 626–632). The content
deck adds the RTL `dir='ltr'` token rule (`02:10`). Native Arabic review remains OPEN-10
(`02:261`; `01:692`). PASS.

### 11. Top nav direct paths for Hotels and Suppliers — OPEN

`01:55–57` states `site-nav.tsx` is outside the allowed front-page file list; the hero CTAs to
`/solutions/hotels` and `/solutions/suppliers` remain the guaranteed direct paths. The top-level
nav links are explicitly an OPEN item (`01:687`). `02:19–20` preserves `nav.hotels` /
`nav.suppliers` labels and hrefs. Because the file is outside front-page scope, this is OPEN
rather than FAIL.

---

## Additional brand / product-rule findings

### A. Supplier identity masking — PASS

No supplier name remains. `02:177` is marked "supplier masked"; `02:183` uses "Awarded supplier"
only from Order onward; `02:188` and `02:194` carry no supplier name. This matches `01:371`,
`01:667` and `01:741`.

### B. Single sample dataset — PASS

No off-dataset property, PO number or amount remains. `02:170` is "6 offers"; `02:183` uses
Sharm Bay Hotel and Cairo Nile Suites with §2.1 totals; `02:188` uses 2,000/2,000 shampoo. The
dataset is consistent.

### C. Sharm numeric precision — PASS

`01:413` reads "Sharm Bay Hotel · Net EGP 54,282 · Queued", matching §2.1 net after hold
(`01:75`). `01:414` matches Cairo net after hold (`01:76`).

### D. Obsolete slide carousel — PASS

`02:154–156` retires the carousel and forbids a separate two-card band; `01:18` and `01:688`
record the same decision. No obsolete two-card copy remains.

### E. Derived-neutral assumption — PASS

`#F6F2EA` and `#D8D0C2` are verified in `components/marketing/home-product-tour.module.css`,
`home-hero-portfolio.module.css`, `homepage-editorial.module.css` and `home-hovin.module.css`.
They are correctly described as derived surface/border tints, not new brand colours.

### F. Stage-03 total/net labeling — PASS (resolved)

`02:183` now uses total PO values for all three rows and labels each `Total` / `الإجمالي`:
Hurghada 110,998; Sharm 61,881; Cairo 45,215. The prior mix of Hurghada total with Sharm/Cairo
net is gone. The figures match `01:74–76`.

### G. Decision-card deputy example — PASS (resolved)

`01:407` now reads `Deputy: Finance Director · Held — 1 exception`, consistent with `01:205` and
`02:177`. The old "Ready (or Held)" placeholder is gone.

---

## Non-blocking observations

- **Top-nav direct links** remain OPEN because `site-nav.tsx` is outside front-page scope; hero
  CTAs are the direct paths meanwhile (`01:55–57`, `01:687`).
- **Stage-to-stage amount basis.** `01:413–414` (stage-02 secondary rows) show net after hold and
  are labelled `Net`; `02:183` (stage-03 order rows) shows totals and is labelled `Total`. Both
  come from the single dataset and are correctly labelled, so this is not the old mix defect.
  Optional, non-blocking: an order-list caption such as "Order values shown as total PO incl.
  VAT" would make the stage change explicit for the developer.
- **Native Arabic copy review** (`01:692`; `02:261`, OPEN-10).
- **Dark-theme rendering confirmation** (`01:691`).
- **Supplier-identity masking confirmation** (`01:693`), although the repository rule already
  requires masking in Request/Approve.
- **Real Solver output and ETA/Tax UUID format** (`01:689–690`, `01:694`; `02` OPEN-01/05).

---

**Brand Guardian verdict:** APPROVED. The stage-03 total/net labeling and the stage-02
header/deputy alignment are resolved. All 11 required checks pass except the top-nav item, which
is OPEN only because `site-nav.tsx` is outside front-page scope. UI Designer and Content Creator
deliverables are cleared for Frontend Developer implementation. No application code was edited and
no file other than this gate was touched.

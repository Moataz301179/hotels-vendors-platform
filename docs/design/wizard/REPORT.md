# HotelsVendors signup wizard — pass 2 report

**AGENCY:** agency-agents frontend-developer+brand-guardian+ui-finish-gate-reviewer+reality-checker; skills multi-step-form-design+onboarding-wizard-design

**Scope:** `docs/design/wizard/` in the existing worktree. Local only — no deploy, no merge, no push, no network at render time. Pass 2 continued the pass-1 build after reading `CORRECTIONS.md` and re-verifying the build against all four binding corrections before capture.

**Final verdict:** Corrections 1–4 **PASS**. Build/copy brand gate **PASS**. Arabic RTL rendering **PASS on automated pixel + font-table evidence**, with the explicit caveat that no vision-capable or native-Arabic human sign-off was possible in this run (recorded under Failures). One real defect found and fixed (skip link). No false PASS is claimed for anything not measured.

---

## 1. Producer and reviewer per output

| Output | Producer | Reviewer(s) | Result |
|---|---|---|---|
| `index.html`, `styles.css`, `app.js`, `tokens.json`, `fonts/`, `assets/` | Pass-1 build; pass-2 fix by Frontend Developer (orchestrator applied) | Frontend Developer (source + DOM re-test), Brand Guardian (copy/build gate), Reality Checker (adversarial DOM/flow) | PASS |
| `shots/` — 42 PNGs (desktop 1280, mobile 390 EN, RTL mobile 390 AR; 7 screens × 2 tracks × 3 media) | Orchestrator capture harness (`capture.cjs`) | Reality Checker (screenshot integrity, dimensions, non-blank); Pixel audit (`analyze-pixels.py`, `reviews/pixel-audit.md`) | PASS |
| `dom-audit.json` — 42 rendered states | Orchestrator (`capture.cjs`) | Reality Checker independently re-rendered 28 states and cross-checked | PASS, 0 problems, 0 console errors |
| `visual-metrics.json` — 42 live geometry states | Orchestrator (`verify-visual.cjs`) | Reality Checker cross-checked target sizes/card sizes; no independent reviewer for every metric | PASS, 0 issues |
| `pixel-audit.json` + `reviews/pixel-audit.md` — Arabic/RTL pixel evidence | Orchestrator | Self-checked; no vision-capable independent reviewer available (see Failures) | PASS on measured criteria |
| `reviews/frontend-dev.md` | Frontend Developer | Orchestrator read and acted on the skip-link defect | 4/4 PASS + 1 defect |
| `reviews/brand-guardian.md` | Brand Guardian | Orchestrator read; Reality Checker corroborated copy rules | PASS with Arabic human-review caveat |
| `reviews/reality-checker.md` | Reality Checker | Orchestrator read | 4/4 PASS; Arabic pixel gate it could not run is covered by pixel audit |
| `REPORT.md` | Orchestrator | Reality Checker’s adversarial report is the independent review input | This document |

Note: the **UI Finish Gate Reviewer** produced no file because its tool call was rejected (see Failures). Its intended visual gate was replaced with the automated pixel/geometry gate above, and that limitation is stated rather than hidden.

---

## 2. Binding corrections — PASS/FAIL with screenshot evidence

### Correction 1 — Account screen asks only mobile + password twice; no name field; exact copy line — **PASS**

**Screenshots:** `desktop-supplier-5-account.png`, `mobile-supplier-5-account.png`, `rtl-mobile-supplier-5-account.png`, `desktop-hotel-5-account.png`, `mobile-hotel-5-account.png`, `rtl-mobile-hotel-5-account.png`.

- Both tracks show exactly three fields: **Mobile number**, **Password**, **Confirm password**. No name field is visible or present in the DOM.
- The exact line is rendered: “Just your mobile number and a password. Your name fills in automatically.” Arabic shots show the equivalent: “رقم جوالك وكلمة مرور فقط. يُملأ اسمك تلقائيًا.”
- `dom-audit.json` records account inputs as `mobile`, `password`, `confirm` for both tracks in EN and AR; no `name` input.
- The organisation name collected earlier is the company/hotel name, not the account-holder’s name; the only person-name fields are the explicitly labelled signatory fields required by correction 2.

### Correction 2 — Role, then can-sign/can-approve, before account; No branch collects name + mobile inline without adding a step — **PASS**

**Screenshots:** `{desktop,mobile,rtl-mobile}-supplier-3-role.png`, `…-supplier-4-approve-no.png`, `…-hotel-3-role.png`, `…-hotel-4-approve-no.png`.

- Order is visible on both tracks: name/company → role → signing/approval → account → SMS → verified.
- Supplier asks “Can you sign for the company?”; hotel asks “Can you approve spend?”.
- Selecting **No, someone else signs** expands **Signatory details** inline with **Their full name** and **Their mobile number**, plus the entered values in the screenshots.
- Progress remains **Step 3 of 5** on the approve screen; the No branch does not add a hidden step. Account is Step 4 of 5.
- Empty No-branch submit is blocked by validation (Reality Checker independently confirmed focus/validation on both fields).

### Correction 3 — Hotel hook leads with the solver — **PASS**

**Screenshots:** `desktop-hotel-1-hook.png`, `mobile-hotel-1-hook.png`, `rtl-mobile-hotel-1-hook.png`.

- H1: “One basket. Every supplier. The best total.”
- Body: “Build your basket once. The solver splits it across suppliers at the best total. Approve in one tap.”
- Beats: “Build once” / “Solver splits at the best total” / “Approve in one tap”.
- Arabic hook carries the same solver-led sequence with `Solver` LTR-isolated.
- No financing, fee, commission, charge, discount, or savings wording appears in the hotel hook or anywhere in the rendered flow.
- Nuance recorded honestly: the literal token “Solver” is in the hero body and first beat, not the H1. The H1 leads with the solver outcome (“One basket. Every supplier. The best total.”), which matches `DESIGN-SPEC.md`. Passed, not silently reinterpreted.

### Correction 4 — CHV000 only on the verified screen — **PASS**

**Screenshots:** all `…-1-hook` through `…-6-sms` shots contain no CHV000; `desktop-…-7-verified.png`, `mobile-…-7-verified.png`, `rtl-mobile-…-7-verified.png` show **CHV000** once inside the member-reference block for both tracks.

- `dom-audit.json`: CHV000 visible count = **0** on screens 1–6, **1** on verified, for both tracks in EN and AR.
- CHV000 is absent from `document.title`, meta description, every `[aria-label]`, every `[alt]`, every `[placeholder]`, progress labels, and live-region announcements. The verified live announcement says only “Account reference is shown below”, not the number.
- Source has one constant (`MEMBER_REFERENCE`) rendered only by `verifiedView()`; no other UI occurrence.

---

## 3. Screenshot inventory (42 / 42 captured)

Naming: `{desktop|mobile|rtl-mobile}-{supplier|hotel}-{1..7}-{slug}.png`. Desktop viewport 1280×900; mobile and RTL mobile 390×844 (phone edge-to-edge; measured phone box 390×844).

| Screen | Supplier | Hotel |
|---|---|---|
| 1 Hook | `…-supplier-1-hook.png` | `…-hotel-1-hook.png` (solver-led) |
| 2 Company / hotel-group name | `…-supplier-2-name.png` | `…-hotel-2-name.png` |
| 3 Role | `…-supplier-3-role.png` | `…-hotel-3-role.png` |
| 4 Can-sign / can-approve, **No branch open** | `…-supplier-4-approve-no.png` | `…-hotel-4-approve-no.png` |
| 5 Account / shared account | `…-supplier-5-account.png` | `…-hotel-5-account.png` |
| 6 SMS code | `…-supplier-6-sms.png` | `…-hotel-6-sms.png` |
| 7 Verified | `…-supplier-7-verified.png` | `…-hotel-7-verified.png` |

Each row exists in all three media: **desktop**, **mobile EN**, **rtl-mobile AR** = 7 × 2 × 3 = 42.

---

## 4. Verification evidence

- **Capture:** 42/42 shots, `problems: 0`, `console errors: 0`.
- **DOM audit (42 states):** lang/dir correct (`en/ltr`, `ar/rtl`), one H1 per screen, CHV000 0/1 gating correct, account inputs correct, no forbidden copy terms.
- **Live geometry (42 renders):** 0 issues; no horizontal overflow; no real tap target below 52 px (the earlier 1×1 hits were visually hidden radio inputs, not targets); role/sign cards equal height; inputs exactly 16 px; LTR tokens compute `direction: ltr` with `unicode-bidi: isolate`.
- **Pixel audit (14 EN↔AR pairs):** 0 issues. EN H1 ink left margin 24–25 px; AR H1 ink right margin 25–26 px; EN↔AR screenshot difference 4.02%–10.23%; all Arabic shots non-blank. Full table in `reviews/pixel-audit.md`.
- **Arabic font coverage:** all 43 unique Arabic code points used in `app.js` exist in both bundled Arabic fonts (0 missing); both fonts contain `init`, `medi`, `fina`, `rlig`, `liga` shaping features; both fonts report `loaded`; computed Arabic H1 family is `"Noto Naskh Arabic", "Source Serif 4", Georgia, serif`.
- **Copy/theme:** no fee, commission, charge, discount, savings, financing, funding, pricing, or “A plan the CFO can sign” variant in rendered EN/AR UI or build files; HOVIN tokens exact; serif display on editorial headline; no green/blue/indigo.
- **Accessibility fix:** skip link now focuses to 151×52 px with `clip: auto` (was permanently 1×1 because `.sr-only !important` overrode the focus styles).

---

## 5. Fixes applied in pass 2

1. **Skip link never visible on keyboard focus** — removed the conflicting `sr-only` class from the skip link in `index.html`; added `display: inline-flex`, `align-items: center`, and `min-height: 52px` to `.skip-link` in `styles.css`. Re-verified: focused size 151×52, `clip: auto`.
2. **Audit harness false positives** — `capture.cjs` now ignores visually hidden `choice-card__input` radios in the tap-target check and also scans placeholders for CHV000 leaks. Re-ran capture: `problems: 0`.
3. No copy or layout changes were needed for corrections 1–4; they already matched the binding requirements.

---

## 6. Skills applied

- **multi-step-form-design** — the flow is genuinely staged, not progress-theater: each step is a distinct decision, per-step validation blocks bad data, the progress count is honest (5 fixed steps), and the conditional “No, someone else signs/approves” branch is collected inline without inflating the step count. Mobile-first at 390 px with 16 px inputs and ≥52 px targets.
- **onboarding-wizard-design** — earned progressive disclosure: low-friction hook, one decision per screen, the value moment preserved (solver value on the hotel hook, gold-check verified screen at completion), no skip offered mid-account because account creation is required, and back navigation exists. The “ah-ha” moment is the verified screen and, for hotels, the solver framing.

---

## 7. Failures, gaps, and residual risks

1. **UI Finish Gate Reviewer did not run.** First call returned `Unknown agent type` for the unhyphenated display name; the retry with the valid `UI Finish-Gate Reviewer` type was rejected by tool permission. No `reviews/ui-finish-gate.md` exists. This is a recorded process failure, not a silent skip. Compensating gates: `visual-metrics.json` (42 live geometry states) and `pixel-audit.json` / `reviews/pixel-audit.md`.
2. **No vision-capable or native-Arabic human sign-off.** Brand Guardian and Reality Checker both explicitly declared they could not read PNGs; the orchestrator model also cannot accept image input. Arabic was therefore verified by measured pixels and font tables (alignment margins, pixel deltas, cmap coverage, shaping features), not by subjective inspection. This closes the “is Arabic actually rendered and RTL?” question with objective evidence, but it does **not** replace a native Arabic copy/visual review before production.
3. **“Your name fills in automatically” is copy-only in a static prototype.** The string is present as required; actual OS/browser autofill behaviour cannot be proven in this local static demo.
4. **Deep-link routes are intentionally unguarded** for capture/testing (`?track=…&screen=…`). The forward click-through order is correct; a manual deep link can bypass earlier steps. This is the capture affordance required by `SHARED-CONTEXT.md`, not a correction failure.
5. **Initial `dom-audit.json` had 12 tap-target false positives** from hidden radio inputs. The harness was corrected and re-run; current audit reports `problems: 0`. This is disclosed because the earlier artifact could otherwise be misread.

---

## 8. Recommendation

The four binding corrections are implemented and independently evidenced on both tracks in EN and Arabic. The build is ready for local review. Before any production handoff, have a native Arabic reviewer open `shots/rtl-mobile-*.png` and the live 390 px RTL flow, and confirm the “name fills in automatically” experience against the real app’s autofill behaviour.

# Frontend Developer review — signup wizard prototype

Reviewed locally against `http://127.0.0.1:4173/` (static `docs/design/wizard/`). No build, deploy, push, or out-of-worktree reads. Source read: `CORRECTIONS.md`, `app.js`, `index.html`, `styles.css`, `dom-audit.json`. Playwright DOM probes were run inline against Chromium headless shell at 390×844 and 1280×900, EN and AR.

## Verification summary

| # | Binding correction / check | Verdict |
|---|---|---|
| 1 | Account = mobile + password + confirm only; no name; exact EN line + AR equivalent | **PASS** |
| 2 | Role → can-sign (supplier) / can-approve-spend (hotel) before account; No branch collects signatory name+mobile inline, no extra step | **PASS** |
| 3 | Hotel hook leads with solver (basket once → solver splits at best total → approve in one tap); no financing | **PASS** |
| 4 | CHV000 only on verified; absent from hooks, title/meta/aria/alt/progress/placeholders/screens 1–6; no fee/commission/charge, no CFO plan title | **PASS** |
| 5 | Input 16px, tap targets ≥52px (excluding visually-hidden radios), equal role/sign cards, honest progress | **PASS on enumerated items** — see one real defect below (skip link) |

---

## Correction 1 — Account screen asks only mobile + password (twice); exact line present EN + AR

**PASS**

- Source: `accountView()` at `app.js:1386-1420` renders exactly three controls: `mobile` (`app.js:1396-1406`), `password` (`app.js:1407`), `confirm` (`app.js:1408-1416`). No `name` input anywhere in the form.
- Copy line is rendered from `screen.line` at `app.js:1394`.
  - EN: `app.js:118` → `"Just your mobile number and a password. Your name fills in automatically."`
  - AR: `app.js:448` → `"رقم جوالك وكلمة مرور فقط. يُملأ اسمك تلقائيًا."`
- DOM probe (supplier/hotel × en/ar): every account form contained exactly `mobile` (tel), `password` (password), `confirm` (password); `hasNameInput:false`; rendered copy matched the strings above verbatim.
- The earlier `name` screen is the organisation name, not a person name (supplier "Company name", `app.js:65`; hotel "Hotel or group name", `app.js:218`) and is a separate screen, so it does not contradict "no name field on the account screen".

## Correction 2 — Role then sign/approve before account; No branch inline, no extra step

**PASS**

- Screen order: `SCREENS = ["hook","name","role","approve","account","sms","verified"]` (`app.js:7`); `STEP_KEYS = ["name","role","approve","account","sms"]` (`app.js:8`).
- Submit order: name→role, role→approve, approve→account (`app.js:1836-1842`).
- Supplier question: "Can you sign for the company?" (`app.js:91`). Hotel question: "Can you approve spend?" (`app.js:244`).
- The No branch is inline in the same approve section (`approveView`, `app.js:1335-1384`); branch fields `signName` + `signMobile` at `app.js:1369-1379`; shown when `showBranch = item.approve === "no"` (`app.js:1339`); toggled by `handleChange` via `branch.hidden = item.approve !== "no"` (`app.js:1748-1751`).
- DOM probe (label click, the real user target):
  - supplier: role submit → `screen=approve` "Can you sign for the company?", step `3`; approve submit → `account`, step `4`.
  - hotel: role submit → `screen=approve` "Can you approve spend?", step `3`; approve submit → `account`, step `4`.
  - Selecting No → `#signatory-branch` `hidden:false`, `signName`/`signMobile` visible ("Their full name" / "Their mobile number"); progress stays `Step 3 of 5 - Signing` (supplier) / `Step 3 of 5 - Approval` (hotel) — **no extra step**.
  - Empty No submit blocks at step 3 and focuses `signName`; valid name+mobile proceeds to account at step 4 (URL `?…screen=account`).

## Correction 3 — Hotel hook leads with the solver; no financing

**PASS**

- Hotel hook source (`app.js:204-212`): H1 "One basket. Every supplier. The best total." (`app.js:206`); body "Build your basket once. The solver splits it across suppliers at the best total. Approve in one tap." (`app.js:207`); beats `["Build once","Solver splits at the best total","Approve in one tap"]` (`app.js:208`). Rail mirrors it (`app.js:191-193`).
- DOM probe (EN and AR) returned that exact heading/body/beat sequence (AR: `"سلة واحدة. كل الموردين. أفضل إجمالي."` / `"ابنِ سلتك مرة واحدة. يوزّعها Solver على الموردين بأفضل إجمالي. وافق بلمسة واحدة."`).
- Financing regex (`financ|funding|credit|instal|pay later|working capital|cash flow|loan`) returned 0 hits on rendered hook/rail.

## Correction 4 — CHV000 only on verified; no fee/commission/charge; no CFO plan title

**PASS**

- Single source constant `MEMBER_REFERENCE = "CHV000"` (`app.js:4`), rendered only in `verifiedView()` `ref-value` (`app.js:1491`). `grep` confirms no other literal `CHV000` in `app.js`, `index.html`, `styles.css`, or `tokens.json`.
- `index.html` `<title>`/`<meta name="description">` (`index.html:8-9`) contain no CHV000; header wordmark (`app.js:1149`) and progress labels (`app.js:1153-1183`) contain none.
- DOM probe across both tracks, screens `hook/name/role/approve/account/sms/verified`:
  - screens 1–6 (hook, name, role, approve, account, sms): body/title/meta/aria/alt/placeholder/progress CHV000 count = **0** on every screen.
  - verified: body count = **1**, `.ref-value` = `"CHV000"`; title/meta/aria/alt/progress still 0.
- `dom-audit.json` corroborates: `chvCount` 0 for all pre-verified screens and 1 on verified (e.g. supplier lines 67-166, hotel 172-270, all locales/repeats); `consoleErrors: []` (line 693).
- Fee/commission/charge/CFO scan: source grep of `app.js`/`index.html`/`styles.css` had 0 hits; a rendered-text scan of all screens × both tracks × EN/AR for `fee(s)/free/pricing/price/subscription/commission/charge/cost/trial/discount/savings/CFO/"a plan … sign"/financ(e|ing|ial)/funding/credit/instalment/pay later/working capital/cash flow` returned **0 hits**.
  - Note: the phrase "A plan the CFO can sign" appears only in `COPY-DECK.md` as a forbidden-string guardrail, never in shipped UI.

## Additional quality check 5 — 16px inputs, tap targets, equal cards, honest progress

**PASS on the enumerated criteria**, with one real defect outside the four corrections (skip link).

- Input font-size: `--hv-input-size:16px` (`styles.css:57`) applied via `.field__input { font-size: var(--hv-input-size) }` (`styles.css:648`). Measured **16px** on mobile, password, confirm at 390 and 1280.
- Tap targets (measured):
  - Back button 52×52 (`styles.css:266-272`), locale button 52×52 (`styles.css:315-317`), field inputs 342×52 (`styles.css:638-641`), password eye 52×52 (`styles.css:687-696`), link buttons 52 high (`styles.css:920-924`), primary buttons 342×52 (`styles.css:1089-1095`).
  - Role/sign cards are `<label>` elements 124–152px tall (see below) — the real tap surface. The 1×1 radio inputs (`styles.css:781-788`) are the only sub-52 targets, which the task explicitly says to ignore. `dom-audit.json` "problems" (lines 47-60) are exactly these `role:1x1` / `approve:1x1` radios, i.e. not real defects.
- Equal-size cards: within each screen all cards matched.
  - Supplier role: EN mobile 4×165×124; AR mobile 4×165×128; desktop 4×164×124.
  - Supplier sign: EN mobile 2×165×148; AR 2×165×128; desktop 2×164×148.
  - Hotel role: EN mobile 4×165×124; AR 4×165×152; desktop 4×164×148.
  - Hotel approve: EN mobile 2×165×148; AR 2×165×128; desktop 2×164×148.
- Progress honesty: fixed 5-step key list (`app.js:8`), `stepNumber()` (`app.js:798-800`), `renderProgress()` (`app.js:1158`). No branch stays at step 3 (probed before/after); account is step 4; verified is "Complete - 5 of 5".

---

## Real defects found

1. **Skip link is permanently hidden (1×1), even on keyboard focus — real accessibility defect.**
   - `index.html:14` uses `class="sr-only skip-link"`. The `.sr-only` rules use `!important` for `position/width/height/padding/clip/overflow` (`styles.css:173-183`) and win over the intended focus styles in `.skip-link` / `.skip-link:not(:focus)` (`styles.css:185-203`).
   - Playwright probe: at rest and after `Tab` focus, the anchor computed `width:1px; height:1px; position:absolute; clip:rect(0,0,0,0); overflow:hidden; padding:0` (`focused:true`). It never becomes visible.
   - Fix: drop `sr-only` from the skip link class (or scope `.sr-only` so it does not force `!important` on the skip link). If the ≥52px rule is applied to it, give the focused skip link `min-height:52px`.
   - Severity: low/medium (does not affect the four binding corrections; harms keyboard-only users).

No other defects found within corrections 1–4. No console errors.

## dom-audit.json review

- Corroborates corrections 1–4: account `inputNames` are `mobile/password/confirm` on both tracks and all locales; approve headings are "Can you sign for the company?" / "Can you approve spend?"; `chvCount` is 0 on screens 1–6 and 1 on verified.
- Its 12 `problems` entries (lines 47-60) are all `role:1x1` / `approve:1x1` radio inputs — expected and explicitly out of scope for the tap-target check.
- The audit does **not** independently test title/meta/aria/alt/placeholder for CHV000, so I added that probe; all 0 on screens 1–6.

## Final verdict

**4 of 4 binding corrections PASS.** Evidence is consistent between source and rendered DOM for both tracks and both locales. One real, non-binding defect remains: the skip link is never visible even when focused (`.sr-only` `!important` overrides `.skip-link` focus styles). It should be fixed, but it does not invalidate corrections 1–4.

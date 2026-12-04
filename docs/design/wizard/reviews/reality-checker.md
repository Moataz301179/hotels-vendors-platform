# Reality Checker — adversarial verification report

**Subject:** `docs/design/wizard/` local static prototype
**Date:** 2026-12-02
**Mode:** Local only. No deploy, no push, nothing read outside the worktree.
**Server:** `http://127.0.0.1:4173/` (serving `docs/design/wizard/`, verified by `<title>` and `app.js` body)
**Browser:** Playwright Chromium `chromium_headless_shell-1228`, `--no-sandbox`
**Default posture:** NEEDS WORK until evidence is overwhelming.

## Method (independent, not the prior agent's audit)

I did not trust `dom-audit.json` as a conclusion. I re-rendered the prototype myself and
cross-checked the JSON against live DOM/flow behaviour.

- Deep-linked **every screen** on **both tracks** in **EN and AR** (`?track=…&screen=…&locale=…`):
  2 tracks × 7 screens × 2 locales = **28 live renders**. For each I captured visible body
  text, `document.title`, `meta[description]`, every `[aria-label]`, every `[alt]`, every
  `[placeholder]`, the progress label + progressbar `aria-valuetext`, and all input
  `name`/`id`/`type`/`autocomplete`/hidden state.
- Walked both tracks **end-to-end by clicking** the real UI (hook → name → role → approve →
  account → SMS → verified), not just by URL.
- Exercised the **No branch** on both tracks: progress before/after, branch visibility,
  collected fields, empty-submit validation, and switching Yes↔No.
- Read source: `CORRECTIONS.md`, `SHARED-CONTEXT.md`, `dom-audit.json`, `index.html`,
  `styles.css`, all 1,953 lines of `app.js`, `capture.cjs`, `tokens.json`.
- Checked font assets (WOFF2 signatures) and screenshot integrity (dimensions + luminance
  variance to prove non-blank captures).
- Grepped UI files for banned wording in English **and** Arabic, and for currency/price
  literals.

## Evidence gap (declared, not papered over)

**I cannot read images with this model.** `Read` on the PNGs returns
`ERROR: Cannot read image (this model does not support image input)`. Therefore
**“Arabic actually rendered” is UNVERIFIED** and is **not** passed — exactly as instructed.
Supporting non-pixel evidence is recorded below, but it is not a substitute for looking at
the pixels.

---

## Item-by-item verdicts

### 1. Account screen = mobile + password twice only; no name field; exact copy; both tracks — **PASS**

Evidence (deep-link + DOM):
- Supplier account inputs: `mobile:tel`, `password:password`, `confirm:password` — exactly 3.
- Hotel account inputs: identical — exactly 3.
- No `name`, `given-name`, or `family-name` input; no input with “name” in name/id/placeholder;
  no hidden name field (`#screen-view` scanned, including hidden elements).
- Copy line rendered **verbatim** on both tracks:
  `Just your mobile number and a password. Your name fills in automatically.`

Strongest counter-evidence I could find:
- I deliberately deep-linked straight to `?screen=account` on both tracks and dumped the full
  `#screen-view` HTML. There is no concealed name input. Company/hotel name is collected on
  screen 2 and the *other signatory's* name is collected only in the No branch — both are
  mandated by other corrections, not a disguised account-name field.
- Nuance: the copy promises the name “fills in automatically,” but a static prototype has no
  autofill/profile mechanism and collects no account-holder personal name at all. The **string
  requirement passes**; the **autofill behaviour itself is unprovable locally** (see residual
  risks).

### 2. Role → can-sign/can-approve before account on BOTH tracks; No collects name + mobile; progress does NOT increase — **PASS**

Evidence (click-through, 390×844):
- Supplier: `name` (Step 1/5 – Company) → `role` (Step 2/5 – Your role) → `approve`
  (Step 3/5 – Signing) → `account` (Step 4/5 – Account) → `sms` (Step 5/5) → verified.
- Hotel: `name` (Step 1/5 – Hotel) → `role` (Step 2/5 – Your role) → `approve`
  (Step 3/5 – Approval) → `account` (Step 4/5 – Account) → `sms` (Step 5/5) → verified.
- Questions: supplier “Can you sign for the company?”; hotel “Can you approve spend?”.
- Selecting **No** reveals inline `signName:text` + `signMobile:tel`; progress text is
  byte-identical before and after on both tracks
  (`Step 3 of 5 - Signing` / `Step 3 of 5 - Approval`) — **no count increase**.
- Selecting **Yes** hides the branch; progress also unchanged.
- Empty No-branch submit is blocked on the approve screen with visible errors for **both**
  `signName` and `signMobile` (not decorative collection).
- Entered signatory values persist into state on the account screen.

Strongest counter-evidence:
- Routes are unguarded: a manual deep-link to `?screen=account` lands on Step 4/5 with empty
  state, bypassing role/approve. This is a capture/testing affordance explicitly required by
  `SHARED-CONTEXT.md` (“so Playwright can deep-link each screen”), and the **forward** journey
  order is correct. Flagging it as a residual prototype caveat, not a correction failure.
- Hotel No card reads “No, someone else signs” although the question is “Can you approve
  spend?” — this is the verbatim wording mandated by `CORRECTIONS.md`, so not a fail.

### 3. Hotel hook leads with the solver; no financing — **PASS**

Evidence:
- Hotel hook H1: `One basket. Every supplier. The best total.`
- Hook body: `Build your basket once. The solver splits it across suppliers at the best total.
  Approve in one tap.`
- Beats: `Build once` / `Solver splits at the best total` / `Approve in one tap`.
- Same solver-led copy in AR (`سلة واحدة…`, `يوزّعها Solver…`, `وافق بلمسة واحدة`).
- Forbidden-term scan across all 28 renders (body/title/meta/aria/alt/placeholder) for
  `fee(s)|commission|charge(s)|discount|savings|save|cheaper|CFO|financ*|funding|loan|interest|
  installment|pay later|working capital` → **no hits**. No currency/price literals in the UI.

Strongest counter-evidence:
- The literal token “Solver” is **not in the H1**; it appears in the hero body and the first
  beat. If “leads with the solver” is interpreted as “the word Solver must be in the headline,”
  this is arguably not literal. The solver concept does lead the hero body/beats and matches
  `DESIGN-SPEC.md` exactly, so I pass it with this explicit nuance.

### 4. CHV000 only on verified; absent everywhere else incl. title/meta/aria/alt/placeholders/progress — **PASS**

Evidence (28 independent renders):
- Body `CHV000` count = **1** on `verified` (both tracks, both locales); **0** on hook, name,
  role, approve, account, sms.
- `CHV000` count = **0** in title, meta description, all `[aria-label]`, all `[alt]`, all
  `[placeholder]`, progress label, and progressbar `aria-valuetext` on **every** screen,
  including verified.
- Verified live region says only “Account ready. Your member reference is shown below.” — no
  `CHV000` leak into the announcement.
- Source: single `MEMBER_REFERENCE = "CHV000"` used only by `verifiedView()`.

Strongest counter-evidence:
- None found in the UI. `CHV000` appears outside the UI only in docs (COPY-DECK/SPEC) and the
  single source constant — not in rendered non-verified screens.

### Additional gates

- **No fee/commission/charge wording:** **PASS** — no hits in EN or AR UI copy; no money-like
  strings (`[£$€]`, `AED|USD|GBP|SAR`, `\d.\d{2}`) in any rendered screen.
- **No “A plan the CFO can sign”:** **PASS in UI** — zero hits in `app.js`/`index.html`/
  `styles.css`/`tokens.json`/rendered text. The phrase appears only in docs describing the ban.
- **Savings marked illustrative:** **PASS by absence** — there are no savings, discount, or
  price numbers anywhere, so nothing needs an “illustrative” tag. This is vacuous, not positive
  proof of labeling.
- **Arabic actually rendered:** **UNVERIFIED** — cannot read screenshots (see evidence gap).
  Supporting programmatic evidence only: all 4 WOFF2 files have valid `wOF2` signatures;
  `document.fonts` reports `Noto Sans Arabic` and `Noto Naskh Arabic` **loaded**; `fonts.check()`
  true for both; computed H1/body font-family resolves to the Arabic families first; no U+FFFD
  replacement chars; AR H1 box is non-zero (342×38); `<html lang="ar" dir="rtl">`; RTL shots are
  390×844 and non-blank (stddev ≈21–25). **None of this proves glyphs are not tofu.**

---

## Discrepancy in the supplied `dom-audit.json`

`dom-audit.json` lists “sub-52px targets” as `role:1x1` and `approve:1x1`. This is a
**measurement artifact**: those are the visually hidden `<input type="radio">` elements
(`opacity:0; width:1px; height:1px; pointer-events:none`), not the tap target. The actual
tappable `<label class="choice-card">` surfaces measure **165×148–165×152** and account
inputs/buttons measure **342×52**, all ≥52px. The audit rule counts the hidden input and
therefore produces a false positive. Not a shippability blocker.

---

## Shippability assessment

- The **four binding corrections are implemented and independently verified** on live DOM and
  real click-through for both tracks: **4/4 PASS**.
- The claim **“the build is shippable” is NOT certified.** One required acceptance gate —
  Arabic pixel rendering — is **UNVERIFIED** because this model cannot view the screenshots.
- Residual risks (not correction failures): the “name fills in automatically” behaviour is
  asserted by copy but not demonstrable in a static prototype; deep-link routes are unguarded
  (intended for capture); no savings figures exist, so the illustrative rule is only vacuously
  satisfied.

## Final verdict

**Binding corrections: PASS (4/4) on DOM/flow evidence.**
**Overall shippability: NEEDS WORK / NOT CERTIFIED** — because Arabic rendering is UNVERIFIED,
which by the stated rules must not be passed. Once a human or vision-capable reviewer confirms
the RTL screenshots show real Arabic glyphs (no tofu) on both tracks, and the “name autofill”
claim is accepted as out-of-scope for a static demo, this can move to PASS.

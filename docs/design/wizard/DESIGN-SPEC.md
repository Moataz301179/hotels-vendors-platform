# HotelsVendors Signup Wizard - Design Spec (Local Prototype)

**Status:** implementation contract for the Frontend Developer. Local-only; no deploy, merge, push, or network calls at render.
**Scope:** Supplier and Hotel tracks, 7 screens each, EN LTR and AR RTL, 390x844 mobile and 1280-wide desktop.
**Sources of truth:** `CORRECTIONS.md` (binding content), `SHARED-CONTEXT.md` (tokens, screens, hard rules), `company/brand-voice.md` (premium editorial restraint), `hv-visual-design-system` (semantic tokens, focus, reduced motion), `multi-step-form-design` and `onboarding-wizard-design` (step/progress/ah-ha guidance).
**Rule:** if this spec and a skill conflict, `CORRECTIONS.md` wins, then `SHARED-CONTEXT.md`, then this file.

---

## 0. Non-negotiables

- **No green, blue, or indigo anywhere**, including focus, success, error, links, illustrations, and browser theme colours. The only chromatic accents are mauve and gold from the token table.
- **No fee wording anywhere**: no fee/fees, free, pricing, price plan, subscription, commission, charge, cost, trial, or "no fees". Do not add a pricing step, price badge, or savings claim.
- **The title "A plan the CFO can sign" is banned** in EN, AR, metadata, alt text, and comments. No close variant ("CFO-ready plan", "a plan finance can sign").
- **No financing on the Hotel hook**: no finance, financing, funding, credit, credit line, instalments, pay later, working capital, or cash-flow talk. The Hotel hook is the solver only.
- **CHV000 appears only on screen 7 (Verified).** Never in the hook, header, progress, placeholder, metadata, alt text, or an earlier screen. No other member reference is invented.
- **No name field on the account screen.** Mobile number + password + confirm password only. The exact copy line is in section 4C.
- **The No branch never adds a step.** Signatory name + mobile are collected inline on screen 4; the progress count stays 3/5.
- **Equal-size cards** for roles and Yes/No. What breaks the rule: auto-height cards, an icon or helper line on only one option, a longer label wrapping to an extra line, inline fields or errors inside one card, or different padding/type in one card.
- **Honest progress:** 5 counted data steps. The hook is a pre-step with no bar; Verified is completion with a full bar. Never show "1 of 7" or a count that changes when No is selected.
- No decorative gradients, glassmorphism, neon, pure-black panels, stock imagery, fake logos, fake testimonials, fabricated metrics, or illustrative savings numbers.
- No hidden fields that masquerade as autofill. The account copy is a statement of browser autofill behaviour, not a reason to add a name input.

---

## 1. Tokens, type, spacing

### 1.1 Colour tokens (HOVIN dark-mauve theme, exact; no substitutions)

| Token | Value | Use |
|---|---|---|
| `--hv-canvas` | `#202027` | page ground, phone screen ground, input fill |
| `--hv-surface` | `#262027` | cards, phone body, footer panel |
| `--hv-raised` | `#2B252D` | hover/selected cards, device bezel, inline panels |
| `--hv-accent` | `#4C404E` | primary button fill, pressed washes |
| `--hv-gold` | `#A67C1E` | focus ring, selected border, progress fill, verified check; **never small text** |
| `--hv-text` | `#EFEAE1` | primary text, headings, button labels |
| `--hv-text-2` | `#C9C0B2` | body secondary, labels, helpers, placeholders |
| `--hv-hairline` | `rgba(239,234,225,0.14)` | 1px borders, dividers, progress track |
| success | `var(--hv-gold)` | verified check only |

**Contrast guardrails:** text primary on surface is 13.3:1; secondary is 8.9:1; text on accent is 8.2:1. Gold is 4.19:1 on surface, so gold is non-text only (icons, borders, rings) or text >=24px. Gold at 12-16px would fail AA and is prohibited.
**Error colour:** no red is introduced. Invalid fields use a 1.5px `--hv-text` border + 16px `--hv-text` marker + explicit error copy. This keeps the palette exact and never signals success.
**Selected state:** `--hv-raised` fill + 1.5px `--hv-gold` border + 20px gold check. Gold is never used as a full-card flood.
**Shadow:** `0 24px 80px rgba(0,0,0,0.35)` only on the desktop phone frame; no glows or coloured shadows.

### 1.2 Type

| Role | Latin | Arabic | Size / line | Weight |
|---|---|---|---|---|
| Display XL (desktop editorial) | Fraunces, Georgia, serif | Amiri, "Noto Naskh Arabic", serif | 56/60, -0.02em | 400 |
| Display L (phone hook) | Fraunces | Amiri | 34/40, -0.015em | 400 |
| Display M (step H1) | Fraunces | Amiri | 28/34, -0.01em | 400 |
| Choice title | Plus Jakarta Sans | IBM Plex Sans Arabic | 17/24 | 600 |
| Body | Plus Jakarta Sans | IBM Plex Sans Arabic | 16/26 | 400 |
| Desktop editorial body | Plus Jakarta Sans | IBM Plex Sans Arabic | 18/30 | 400 |
| Editorial note | Plus Jakarta Sans | IBM Plex Sans Arabic | 14/22 | 400 |
| Helper / label | Plus Jakarta Sans | IBM Plex Sans Arabic | 13/19 | 500 |
| Micro / overline | Plus Jakarta Sans | IBM Plex Sans Arabic | 12/16, 0.12em uppercase | 600 |
| Button | Plus Jakarta Sans | IBM Plex Sans Arabic | 16/20 | 600 |
| Input | Plus Jakarta Sans | IBM Plex Sans Arabic | **16/22 exactly** | 400 |

- Bundle woff2 files in `fonts/`; no network. Latin and Arabic subsets only. `font-display: swap`.
- The large editorial/step headline is always the serif. Never use the sans for Display XL/L/M.
- Arabic headings use the Arabic serif, not a Latin fallback. Arabic letter-spacing is always `0`; line-height +0.1 over the Latin values. Arabic body is 16/28.
- Use tabular numerals for phone, code, progress label, countdown, and CHV000.

### 1.3 Spacing, radius, sizing

- Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. No off-scale spacing.
- Mobile gutter: 24. Desktop page gutter: 48. Phone content gutter: 24.
- Radius: inputs/cards/panels 12; buttons 12; phone screen 24; device frame 28; pills 999.
- Tap target: every interactive element >=52x52, including back, locale, password eye, resend, wrong-number, links.
- Inputs: exactly 16px font, min-height 52, padding block 14, padding inline 16 (56 at the password eye end).
- Touch spacing: >=8 between adjacent targets; >=12 between cards.

---

## 2. Layout composition

### 2.1 Desktop (1280 reference, 1280x900 capture)

- Page: `--hv-canvas`, min-height 100dvh, padding 48. Content max-width 1184, centred.
- 12-column grid, 24 gap. Left editorial `grid-column: 1 / span 5`, max text width 440. Right phone `grid-column: 6 / span 7`, phone centred.
- Right: device frame 422x876 (390x844 screen + 16px bezel) in `--hv-raised`, 28 radius, 1px hairline, phone shadow. Screen is `--hv-canvas`, 24 radius, 390x844 logical pixels. `position: sticky; top: 24px`.
- Left editorial, vertically centred: gold 24x2 rule, 12px overline "FOR SUPPLIERS" / "FOR HOTELS", serif Display XL, 18/30 body in `--hv-text-2` (max 46ch), three value beats, then a 14/22 "Why this step" note with a 2px gold inline-start border.
- On screens 2-7 the left rail keeps the track narrative and adds the screen-specific note from section 4D. On screen 1 the left rail is the primary hook; the phone repeats the compact hook for device context.
- At 1024-1279: same two columns with 32 page gutter and 20 gap; left text max 380, Display XL 44/50.
- At 768-1023: hide the editorial column, centre the phone frame, 24 margin.
- Below 768: remove the frame; the 390-wide mobile layout is edge-to-edge.
- No rotating carousel, autoplay, background video, or decorative illustration in either column.

### 2.2 Mobile (390x844)

- Use `100dvh`, `viewport-fit=cover`; honour `env(safe-area-inset-top/bottom)` with 12px fallback inner padding.
- Form screens: header 56 + progress block 32 = 88 before content. Content scrolls between header and sticky footer. Footer 84 + safe bottom (minimum 88).
- Hook screen: header 64, no progress block. Scrollable hook, sticky footer 108 + safe bottom including the CTA and a 13px "Already registered? Sign in" link (16 top + 52 CTA + 8 gap + 18 link + 14 bottom).
- Header: HotelsVendors wordmark inline-start. Use the approved bundled wordmark SVG if supplied (max width 150, height 34); otherwise a text wordmark "HOTELSVENDORS" 16px, 600, 0.08em tracking, `--hv-text`. Back button 52x52 on screens 2-6, inline-start before the wordmark, 20px chevron. Locale button 52x52 inline-end, shows the destination locale ("ع" in EN, "EN" in AR), `aria-label` updates.
- Progress block: 13/18 "Step 1 of 5 - Company" in `--hv-text-2`, inline-end aligned, 6px below header; 2px segmented track, 5 segments, 6px gaps, full content width; 6px below the track.
- Content: 24 gutters, top padding 16, bottom padding 112 + safe (so the footer never covers the last field).
- Footer: `--hv-surface`, 1px top hairline, 24 gutters, 16 top/bottom, primary button full width and 52 high. Optional secondary link above the button only where specified.
- Keyboard: use the visual viewport; footer stays above the keyboard. `scroll-padding-bottom: 140px`. Focused input scrolls into view; no content is hidden behind the keyboard.
- A 390 capture shows the phone edge-to-edge: no bezel, no rounded device frame, no browser chrome.
- Long content scrolls; the header/footer do not scroll. At 200% text zoom the layout may scroll vertically but must not clip or overflow horizontally.

### 2.3 RTL / Arabic

- Set `lang` and `dir` on `<html>` from `hv_locale` (`en`/`ar`) or `?locale=ar`. Persist `hv_locale` in `localStorage`.
- Mirror the two-column desktop grid: editorial on the right, phone on the left. Text alignment follows `start/end`, never hardcoded left/right.
- Mirror header order, back chevron, card check position, password eye, progress fill, and panel reveal direction. Do not mirror the gold check glyph or the eye glyph itself.
- Progress fills from the right in RTL. Segment 1 is still the first step.
- Phone numbers and the SMS code are `dir="ltr"`, `unicode-bidi: isolate`, tabular numerals; phone fields align to the inline-end edge of the RTL field.
- Any Latin token inside Arabic copy (HotelsVendors, Solver, CHV000) is wrapped in `<span dir="ltr">`. Since "Solver" has no approved Arabic glossary term, keep it LTR in AR and flag the AR string for human review per `ar-glossary.json`.
- Arabic copy in this spec is the design draft; glossary terms are used exactly, and the full AR set must pass human translation review before production.

---

## 3. Component specs

### 3.1 Progress indicator

- 5 segments, not 7. Hook has no bar. Verified shows 5/5 plus a gold check in the label.
- Visually: 13px label `Step N of 5 - {name}` + 2px track. Completed/current = gold; upcoming = hairline. Current segment may be 60% opacity gold only if needed; otherwise full gold.
- Semantics: `role="progressbar"`, `aria-valuemin="1"`, `aria-valuemax="5"`, `aria-valuenow`, `aria-valuetext="Step 2 of 5: Your role"`. Header label is not a duplicate live region.
- Animation: fill width 220ms ease-out; reduced motion instant. The No branch changes nothing in this component.
- Verified label: "Complete - 5 of 5" / "مكتمل - 5 من 5".

### 3.2 Step header

- Overline (track + step) 12/16, `--hv-text-2`, uppercase, 0.12em; gold 24x2 rule above it.
- H1 Display M, max 2 lines at 390, max 3 lines on desktop editorial. One `h1` per screen.
- Helper 13/19 or 16/26 in `--hv-text-2`, max 2 lines on mobile. Never put essential instructions only in placeholder text.
- Vertical rhythm: 12 overline-to-H1, 12 H1-to-helper, 24 helper-to-content.

### 3.3 Inputs

- Label above, 13/19, `--hv-text-2`; 8 gap; input 52 high, `--hv-canvas` fill, 1px hairline, 12 radius, 16px text, `--hv-text`.
- Placeholder `--hv-text-2` at full opacity; must not be the only label.
- Default: hairline border. Hover (pointer:fine): `--hv-text-2` border. Focus: 2px gold ring outside with 2px offset + gold border. Filled: hairline border, text primary. Error: 1.5px `--hv-text` border + 16px `--hv-text` marker + 13/19 error copy, `aria-invalid="true"`, `aria-describedby`.
- Disabled: opacity 0.55, no pointer events; used only while the form is submitting.
- Password eye: 52x52 button inside the field at inline-end, 20px eye, `--hv-text-2` -> `--hv-text`, `aria-pressed`, label "Show password"/"Hide password" (AR equivalents). Each password field has its own toggle.
- Mobile number: `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`, `dir="ltr"`, placeholder `+971 50 000 0000`.
- Input errors appear directly below the field, never as a top banner; focus moves to the first invalid field on submit.

### 3.4 Buttons

- Primary: 52 high, 12 radius, `--hv-accent` fill, `--hv-text` 16/20 600, full width in the footer/panel. Hover: 1px inset hairline. Pressed: 1px inset gold + 1px down. Focus: 2px gold ring outside, 2px offset. Disabled: opacity 0.45, no shadow. Loading: `aria-busy="true"`, label "Creating account..." / "Verifying..." / AR, 18px rotating ring in text-primary; reduced motion shows a static ring + label. Never delay the action with motion.
- Secondary: transparent fill, 1.5px hairline, text primary, 52 high. Hover `--hv-raised`; pressed inset gold; focus gold ring. Used for "Send new code" and inline-panel actions.
- Tertiary link: text button, min 52 high, `--hv-text-2` -> `--hv-text`, 1px gold underline on hover/focus, no small gold text. Used for "Wrong number?", "Resend code", "Already registered? Sign in".
- All buttons prevent double submit; Enter submits the current step; Escape closes an inline panel.

### 3.5 Choice cards (equal-size rule)

- Role grid: 2x2, 12 gap, equal column widths via `grid-template-columns: repeat(2, 1fr)`, equal heights via `grid-auto-rows: 1fr` + `align-items: stretch`. Min-height 88; 16 padding; 12 radius; `--hv-surface`; 1px hairline.
- Each role card: title 17/24 600 + one helper line 13/19 `--hv-text-2`. Every card has the same helper slot height (reserve 2 lines) even if the copy is one line.
- Yes/No: one row, 2 equal columns, 104 min-height, same padding and helper slot. Yes card: "Yes, I can" + helper "I sign for the company." / "I approve spend for the hotel." No card: "No, someone else signs" + helper "They'll be the signatory."
- Selected: `--hv-raised`, 1.5px gold border, 20px gold check at inline-end top; no size change. Hover: raised + hairline. Focus: gold ring outside. Disabled: opacity 0.5 only if the whole group is unavailable.
- Group error ("Choose one to continue.") sits below the grid, never inside one card.
- The inline "Other role" field and the No-branch fields appear **below** the grid/pair, never inside a card, so the cards stay equal.
- At 390, the role grid has 165px cards and the Yes/No pair has 165px cards; AR copy is tested for 2-line titles. No card may grow taller than its siblings.

### 3.6 Inline signatory branch (No on screen 4)

- Trigger: selecting "No, someone else signs". Reveal immediately below the Yes/No pair with a 16 top margin, a 2px gold inline-start rule, and a 12px caption "Signatory details".
- Fields stacked at 390: "Their full name" (autocomplete name) and "Their mobile number" (tel, LTR digits). Each input follows 3.3. 12 gap between fields.
- Helper below mobile: "We'll use these details for approval." No fee, no financing, no extra account promise.
- This is not a new screen and not a new step. Progress stays at 3/5. Back/Continue behaviour is identical to Yes.
- If No is selected and fields are empty on Continue, show field errors and focus the name field. If the user switches back to Yes, the branch collapses and its values are cleared; no hidden validation.

### 3.7 Password block (screen 5)

- Three fields only: mobile, password, confirm password. No name field, no company field, no role field.
- Password helper: "At least 8 characters." Confirm helper only appears on error or mismatch. Validate length and match on blur/continue, not on every keystroke.
- Exact copy line above the fields: "Just your mobile number and a password. Your name fills in automatically."
- Autofill: mobile `autocomplete="tel"`, passwords `autocomplete="new-password"`. Do not add a hidden name field.

### 3.8 SMS code (screen 6)

- One field only, 56 high, 16px, `inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength="6"`, `pattern="[0-9]*"`, `dir="ltr"`, centred, tabular, 0.35em letter-spacing. No six separate boxes.
- Helper names the destination number dynamically: "We sent a 6-digit code to +971 50 000 0000."
- Primary "Verify" / "تحقق". Resend row below: countdown 0:30 disabled; after 0:00 becomes a tertiary "Resend code". On resend, show an `aria-live="polite"` confirmation "A new code was sent to {number}." and restart the countdown.
- "Wrong number?" opens an inline disclosure below the resend row (not a new step): caption "Change number", mobile input prefilled, helper "We'll send a new code to this number.", secondary "Send new code", tertiary "Cancel". Focus moves into the input on open and back to the trigger on close. On send, close the panel and announce "Code sent to {number}." The progress stays at 5/5.
- Wrong code: field error "That code doesn't match. Check the SMS or resend." Use `role="alert"` on submit; do not clear the input automatically.

### 3.9 Verified screen (screen 7)

- Centred gold check: 64px circle, 3px `--hv-gold` ring, 3px gold check mark, transparent fill; 4.19:1 against canvas passes the 3:1 non-text requirement. No green.
- H1 "Your account is ready" Display M/L; subline "Supplier account verified." / "Hotel account verified." 16/26 secondary.
- Member reference block: label 12/16 "Member reference" + value `CHV000` in 24/32 600, `dir="ltr"`, tabular, `--hv-text`, on `--hv-raised`, 12 radius, 16 padding. This is the **only** CHV000 occurrence.
- Next-step block: 13/19 secondary label "Next" + 16/26 text "Add your company details" / "Add your hotel details", then primary CTA. No fee, no financing, no sales follow-up.
- Full 5/5 progress + "Complete"; no back button to the SMS screen (account is created); the browser back may return, but the screen offers only the next step.

---

## 4. Screen specs

### 4A. Supplier track, screens 1-4

| # | Route / step | Copy (EN exact) | Copy (AR draft) | Layout / behaviour |
|---|---|---|---|---|
| 1 | `#/supplier/hook` - pre-step, no progress | Overline: FOR SUPPLIERS. H1: **Sell to hotels that already know what they need.** Body: **Put your company in front of hotel buyers, with a catalogue they can specify from and requests that arrive with quantities and delivery dates.** Beats: Company profile / Catalogue / Specified requests. CTA: **Create supplier account.** Sub: About a minute. Mobile and password. Link: Already registered? Sign in. | Overline: للموردين. H1: **بِع للفنادق التي تعرف ما تحتاجه بالفعل.** Body: **ضع شركتك أمام مشتري الفنادق، بكتالوج يمكنهم التحديد منه، وطلبات تصل بالكميات وتواريخ التسليم.** Beats: ملف الشركة / الكتالوج / طلبات محددة. CTA: **إنشاء حساب مورد.** Sub: حوالي دقيقة. الجوال وكلمة المرور. Link: لديك حساب؟ تسجيل الدخول. | Mobile: typographic hook; no progress. Desktop: left editorial is primary; right phone repeats compact hook. No CHV000, no fee, no fake metrics. |
| 2 | `#/supplier/company` - 1/5 | H1: **What's your company called?** Helper: **This is the name hotels will see.** Label: Company name. Placeholder: e.g. Gulf Fresh Produce. CTA: **Continue.** | H1: **ما اسم شركتك؟** Helper: **هذا هو الاسم الذي ستراه الفنادق.** Label: اسم الشركة. Placeholder: مثال: الخليج للخضار الطازجة. CTA: **متابعة.** | One field, autocomplete organization, max 120 chars. Per-step validation on blur/continue. Enter submits. |
| 3 | `#/supplier/role` - 2/5 | H1: **What's your role?** Helper: **This sets your permissions. You can change it later.** Cards: Owner / founder (Sets up the company); Sales (Owns buyer relationships); Operations (Runs catalogue and orders); Other (Another role). CTA: **Continue.** | H1: **ما دورك؟** Helper: **يحدد هذا صلاحياتك. يمكنك تغييره لاحقًا.** Cards: مالك / مؤسس (يدير إعداد الشركة); مبيعات (يدير علاقات المشترين); عمليات (يدير الكتالوج والطلبات); أخرى (دور آخر). CTA: **متابعة.** | 2x2 equal cards. Other reveals a full-width "Your role" text field below the grid; no extra step. Group error if none selected. |
| 4 | `#/supplier/sign` - 3/5 | H1: **Can you sign for the company?** Helper: **Approval needs a named person. Tell us who signs.** Yes: **Yes, I can** / I sign for the company. No: **No, someone else signs** / They'll be the signatory. No branch: Signatory details / Their full name / Their mobile number / We'll use these details for approval. CTA: **Continue.** | H1: **هل يمكنك التوقيع عن الشركة؟** Helper: **الاعتماد يحتاج شخصًا محددًا. أخبرنا من يوقّع.** Yes: **نعم، أستطيع** / أوقّع عن الشركة. No: **لا، شخص آخر يوقّع** / سيكون هو الموقّع. Branch: بيانات الموقّع / الاسم الكامل / رقم الجوال / سنستخدم هذه البيانات للاعتماد. CTA: **متابعة.** | Equal Yes/No cards. No branch inline below, same 3/5 progress. If No + empty fields, field errors + focus name. Switching to Yes clears the branch. |

### 4B. Hotel track, screens 1-4

| # | Route / step | Copy (EN exact) | Copy (AR draft) | Layout / behaviour |
|---|---|---|---|---|
| 1 | `#/hotel/hook` - pre-step, no progress | Overline: FOR HOTELS. H1: **One basket. Every supplier. The best total.** Body: **Build your basket once. The solver splits it across suppliers at the best total. Approve in one tap.** Beats: Build once / Solver splits at the best total / Approve in one tap. CTA: **Create hotel account.** Sub: About a minute. Mobile and password. Link: Already registered? Sign in. | Overline: للفنادق. H1: **سلة واحدة. كل الموردين. أفضل إجمالي.** Body: **ابنِ سلتك مرة واحدة. يوزّعها <span dir="ltr">Solver</span> على الموردين بأفضل إجمالي. وافق بلمسة واحدة.** Beats: ابنِ مرة واحدة / يوزّع Solver بأفضل إجمالي / وافق بلمسة واحدة. CTA: **إنشاء حساب فندق.** Sub: حوالي دقيقة. الجوال وكلمة المرور. Link: لديك حساب؟ تسجيل الدخول. | Leads with the solver. No financing, no fee, no CHV000. The three beats are the only visual device. Desktop left editorial is primary; phone repeats compact hook. |
| 2 | `#/hotel/name` - 1/5 | H1: **What's your hotel or group called?** Helper: **Use the name your purchasing team uses.** Label: Hotel or group name. Placeholder: e.g. Al Noor Hospitality Group. CTA: **Continue.** | H1: **ما اسم فندقك أو مجموعتك؟** Helper: **استخدم الاسم الذي يستخدمه فريق المشتريات.** Label: اسم الفندق أو المجموعة. Placeholder: مثال: مجموعة النور للضيافة. CTA: **متابعة.** | One field, autocomplete organization, max 120 chars. Same validation as supplier company. |
| 3 | `#/hotel/role` - 2/5 | H1: **What's your role?** Helper: **This sets your permissions. You can change it later.** Cards: Procurement / purchasing (Buys and compares); F&B / kitchen (Specifies food and beverage); Operations / GM (Approves property spend); Other (Another role). CTA: **Continue.** | H1: **ما دورك؟** Helper: **يحدد هذا صلاحياتك. يمكنك تغييره لاحقًا.** Cards: المشتريات (يشتري ويقارن); الأغذية والمشروبات / المطبخ (يحدد الأغذية والمشروبات); العمليات / المدير العام (يعتمد مصروفات الفندق); أخرى (دور آخر). CTA: **متابعة.** | 2x2 equal cards. Other reveals a full-width text field below; no extra step. Group error if none. |
| 4 | `#/hotel/approve` - 3/5 | H1: **Can you approve spend?** Helper: **Approval needs a named person. Tell us who approves.** Yes: **Yes, I can** / I approve spend for the hotel. No: **No, someone else signs** / They'll be the signatory. No branch: Signatory details / Their full name / Their mobile number / We'll use these details for approval. CTA: **Continue.** | H1: **هل يمكنك اعتماد المصروفات؟** Helper: **الاعتماد يحتاج شخصًا محددًا. أخبرنا من يعتمد.** Yes: **نعم، أستطيع** / أعتمد مصروفات الفندق. No: **لا، شخص آخر يوقّع** / سيكون هو الموقّع. Branch: بيانات الموقّع / الاسم الكامل / رقم الجوال / سنستخدم هذه البيانات للاعتماد. CTA: **متابعة.** | Identical mechanic to supplier sign, with hotel wording. Equal cards; inline branch; 3/5 unchanged. No finance talk on this screen. |

### 4C. Shared screens 5-7 (both tracks)

| # | Route / step | Copy (EN exact) | Copy (AR draft) | Layout / behaviour |
|---|---|---|---|---|
| 5 | `#/{track}/account` - 4/5 | H1: **Create your account.** Copy line: **Just your mobile number and a password. Your name fills in automatically.** Labels: Mobile number / Password / Confirm password. Helpers: At least 8 characters. CTA: **Create account.** Micro: We'll text you a 6-digit code. | H1: **أنشئ حسابك.** Copy line: **رقم جوالك وكلمة مرور فقط. يُملأ اسمك تلقائيًا.** Labels: رقم الجوال / كلمة المرور / تأكيد كلمة المرور. Helper: 8 أحرف على الأقل. CTA: **إنشاء الحساب.** Micro: سنرسل رمزًا من 6 أرقام إلى جوالك. | **No name field.** 3 fields + per-field eye. Validate length + match on blur/continue. Mobile max 15 digits after +. Pressing Create account simulates 800ms loading, then SMS. |
| 6 | `#/{track}/sms` - 5/5 | H1: **Enter the code.** Helper: **We sent a 6-digit code to {mobile}.** Label: 6-digit code. CTA: **Verify.** Resend: Didn't get it? Resend in 0:30 / Resend code. Wrong number? Inline: Change number / We'll send a new code to this number. / Send new code / Cancel. | H1: **أدخل الرمز.** Helper: **أرسلنا رمزًا من 6 أرقام إلى {mobile}.** Label: رمز من 6 أرقام. CTA: **تحقق.** Resend: لم يصلك؟ إعادة الإرسال خلال 0:30 / إعادة إرسال الرمز. Wrong: رقم خاطئ؟ Inline: تغيير الرقم / سنرسل رمزًا جديدًا إلى هذا الرقم. / إرسال رمز جديد / إلغاء. | One field only. Wrong number is inline, not a step. Resend countdown + aria-live. Wrong code error stays inline. Simulated verify 800ms -> screen 7. |
| 7 | `#/{track}/verified` - complete | H1: **Your account is ready.** Sub: Supplier account verified. / Hotel account verified. Ref label: Member reference. Value: **CHV000** only here. Next: Add your company details / Add your hotel details. CTA: Supplier **Add company details**; Hotel **Add hotel details**. | H1: **حسابك جاهز.** Sub: تم التحقق من حساب المورد. / تم التحقق من حساب الفندق. Ref: مرجع العضوية. Value: **CHV000** only here. Next: التالي: بيانات شركتك / بيانات فندقك. CTA: **إضافة بيانات الشركة** / **إضافة بيانات الفندق**. | Gold check. Full 5/5 progress. CHV000 only here, LTR. No back to SMS; one next action. |

### 4D. Desktop editorial rail notes

| Screen | Supplier note | Hotel note |
|---|---|---|
| 1 Hook | The primary hook; phone repeats compact version. | The primary hook; phone repeats compact version. |
| 2 Name | "Buyers meet your company before they meet your catalogue." | "The property name is the first thing suppliers verify." |
| 3 Role | "The right role turns on the right permissions from the start." | "The right role turns on the right purchasing view." |
| 4 Sign / approve | "Approval is a human act. Name the human." | "Spend approval is a human act. Name the human." |
| 5 Account | "Mobile and password. Nothing else to remember." | "Mobile and password. Nothing else to remember." |
| 6 SMS | "A code proves the number belongs to you." | "A code proves the number belongs to you." |
| 7 Verified | "Verified. The next step is the details buyers use." | "Verified. The next step is the details suppliers use." |

---

## 5. States, validation, motion

### 5.1 State matrix

| State | Inputs | Primary button | Choice cards | Progress / links |
|---|---|---|---|---|
| Default | Canvas fill, hairline, label secondary, 16px | Accent fill, text primary | Surface, hairline, title + helper | Hairline track; secondary link |
| Hover (pointer:fine only) | Text-secondary border | 1px inset hairline, no lift | Raised fill | Link becomes text-primary |
| Focus | 2px gold ring + 2px offset; border gold | 2px gold ring outside on surface | Gold ring outside; no size change | Gold ring on links |
| Pressed | n/a | 1px inset gold, 1px down | Check appears only on selection | Segment fills |
| Filled / selected | Text primary value | n/a | Raised + 1.5px gold + gold check | Completed segments gold |
| Error | 1.5px text-primary border + marker + 13/19 copy | Label unchanged; submit revalidates | Group error below grid, no card resized | Error copy `role="alert"` where submitted |
| Disabled | Opacity 0.55, no pointer events | Opacity 0.45, no shadow | Opacity 0.5 only if group unavailable | Resend countdown disabled |
| Loading | Read-only, no spinner inside input | `aria-busy=true`, ring + "Creating account..." / "Verifying..." | n/a | Never block the label with motion |
| RTL | Logical padding; phone LTR digits | Same | Check top inline-end (left) | Fill from right |

### 5.2 Validation rules

- Validate on blur and on Continue; do not validate on every keystroke. Clear an error when the field becomes valid.
- Company/hotel name: required, trim, 2-120 chars.
- Role: required selection; Other requires a text value.
- Sign/approve: Yes requires nothing more. No requires full name (2-80) and mobile (8-15 digits with country code). No branch errors appear inline under each field.
- Account: mobile required and plausible E.164-ish (`+` optional, 8-15 digits); password >=8; confirm equals password. No name validation because no name field.
- SMS: required, exactly 6 digits. Wrong code = inline error, not a route change.
- On submit failure: focus the first invalid field/group; do not reset filled values; no toast-only errors.
- Success: only after the simulated 800ms submit; no optimistic verified screen.

### 5.3 Motion

- Durations: 120ms colour/border, 180ms opacity/route, 220ms progress fill, 800ms simulated loading. Easing `cubic-bezier(0.2,0.8,0.2,1)`. No springs, bounce, parallax, autoplay, looping, confetti, or cursor effects.
- Route enter: 180ms opacity + 8px translate from the inline-end direction; back reverses. Form content is readable at the first frame after the transition; no delayed fields.
- No-branch reveal: opacity 120ms, no height animation; reduced motion instant. It never delays Continue.
- Verified check: optional 160ms scale 0.96 -> 1 and stroke fade; reduced motion instant. No confetti.
- Loading spinner: 800ms linear only; reduced motion = static ring + label; the action is not delayed beyond the simulated request.
- `prefers-reduced-motion: reduce` sets all durations to 0ms, removes transforms, stops the spinner rotation, and keeps final states correct. Hover transitions are also 0ms.
- Motion must never gate completion, validation, or reading order.

---

## 6. Skill guidance mapping (explicit)

| Screen | Guidance applied | Implementation consequence |
|---|---|---|
| 1 Hook | `onboarding-wizard-design` - earned-progressive-disclosure; `multi-step-form-design` - low-friction first, value before commitment. | The hook earns the account by showing the value in one screen. No form fields, no progress bar, no tutorial carousel. |
| 2 Name | `multi-step-form-design` - identity/context step; genuinely-staged, not progress-theater. | One coherent unit: "tell us who you are." Not a name+role+email kitchen sink. |
| 3 Role | `onboarding-wizard-design` - role-based branching; progressive disclosure. | Role adapts permissions/language, not decorative personalisation. Equal 2x2 cards; Other expands below, not into the card. |
| 4 Sign/approve | `multi-step-form-design` - conditional logic; progress indicator must not shift. | The No branch is inline, adds no step, and keeps 3/5. The indicator never changes count or hides remaining work. |
| 5 Account | `onboarding-wizard-design` - required-now, optional-later; `multi-step-form-design` - per-step validation. | Only mobile + password. No name field. The exact copy line explains autofill. Validate at the step, not at the end. |
| 6 SMS | `multi-step-form-design` - helpful inline errors; `onboarding-wizard-design` - low-friction recovery. | One field, resend, and an inline wrong-number fix. No dead end, no new step, aria-live confirmations. |
| 7 Verified | `onboarding-wizard-design` - converge on the ah-ha moment; single visible value moment; completion + next step. | The gold check and "Your account is ready" are the moment. CHV000 appears only here. The next action is the details step, not a sales pitch. |
| Progress | `multi-step-form-design` - "the indicator must reflect the actual remaining work, not flatter the user." | Hook has no bar; 5 counted data steps; verified is completion. No 1-of-7 inflation and no No-branch shift. |

---

## 7. Acceptance checklist

- [ ] 7 screens per track reachable by hash route; `window.__hvWizard.go(track, screen)` jumps correctly; `?locale=ar` overrides `hv_locale`.
- [ ] 390x844 and 1280x900 render for EN and AR; no horizontal scroll; no clipped headline, label, card, or footer; 390 is edge-to-edge with no device bezel.
- [ ] All inputs are exactly 16px and >=52 high; every interactive target is >=52x52; focus is visible on keyboard and pointer.
- [ ] Role cards and Yes/No cards are equal size in EN and AR, in default and selected states, including 2-line copy.
- [ ] No branch appears inline, does not change 3/5, clears when Yes is reselected, and validates name + mobile.
- [ ] Account screen has exactly mobile, password, confirm; no name field; exact copy line present.
- [ ] SMS has one field, resend countdown + aria-live, inline wrong-number fix, and a wrong-code error.
- [ ] Verified shows the gold check, "Your account is ready", and CHV000 only there; no CHV000 in earlier DOM text, metadata, or aria labels.
- [ ] Banned copy grep returns no fee wording, no "A plan the CFO can sign" variant, no financing on the Hotel hook.
- [ ] Palette grep returns only the tokens in section 1.1 (plus black shadow alpha); no green/blue/indigo hex, no gold text under 24px.
- [ ] RTL mirrors layout, back arrow, eye, check, and progress direction; numbers/code/CHV000 stay LTR; Arabic headings use the Arabic serif.
- [ ] `prefers-reduced-motion` removes transforms/spinners and all screens still complete; no animation blocks the CTA.
- [ ] Text zoom 200% and 320px width do not clip or overlap; AR strings pass human review before production.

# Shared brief — HotelsVendors signup wizard redesign

> Orchestrator-owned context. Read this before your job. Mozi's corrections in
> `CORRECTIONS.md` override any skill guidance. Local render only: no deploy, no
> merge, no push. Work only inside `docs/design/wizard/`.

## Deliverable location

All work goes in `docs/design/wizard/`:

- `index.html`, `styles.css`, `app.js` — static, no framework, no build step.
- `tokens.json` — machine-readable design tokens.
- `fonts/` — bundled web fonts (woff2), including Arabic-capable fonts.
- `assets/` — any SVG/icons/logos used.
- `shots/` — Playwright screenshots (orchestrator captures; do not write here).
- Supporting docs written by each specialist (see filenames assigned).

The page must open from a static server (`python3 -m http.server`) and from
`file://` as a fallback. No network calls at render time.

## Binding corrections (verbatim, from Mozi)

1. Account screen asks only mobile number and password (twice). No name field;
   name fills automatically. Copy line: "Just your mobile number and a password.
   Your name fills in automatically."
2. Before the account screen, on BOTH tracks: a role question, then a
   "can you sign/approve?" question. The "No" branch collects that other
   person's name and mobile.
3. Hotel hook leads with the solver: build your basket once, the solver splits
   it across suppliers at the best total, approve in one tap.
4. CHV000 appears only on the post-submit success screen, never in a hook/first
   message.

## Theme — exact HOVIN tokens (dark mauve)

Use these exact values; no green, blue or indigo anywhere.

| Token | Value |
|---|---|
| canvas (page ground) | `#202027` |
| surface (card/phone) | `#262027` |
| raised surface | `#2B252D` |
| accent / button | `#4C404E` |
| gold (accent only) | `#A67C1E` |
| text primary | `#EFEAE1` |
| text secondary | `#C9C0B2` |
| hairline | `rgba(239,234,225,0.14)` |
| success/gold check | `#A67C1E` |

Type: serif display + sans body (bundle fonts; include Arabic-capable sans and
serif). Never use a sans for the big editorial headline where the brand uses
the serif.

## Hard UI rules

- Target size: every tap target >= 52px. Inputs: font-size exactly 16px
  (prevents iOS zoom) and >= 52px tall.
- Equal-size cards for choice options (role cards, sign/approve Yes/No cards).
- No title "A plan the CFO can sign" anywhere.
- No fee wording anywhere. Savings numbers only if visibly marked "illustrative".
- Hotel hook has no financing talk.
- CHV000 only on the verified/success screen.
- EN LTR and AR RTL. Locale key is `hv_locale` (`en` | `ar`) in localStorage;
  `?locale=ar` may override for capture. `lang`/`dir` must update on `<html>`.
  Note: the real app hardcodes `lang="en"` in `app/layout.tsx`, so Arabic must
  be verified by pixels, not by the app attribute.
- Mobile canvas is 390x844. Desktop is 1280 wide (two-column: editorial hook +
  phone). 390 shots show the phone frame edge-to-edge.
- Accessibility basics: visible focus, labels for all inputs, `aria-live` for
  SMS errors/resend confirmation, semantic headings.

## Screens (both tracks, in order)

Supplier track:
1. Hook (supplier value proposition, no CHV000)
2. Company name
3. Your role
4. "Can you sign for the company?" Yes/No; No branch collects name + mobile
5. Account: mobile + password + confirm password. NO name field. Copy line above.
6. SMS code: one code field, resend, "wrong number?" fix path
7. Verified: gold check, "Your account is ready", CHV000 only here, next step
   "your company details"

Hotel track:
1. Hook leading with the solver (basket once -> solver splits across suppliers
   at best total -> approve in one tap). No financing talk. No CHV000.
2. Hotel / group name
3. Your role
4. "Can you approve spend?" Yes/No; No branch collects name + mobile
5. Shared account: mobile + password + confirm password. NO name field. Same line.
6. SMS code
7. Verified: gold check, "Your account is ready", CHV000 only here, next step

## Route/state model (suggested)

Use hash routes like `#/supplier/hook`, `#/supplier/company`, … and
`#/hotel/hook`, … so Playwright can deep-link each screen. Provide a small
`window.__hvWizard` API to jump to a screen and set locale for capture, e.g.
`window.__hvWizard.go('supplier','account')`. Progress indicator must be honest
and must not change count when the No branch is chosen (collect the signatory
inline, do not add a hidden step).

## Skills applied (quote in REPORT.md)

- multi-step-form-design: "genuinely-staged, not progress-theater"; per-step
  validation; honest progress indicator; conditional No branch (conditional
  logic) without changing step count; mobile-first.
- onboarding-wizard-design: "earned-progressive-disclosure"; converge on the
  ah-ha moment (verified screen / solver value); low-friction first; skip is not
  offered mid-account (account creation is required) but back navigation exists.

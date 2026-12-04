# Solver Demo — One-Page Spec

**Project:** HotelsVendors marketing/sales solver demo (Deliverable 1)  
**Status:** Design/spec only — no code, no homepage changes, no push  
**Owner:** Lauren (AR Manager) · **Seats:** ui-designer, data-visualization-engineer, image-prompt-engineer, frontend-developer, technical-writer

## 1. Goal and audience

Explain, in under 60 seconds and with sound off, how a hotel group’s purchasing requirements become a verified, approved, auditable plan. Audience: hotel owners, GMs, finance/procurement leaders in sales meetings, WhatsApp sends, and homepage visitors. The clip is a hotel sales asset; it must make the decision and proof legible, not showcase the algorithm.

## 2. Artifact contract (field -> on-screen element)

Source: recorded run JSON (`docs/design/solver-demo/run-artifact.sample.json`). Every displayed value is read at runtime by field path. No hardcoded numbers.

| Field path | Type | On-screen element | Format rule | Fallback |
|---|---|---|---|---|
| `artifact.status` | string | Status badge in proof/context | Display raw enum label mapped to buyer-safe copy; sample uses `FEASIBLE_CERTIFIED` | Hide badge, show “Status unavailable” neutral label |
| `artifact.objective_egp` | string/number | Primary plan cost figure | Locale-aware currency/decimal; tabular figures; never rounded in design asset | Show “—” and disable cost claim |
| `artifact.objective_p` | integer | Internal precise value; not displayed directly | Use only for exact match checks | N/A |
| `artifact.nominal_spend_egp` | string/number | Optional context only if used; default hidden | Same currency format | Hidden |
| `artifact.certificate.verdict` | string | Certificate verdict stamp | PASS/FAIL mapped to buyer-safe verdict label | “Certificate unavailable” neutral |
| `artifact.certificate.gap` | string/decimal | Proof strip gap marker and caption | Render as `{{certificate.gap_display}}` = runtime-formatted percent/relative gap from this field; never hardcoded “1%” text in asset | Hide gap claim; show verdict only if present |
| `artifact.certificate.bound_p` | integer | Proof-strip lower bound marker (optional detail) | Formatted as bound value; may be secondary | Hidden |
| `artifact.certificate.objective_claimed_p` | integer | Proof detail / audit detail | Exact integer display in detail mode only | Hidden |
| `artifact.certificate.objective_recomputed_p` | integer | Proof detail / audit detail | Exact integer; must equal claimed for pass display | Hidden |
| `artifact.certificate.objective_match` | boolean | Proof integrity indicator | Show check only when true | Show “Needs review” neutral |
| `artifact.certificate.violation_count` | integer | Proof strip violation count | Integer, tabular | Hidden |
| `artifact.certificate.families` | object | Optional proof drill-down; not in default clip | Count checked families/violations only in detail view | Hidden |
| `meta.hotels` | integer | Opening context chip | Integer | Hidden |
| `meta.skus` | integer | Opening context chip | Integer | Hidden |
| `meta.periods` | integer | Opening context chip | Integer | Hidden |
| `meta.records` | integer | Audit/context detail | Integer | Hidden |
| `meta.method` | string | Internal design note only; not buyer-facing | Do not display raw solver method | Never display |
| `artifact.allocation[]` | array | Allocation lines/cards; abstracted | Show only buyer-safe fields: category/SKU class, qty, period, route abstracted; no supplier identities, no unit economics | Collapse to aggregate count |
| `artifact.drops[]` | array | Consolidation beat | Aggregate “orders merged into one truck” only; no zone/supplier IDs exposed | Hide consolidation beat |
| `artifact.diagnostics.notes[]` | array | Refusal/blocker beat when present | Map internal code to plain buyer reason; named blocker code shown as field | No refusal beat shown |
| `artifact.explanation.hotel` | string | Do not render raw; source for copy QA only | Technical writer rewrites into plain Arabic-first caption | Ignore |
| `artifactHash` | string | Audit trail entry/hash fragment | Shortened display `{{artifactHash_short}}` | Hidden |
| `approval.approver_name` | runtime input | Named approval step | Required at render time; no default person name | “Named approver” placeholder |
| `approval.approver_role` | runtime input | Named approval step | Optional role label | Hidden |
| `approval.summary_id` | runtime input | Exact summary identifier | Display as reference | Hidden |
| `personalization.hotel_name` | runtime input | End-card personalization slot | Labeled field, never fixed | Empty labeled field |
| `personalization.annual_spend` | runtime input | End-card personalization slot | Labeled field, never fixed | Empty labeled field |
| `personalization.supplier_count` | runtime input | End-card personalization slot | Labeled field, never fixed | Empty labeled field |

## 3. Scene list and timing budget (total < 60 s)

| Scene | Time | Cumulative | Purpose | Data transition |
|---|---:|---:|---|---|
| S0 Context | 3.0 s | 3.0 | Sample context | Reads `meta.*` |
| S1 Inputs | 7.0 s | 10.0 | Demand/offers/constraints enter | Allocation/demand abstractions appear |
| S2 Tension/resolution | 12.0 s | 22.0 | Tradeoffs + consolidation + refusal | Allocation selection, drop consolidation, blocker/refusal state |
| S3 Proof | 10.0 s | 32.0 | Cost + certificate + gap | `artifact.objective_egp`, `artifact.certificate.*` |
| S4 Approval | 8.0 s | 40.0 | Named human decision | `approval.*` exact summary |
| S5 Audit | 6.0 s | 46.0 | Append-only record | Audit/event contract, `artifactHash` |
| S6 Personalization close | 6.0 s | 52.0 | Sales personalization slot | `personalization.*` only |
| **Total** | **52.0 s** | **52.0 s** | Under 60 s | All beats data-driven |

## 4. Motion principles

- **Data-transition only:** every motion maps to a state change (ingest, assign, consolidate, refuse, verify, approve, append, personalize). No decorative loops.
- **No AI theatre:** no 3D brain, neural nodes, flying numbers, thinking spinner, particle swarms.
- **Count reveals are value reads:** cost/proof counters animate only by interpolating from zero/previous to the current artifact value; final value is exact artifact value.
- **Refusal is visible and calm:** refused line moves to a clearly labeled lane; no shake/alarm animation.
- **Reduced motion:** `prefers-reduced-motion` replaces motion with static frames/crossfades <= 200 ms; proof strip renders complete.

## 5. Theme tokens (light + warm tint + dark heading bands)

| Token | Value | Use |
|---|---|---|
| `--paper` | `#EFEAE1` | Primary background, warm paper |
| `--paper-soft` | `#F6F2EA` | Cards/surfaces |
| `--ink` | `#251F27` | Primary text, dark heading bands |
| `--stone` | `#D9D0C1` | Borders/dividers |
| `--olive` | `#6B5D6B` | Secondary text |
| `--brass` | `#8A7A63` | Restrained accent, proof marker |
| `--ok` | `#5F7A57` | Pass/valid, muted mint-olive (status only) |
| `--hold` | `#9A6A4A` | Refusal/hold, warm amber-brown (not alarm red) |
| `--focus` | `#251F27` | Focus ring on light |

Rules: light theme with warm tint, dark heading bands. No indigo or blue anywhere. No purple gradients, no glassmorphism. Contrast meets WCAG AA for text.

## 6. EN/AR and RTL requirements

- Arabic is primary in every artifact: headline, caption, label, CTA, personalization field.
- English is secondary, placed below or after Arabic; never replaces Arabic.
- RTL layout mirrors directional UI: cards, rails, alignment, icon direction. Numeric/value fragments may remain LTR where conventional (hashes, IDs, currency codes) but are embedded in RTL-safe containers.
- Script: professional, literal, no marketing inflation. No fee/commission/charge wording. No competitor naming/comparison.
- Sample labeling: any illustrative element marked `عينة توضيحية / Sample`.

## 7. Accessibility notes

- Sound off by default; captions burned in for WhatsApp/meeting; caption track for homepage embed.
- Minimum contrast: text AA against paper/dark bands; status never color-only (icon/label/text).
- Reduced-motion fallback: static storyboard frames with identical information.
- Screen-reader/poster alt: each frame has alt text describing decision, proof, approval, and audit state with field placeholders, not numbers.
- Tap targets for homepage embed controls >= 44×44 px.

## 8. Surface-specific requirements

| Surface | Requirement |
|---|---|
| WhatsApp | 1080×1920 or 1080×1080 safe crop; first 2 seconds carry Arabic headline and Sample badge; no tiny text; file playable inline. |
| Meeting room | 16:9 1920×1080; presenter pause points at S3 proof and S4 approval; personalization slot editable before meeting render. |
| Homepage embed | Responsive 16:9 player/poster; muted autoplay only if allowed and reduced-motion compliant; static poster is Frame 2 equivalent; no homepage code changes in this deliverable. |

## 9. Out of scope

- No code implementation, no homepage integration, no animation build.
- No supplier-facing views, no supplier identities beyond “verified supplier” abstractions.
- No engine internals: no multipliers, no solver options, no algorithm visualization.
- No credentials, no invented dates/specs/MOQ, no fee/commission/charge wording.
- No fabricated live metrics; sample recording is labeled Sample.

## 10. Frontend buildability validation (frontend-developer seat)

All proposed motion is buildable later from artifact data alone: S1/S2 use `artifact.allocation[]` and `artifact.drops[]` counts/abstracted rows; S3 uses `artifact.objective_egp`, `artifact.certificate.*`; S4/S5 use runtime approval/audit inputs plus `artifactHash`; S6 uses runtime personalization inputs. No scene requires hidden engine state. Reduced-motion path is static render of the same data contract. Animation can be implemented with CSS/WAAPI/React motion primitives consuming a normalized view model; no canvas-only data dependency.

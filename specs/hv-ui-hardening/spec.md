# Spec — marketing surface hardening

**Status:** S1 shipped in the working tree, S2–S4 in this pass, S5+ deferred.
**Source:** `docs/design/harness-scan-2026-12-11.md`.
**Rule:** every slice is independently revertible and names its own checkpoint.
A slice that touches a locked invariant is reverted, not fixed forward.

## Locked invariants (unchanged by every slice)

Solver algorithm and recorded run · palette tokens and type · P0 checks from
PR #121 · every live route · registry metrics (2,939 / 326 / 70 / 11) ·
controls 01–05 presence and order · Arabic/RTL parity.

## Allow-list

`components/marketing/**`, `app/(marketing)/**`, `tests/p0/**`,
`docs/design/**`, `specs/hv-ui-hardening/**`, `.opencode/skills/**`.

---

## S1 — Solver presets and phone ergonomics (shipped)

**Outcome.** Three request presets above the plan table; a phone layout that
shows the supplier and the stock-minimum warning instead of hiding them.

**Files.** `components/marketing/home-solver-motion.tsx`,
`components/marketing/home-solver-motion.module.css`,
`tests/p0/solver-presets.spec.ts`.

**Checkpoint (pass/fail).**

```
npx vitest run tests/p0/solver-presets.spec.ts     # 9/9
node scripts/probe-solver.mjs                      # 390: overflow 0, stepper 44x44,
                                                   # supplier visible, status pill renders
```

**Lock exposure.** Presentation only; `solver-demo-run.ts` untouched, so the
recorded run cannot drift.

---

## S2 — Control 03: held ↔ resolved

**Outcome.** Panel 03 gains a two-state switch. `Held` is today's recorded
state: tuna invoiced 14, ordered and received 12, EGP 370.00 held. `Resolved`
shows the credit-note outcome: the invoice line comes back to 12, the line is
released, and the panel says nothing is held.

**Files.** `components/marketing/home-advantage-panels.tsx`,
`components/marketing/home-advantage-panels.module.css`,
`tests/p0/advantage-panels-states.spec.ts`.

**Rules.**
- `role="group"` + `aria-pressed` per button, 44 px tall, keyboard reachable.
- No live solver call, no invented numbers: the resolved quantity is the order
  quantity already on the panel (12), and the held amount is the recorded
  370.00.
- Both languages.
- Verdict line is `aria-live="polite"`.

**Checkpoint.** `npx vitest run tests/p0/advantage-panels-states.spec.ts` —
asserts both states exist, both languages, resolved qty equals the order qty,
no price literal added, `aria-pressed` present, 44 px rule present.

**Lock exposure.** Copy and CSS only; no API, no palette literal.

---

## S3 — Control 04: matched ↔ mismatch

**Outcome.** Panel 04 gains a two-state switch. `Matched` is today's cleared
state. `Mismatch` fails exactly one comparison — the buyer tax number — with a
✕ mark, a bold row, and a held state line: settlement waits until the buyer tax
number is corrected.

**Files.** same three as S2.

**Decision.** The panel names the three compared fields (invoice UUID, supplier
tax number, buyer tax number) but prints **no invented UUID or tax digits**. A
fabricated identifier on a public page is a claim we cannot support; if the
owner wants printed values, they must come from the ETA sandbox.

**Checkpoint.** same spec file — asserts mismatch fails one of three rows, the
cleared state is still reachable, both languages, and that no digit string
matching a tax-number shape was added.

**Lock exposure.** Copy and CSS only.

---

## S4 — Unmounted-claim guard

**Outcome.** A test that keeps the four claim-bearing dead components from
being mounted again without a copy review: `trust-security-grid`,
`interactive-sandbox`, `audience-router`, `legal-disclaimer`.
(`security-compliance-strip` is also unmounted, but carries no unsupported
claim, so it is not in the guard.)

**Files.** `tests/p0/unmounted-claims.spec.ts`.

**Checkpoint.** `npx vitest run tests/p0/unmounted-claims.spec.ts` — each file
exists, and no `app/**` file imports it.

---

## Deferred (not built in this pass, with the reason)

| Item | Reason |
|---|---|
| De-duplicate `/` ↔ `/hovin` catalog photographs | needs three new licensed photographs; generating substitutes would change the brand's photographic register |
| Thicker imagery on `/about`, `/eta-connect`, `/investors`, `/solutions/*` | same asset dependency; also needs the owner's call on which secondary pages get art direction |
| Interactive state cards on secondary pages | 30 routes would each need a spec; the owner asked for the homepage first. The panel pattern from S2/S3 is the template once the target pages are chosen |
| Tablet-band nested scroller in the simulator | pre-existing, needs a tablet layout decision (card stack vs condensed table) |
| `legal-disclaimer.tsx` Suez Canal Bank line | unmounted; S4 prevents a silent remount, copy review still needed if it returns |
| `/whatsapp` 503 | blocked on `ANA_WHATSAPP_NUMBER` in the production environment, not a code change |

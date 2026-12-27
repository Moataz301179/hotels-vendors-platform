# B2B design doctrine — hospitality procurement

Who is actually using this: a purchasing manager in a hotel back office, on a
13" laptop, between phone calls, comparing quotes before a budget review. Not a
consumer on a phone in bed. Not a designer admiring a transition.

Every decision below follows from that person.

## Restraint is the taste

- **No 3D.** A scene costs ~600 KB and buys nothing a buyer needs. Our budget
  goes to speed and legibility.
- **No scroll-jacking.** A buyer scrolls to find a number, not to watch a film.
- **No decorative motion.** Motion exists only to explain a change the user did
  not see happen: a filter applying, a row moving, a panel opening.
- **Two motion libraries, already owned:** `framer-motion` for component state
  and presence, `GSAP` only where a timeline is genuinely needed. `lenis` for
  scroll feel, passively — never intercepting scroll.
- **No carousels for content that matters.** A buyer must be able to compare
  without waiting for an auto-advance.

## What earns trust in this sector

1. **Numbers with provenance.** Every figure resolves to a record or a published
   artifact (the solver certificate is the model for this).
2. **Nothing surprises.** No auto-commits, no silent state changes, no optimistic
   UI that lies about a failed write.
3. **Density with air.** Tables are primary; the density is medium-high; the
   whitespace sits between groups, not inside them.
4. **Failure is named.** A degraded or unverified state is written in words, not
   implied by a colour.
5. **One decision per screen.** Approve one number. Confirm one receipt.

## Performance budget (B2B reality)

| Budget | Target |
|---|---|
| First-load JS, marketing route | ≤ 250 KB gzipped |
| First-load JS, dashboard route | ≤ 350 KB gzipped |
| LCP on a mid-range laptop, 4G | ≤ 2.5 s |
| Interaction (filter, open drawer) | ≤ 100 ms perceived |
| Any animation | 120–200 ms, ease-out, `prefers-reduced-motion` honoured |

A library that cannot justify itself against these numbers is not installed.

## Language

The subject of a customer sentence is the result, not the company and not the
user's homework. "It finds the cheapest" — not "control your margins", not "we
provide a platform". The copy gate enforces this.

## What is deliberately absent

Splash animations, parallax heroes, confetti, skeleton shimmer as decoration,
gradient meshes, glassmorphism for its own sake, hero videos autoplaying.

They are not forbidden because they are ugly. They are forbidden because they
cost load time and attention in a product whose value is trust.

## Applying it

| Surface | Motion allowed |
|---|---|
| Marketing | One intentional moment (entrance), sticky clarity, no gimmicks |
| Dashboard / tables | Row enter/exit, filter reflow, drawer slide, ≤ 200 ms |
| Forms | Field focus and validation feedback only |
| Mobile (HOVIN) | Native transitions; the OS already provides the gesture language |

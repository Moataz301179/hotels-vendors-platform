# Design contract — operational surfaces

This document exists because the same class of defect was found by hand, on a
different screen, every week: a table invented here, a header invented there, an
empty state that said nothing, rows with no order. The contract below is
enforced by `scripts/guard-surfaces.mjs`, which runs on every build.

Scope: `components/ops`, `components/ui`, `components/shared`,
`components/dashboard`, `components/dashboards`, `components/procurement`,
`components/v2`. Editorial marketing components are governed by the palette
guard instead, because they legitimately own their layout.

## The primitives

Everything an operational screen needs is in `components/ops/primitives.tsx`.

| Primitive | Use it for | Never |
|---|---|---|
| `OpsHeader` | The one page header: eyebrow, title, one lead sentence, optional actions | A second `h1`, a marketing headline, a paragraph stack |
| `OpsToolbar` | Filters, search, saved views, and the record count | Filters floating without a count |
| `OpsTable` | Every list of records: numbered rows, sticky head, aligned numerics | A hand-written `<table>` |
| `OpsEmpty` | Every empty result, with the reason and the next step | "No data" with no explanation |
| `OpsMetric` | A single count with its label and one line of context | A count with no unit or context |
| `OpsSection` | A titled group of records, optionally counted | Nested cards |
| `Chip` | Status. Tone carries meaning through shape: filled mark = settled, ring = waiting, double border = exception | Colour alone |

## Rules

1. **One header per page.** `OpsHeader` only.
2. **Records are numbered and ordered.** `OpsTable` prints the index and the
   caller states the order. A list without a stated order is not a queue.
3. **Every list states its size.** `OpsToolbar summary` carries "N of M
   records", or `OpsSection count`.
4. **Two empty states, never one.** Nothing recorded, and nothing matching the
   filters are different truths; say which.
5. **Status never relies on colour.** `Chip` changes mark shape by tone.
6. **Numeric columns are right-aligned and tabular.** Money carries its
   currency; counts carry their unit.
7. **Exceptions are separated from lists.** A record that needs a person is
   shown with the reasons it needs one, not buried in a table.
8. **No new colour.** Tokens only (`app/palette.css`, `app/globals.css`).
   Changing colour requires the owner's explicit approval, in the task.

## Composition — the rule the component contract was missing

A page can pass every structural rule and still look like a blank document.
Owner note 2026-12-27 on `/about`: *"all in white … use the colours in the ratio
60 30 10"*. Structure was enforced; proportion was not. It is now.

1. **60 / 30 / 10.** Roughly 60% of the viewport is the dominant ground, 30%
   carries structure (section bands, cards, borders), 10% is accent — and the
   accent belongs to the action and the exception, never to decoration.
2. **One dark anchor per screen, and at least one dark band per long page.**
   A page that is pale from hero to footer has no rhythm; the eye has nothing
   to rest on.
3. **Bands alternate.** Dark → light → dark → light. Two adjacent sections must
   not share the same ground unless they are one section.
4. **Text follows its ground.** Any dark band flips its children to the light
   text token and its muted text to the muted-on-dark token; inheriting is not
   enough, or a heading will vanish.
5. **Accent is earned.** The action colour appears on primary actions, selected
   state and exceptions. It does not appear on borders, dividers or headings.
6. **No new colours.** Every value comes from `app/palette.css`.

The colour ratio is not machine-checked — it is judged by looking at the page.
That is why the owner reviews composition and the gates review structure.

## The gate

`design-gate.allowlist.json` has two lists:

- `sanctioned` — the shared primitives that may render record markup.
- `migrating` — screens not yet converted. **A ratchet: it may only shrink.**

A **record list** and a **data table** are different objects. A record list
(orders, invoices, returns) must use `OpsTable`. A genuine data table — a
computed breakdown or comparison, carrying a `<caption>` and `scope="row"`
headers — is recognised as such and is not forced into the record primitive,
because that would lose its semantics.

The build fails when:

- a file outside those lists renders its own record `<table>` (one without a
  caption and row headers) or uses `workspace-page-header`;
- a listed file no longer violates a rule (a stale entry — remove it).

To migrate a screen: import the primitives, delete the hand-written markup,
remove the file from `migrating`, run `npm run build`.

## Current state

`node scripts/guard-surfaces.mjs` prints the count of surfaces on the
primitives and how many remain. That number is the honest measure of how far
the product is from being one system.

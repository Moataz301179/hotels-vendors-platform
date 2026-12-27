# What is actually being built

Synthesis of the owner's direction across 2026-12-25 → 2026-12-27. This is the
target, the platform, and what must exist for it to be real.

## The reasoning behind the words

The owner is not asking for a procurement website. He is asking for an
**autonomous supply brain for multi-property hospitality**, where the software
decides and the human only approves.

Three sentences carry the whole thing:

1. *"The solver decides, the user approves, the autopilot executes with preset
   rules and tracked reasoning."* → the decision chain.
2. *"He wants to know what the hotel needs now, read the budget, and decide how
   to fill the required output for the required PAX, rooms and guests."* → the
   requirement engine, which does not exist yet.
3. *"Multi-property sorted with guaranteed reliable information, without the
   pain of messy accounts."* → organisation-level identity, property-level scope.

Everything else the owner has said — remove friction, present what the customer
wants, stop charging them for decisions, don't make them read — is a consequence
of those three, not a separate brief.

## The platform: four layers

### 1. Sense — what it knows without being told
- Reserved rooms, occupancy, guests/PAX, meal plans (PMS, Opera, Excel, REST)
- Stock on hand and on order (dock receipts, stock register)
- Consumption norms per SKU per department per occupied room
- Period budget per property
- Verified supplier prices, lead times, delivery windows

### 2. Decide — the part that makes it a product
- **Requirement**: occupancy × norm − stock − on order = what to buy, by date
- **Fund**: inside the period budget? fund, defer, or flag the service impact
- **Source**: price verified suppliers against the same specification; take the
  cheapest that can deliver in the window (this is the solver, and it is exact)
- **Commit**: one plan per property, with payment guaranteed at settlement

### 3. Act — headless and scheduled
- A nightly loop reads sense data, produces the plan, executes inside policy
- Only exceptions reach a person: over budget, no compliant supplier, delivery
  risk, verification failure
- Every execution writes the rule that fired and why (already true)

### 4. Show — surfaces that exist to ask one question
- **Hotel**: approve one number. Nothing else.
- **Supplier**: what to prepare, when to deliver, when the money lands.
- **Group**: every property's plan and spend in one view, no per-hotel account.
- **Administrator**: exceptions and audits only — never throughput.

## What the platform is NOT

- Not a marketplace UI competing with MaxAB on breadth
- Not a governance console with procurement bolted on
- Not a document site explaining capability
- Not an account per property

## What exists versus what does not

| Layer | State |
|---|---|
| Decide — solver, budgeted optimum, certificate | **Built and exact** |
| Sense — consumption forecasting model | **Model exists** (`ConsumptionForecast`), engine partial (`lib/ghost`) |
| Sense — PMS/occupancy ingestion | **Missing** (integration screen is a stub) |
| Decide — requirement generation from occupancy | **Missing — the core gap** |
| Decide — budget fund/defer gate | **Missing** |
| Act — nightly scheduled loop | **Missing** (autopilot watches, does not run) |
| Act — execution with tracked reasoning | **Built** (autonomy + audit) |
| Trust — verification by tools, authority, audit, export | **Built** |
| Show — hotel / supplier / group / admin | Partial; group view thin |
| Proof — one real week, one property, one supplier | **Never done** |

## The build order that follows

1. **Requirement engine** — occupancy and norms to a dated quantity per property
2. **Budget gate** — fund, defer, flag
3. **Occupancy ingestion** — start with an Excel/CSV import; PMS adapter after
4. **Nightly loop** — plan, execute inside policy, escalate exceptions
5. **Property scope** — organisation identity, property scopes, no extra accounts
6. **One real week** — evidenced, not asserted

Surfaces follow the engine. No page, copy change or visual pass can substitute
for steps 1–4, and none should be attempted ahead of them.

## The commercial target

Egyptian hospitality, multi-property groups first: one organisation with several
hotels, one standard of supply, one budget view. The value is not the discount —
it is that nobody has to run procurement at all.

## How the loop ends

The failure mode the owner described: an input is never linked, so the promise
it feeds is never true, so it gets buried, and the next release buries it again.

The rule that replaces it:

1. **Soundness is the only score.** `node scripts/soundness.mjs` prints how many
   declared promises hold. Today: **1 of 7**.
2. **Nothing new opens while a promise is unsound.** No surface, no feature, no
   copy pass. The backlog is the ranked list in that output.
3. **Work is ranked by promises unlocked, not by appeal.** A factor that
   completes two promises outranks one that only advances three.
4. **Every change re-prints the score.** If it did not move, the change did not
   address a promise.

That is the difference between a loop and a queue: an item leaves the queue when
a promise becomes sound, not when it looks finished.

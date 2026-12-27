# The product, as the owner defines it

**It is not a procurement website. It is a service that already knows what the
hotel needs, and buys it correctly.** The web interface is a thin, headless
window onto a running engine — not the product itself.

## The one sentence

> For every property, the system reads occupancy, guests and budget, decides
> what must be bought and how much, buys it at the lowest verified price, and
> guarantees the payment — so the hotel never manages the process.

## What it must read (inputs)

| Input | Source | Why the machine needs it |
|---|---|---|
| Reserved rooms and occupancy | PMS / Opera / Excel | The requirement is consumed per occupied room, not per hotel |
| Guests / PAX and meal plans | PMS / reservations | F&B volumes follow headcount and plan, not history |
| Department consumption norms | Rules per SKU and per department | Turns occupancy into quantities (linen per room-night, amenities per guest) |
| Current stock and par levels | Stock register, dock receipts | Prevents re-buying what is already in the store |
| Budget and period | Finance / property budget | Caps the plan and prioritises what is funded |
| Supplier catalogue, prices, lead times | Verified supplier registry | Chooses the cheapest that can deliver in time |
| Delivery windows and dock capacity | Logistics | Plans arrivals the dock can actually take |

## What it must decide (the engine)

1. **Requirement** — occupancy × consumption norm − stock − on order = what to
   buy, per SKU, per property, per delivery date.
2. **Funding** — is the requirement inside the period budget? If not, what is
   deferred, and what does that do to service levels?
3. **Sourcing** — price the verified suppliers against each other for that
   specification and delivery window; pick the cheapest that can deliver.
4. **Commitment** — one approved plan, with payment guaranteed at settlement.

The solver already performs step 3 provably. Steps 1–2 are the missing brain.

## What it must guarantee (outputs the customer feels)

- **Hotels:** nothing runs out, nothing is over-bought, the price is the lowest
  verified one, and payment is not their problem.
- **Suppliers:** the demand is real and the money is guaranteed at settlement.
- **Groups:** one view across properties, one budget, one standard of service —
  without an account per property.

## Multi-property, without the account mess

One organisation, many properties. Identity belongs to the **organisation**;
each property is a scope inside it, with its own occupancy, stock, budget and
dock. A person is granted a scope, never a separate login per hotel. That is why
the tenant model exists — but the user should never see the word "tenant".

## Headless by design

The engine reads and decides on a schedule. The interface exists to show the
plan, ask for the one approval that matters, and record what happened. Any other
screen is optional.

## What exists today, honestly

| Piece | State |
|---|---|
| Solver (cheapest verified plan, certificate) | **Built**, exact, published proof |
| Supplier verification by tools | **Built** |
| Approval authority, audit, export | **Built** |
| Occupancy → requirement engine | **Missing** — the core brain |
| Budget-aware plan (fund / defer) | **Missing** |
| Multi-property organisation scoping | Partial — tenant model exists, property scope is thin |
| Autopilot scheduling and alerting | Partial — watches, does not run on a schedule |
| Discrete verification with real supplier | **Never proven end to end** |

## The order this has to be built

1. **Requirement engine** — occupancy and consumption norms to quantities per
   property and date. Without this the machine cannot know what the hotel needs.
2. **Budget gate** — fund, defer, or flag, per period.
3. **Schedule the loop** — read nightly, produce the plan, alert only exceptions.
4. **Property scope** — one organisation, many properties, no extra accounts.
5. **Prove one real week** with one property and one supplier.

Everything else is a surface on top of those five.

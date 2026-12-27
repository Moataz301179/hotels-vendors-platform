# Screen map — the film is the specification

Each act of `docs/media/hv-cycle.mp4` is one screen. A screen that does not serve
an act does not belong in the product. This map is the answer to "which screens
are we building", and it replaces guessing.

| Act | What it says | Screen | State |
|---|---|---|---|
| 1 | The hotel never buys; it approves one number | `/` (marketing) | exists |
| 2 | **Sense** — rooms, guests, norms, stock | **none** | **MISSING** |
| 3 | **Requirement** — occupancy × norm − stock − on order | `/properties/[propertyId]/requirements` | **built** |
| 4 | **Fund** — fund / defer / flag vs budget | same screen, "Budget decision" + "Service impact" columns | **built** |
| 5 | **Source** — verified suppliers priced against each other | `/workspace/marketplace` + the quotes surface | partial |
| 6 | **Approve** — the only human decision | `/orders?view=approval` + authority matrix | built |
| 7 | **Execute** — dispatch, dock, audit with the rule that fired | `/orders`, `/activity`, `/audit` | built |
| 8 | **Settle** — supplier paid, hotel did nothing | `/invoices`, `/cashflow` | built |
| 9 | The promise, both sides | `/` closing | exists |

## The one missing screen — Act 2

The plan screen tells the user what to do when there is no forecast:

> *"No forecast for this period — Record a consumption forecast for this hotel's
> products."*

**There is no screen to do that.** `ConsumptionForecast` can only be written by
an engineer, so in production every plan is empty. That is why the product looks
like it does nothing: the brain exists, and it is unfeedable.

### What Act 2 must be

One screen, per property:

1. **Occupancy** — occupied rooms for the period, or guests (PAX), whichever the
   hotel actually knows.
2. **Norms** — per room-night or per guest, per product, with a sensible default
   and a clear "where did this number come from".
3. **Stock** — opening stock per product, importable by file.
4. **Budget** — the period's available amount, per currency.

Saving it produces a `ConsumptionForecast` row per product per month, which the
plan screen already consumes. No new engine, no new concept — the missing input.

## Screens that should not exist

Anything not in the table above is a candidate for removal or for merging into an
act. The design gate already prevents new *structure*; this map prevents new
*screens*.

## Rule going forward

Before building a screen: name the act it serves. If there is no act, the screen
is not needed — that is how the platform stops accumulating surfaces nobody uses.

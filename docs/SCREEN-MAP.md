# Screen map — the film is the specification

Each act of `docs/media/hv-cycle.mp4` is one screen. A screen that does not serve
an act does not belong in the product. This map is the answer to "which screens
are we building", and it replaces guessing.

| Act | What it says | Screen | State |
|---|---|---|---|
| 1 | The hotel never buys; it approves one number | `/` (marketing) | exists |
| 2 | **Sense** — rooms, guests, norms, stock, budget | `/properties/[propertyId]/sense` (index: `/properties`) | **built** (2026-12-27) |
| 3 | **Requirement** — occupancy × norm − stock − on order | `/properties/[propertyId]/requirements` | **built** |
| 4 | **Fund** — fund / defer / flag vs budget | same screen, "Budget decision" + "Service impact" columns | **built** |
| 5 | **Source** — verified suppliers priced against each other | `/workspace/marketplace` + the quotes surface | partial |
| 6 | **Approve** — the only human decision | `/orders?view=approval` + authority matrix | built |
| 7 | **Execute** — dispatch, dock, audit with the rule that fired | `/orders`, `/activity`, `/audit` | built |
| 8 | **Settle** — supplier paid, hotel did nothing | `/invoices`, `/cashflow` | built |
| 9 | The promise, both sides | `/` closing | exists |

## Act 2 — built 2026-12-27

The plan screen told the user what to do when there is no forecast:

> *"No forecast for this period — Record a consumption forecast for this hotel's
> products."*

No screen could do that: the four input tables had no writer, so in production
every plan was empty. Act 2 now exists at `/properties/[propertyId]/sense`, with
`/properties` as the property index.

### What Act 2 is

One screen, per property:

1. **Occupancy or guests** — occupancy share per month for the occupied-room
   driver, or guests per day for the seven-day plan window.
2. **Norms** — units per occupied room-night or per guest, per product, with the
   source stated on the screen (housekeeping/F&B usage records).
3. **Stock** — opening stock counted today per product.
4. **Budget** — the period's available amount and currency; optional, and left
   empty the plan flags the line instead of funding it.

Saving posts to `POST /api/v2/properties/[propertyId]/sense` (Zod validated,
`HOTEL`/`ADMIN` with `order:create`, property resolved from the session actor),
which upserts `ConsumptionForecast`, `RequirementGuestNorm`,
`RequirementOpeningStock` and `RequirementBudgetBalance` in one transaction with
an audit entry. No new engine, no new concept — the missing input.

The same screen also records the economics the plan needs to price a line
honestly: the property's revenue currency, a dated exchange rate, a dated annual
inflation index, and a should-cost baseline per product. The plan flags a line
whose rate, index or baseline is missing instead of guessing.

The `/properties` index is the group view (one organisation, many properties):
every property's dated plan, funded/deferred/flagged line counts and committed
spend by budget currency in one place.

Open item: opening stock is entered on screen; file import is not built yet.
A live PMS feed is also not connected; inputs are recorded by the hotel.

## Screens that should not exist

Anything not in the table above is a candidate for removal or for merging into an
act. The design gate already prevents new *structure*; this map prevents new
*screens*.

## Rule going forward

Before building a screen: name the act it serves. If there is no act, the screen
is not needed — that is how the platform stops accumulating surfaces nobody uses.

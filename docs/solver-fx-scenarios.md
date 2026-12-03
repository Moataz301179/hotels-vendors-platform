# Job 2: FX scenario design (fixtures only)

Status: design and offline fixtures, not an engine capability. No feeds, network
calls, invented rates, production configuration or schema changes.

Each scenario must carry input currency (budget/reporting basis), supplier quote
currency, settlement currency, amount as an exact decimal string, valuation date,
and an explicit maximum rate age. Each conversion leg must carry base and quote
currency, positive decimal rate, source identifier, source evidence hash, rate date
and observation time. Define rate as quote-currency units per one base unit.
Amounts remain tagged with their currency throughout the scenario.

Evaluation order:

1. Validate currencies and amount; missing or unsupported codes refuse.
2. If all three currencies match, no FX rate is needed. Preserve the exact amount.
3. For each required currency leg, reject absent rate date, source or evidence.
4. Reject future-dated rates and rates older than explicit maximum age relative
   to valuation date. The rate date, not the machine clock, controls replay.
5. Reject a missing/nonpositive rate. No fallback to one or zero; never borrow a
   rate from another scenario. Do not infer inverse or triangulated rates.
6. Multiply exact decimal values, preserving both original and converted amounts.
   If the resulting settlement amount is not representable at the explicitly
   declared currency minor-unit precision, refuse `FX_AMOUNT_NOT_REPRESENTABLE`.
   A future rounding policy needs explicit versioned authorization.
7. Hash the full scenario, all rate evidence and policy version. A rate, currency,
   date or amount edit invalidates any prior recommendation/approval. Scenario
   output cannot initiate settlement.

Keep supplier-to-settlement and settlement-to-input conversions separate. A
supplier quote in USD, settlement in EUR and input budget in EGP needs both
explicit legs. Missing one blocks the scenario; partial totals must not appear as
complete spend. Taxes/delivery remain denominated in their source currency until
explicitly converted. Never compare nominal figures across currencies.

Fixtures are **sample scenarios**, not market data. Since no sourced rate dataset
is available, numeric cross-currency conversion remains unverified and unsupported.
Fixtures cover exact same-currency preservation and named missing/stale/future/
unattributed-rate refusals. Stale/future records deliberately omit numeric rates;
metadata checks precede pricing. Test assertions validate this design's fixtures,
not an implemented engine FX evaluator.

Integration remains out of scope: adapters, API acceptance, recommendation
presentation, durable scenario storage and execution gates. Existing engine money
fields are EGP-only; these fixtures must not be submitted as priced engine records.

Verification: `python -m pytest tests/test_fx_scenario_fixtures.py -q` — 6 passed
in 0.03s. Existing `bench.scale.decomp(100,4)` rerun after this job: objective
287923485, bound 285169186, gap 0.009566, certificate PASS, status
FEASIBLE_CERTIFIED, artifact hash
`3acfd48d1efcefbb54a41a1276282a9860cc6215e4139ef3c7bed31312231092`.
All baseline values identical; elapsed 76.5s. Commands use the temporary Python
environment documented in `solver-stage2-quality.md`.

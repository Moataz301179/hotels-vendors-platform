# Business-model debate protocol — ten tracks

**Status:** Active. Governs how seven independent evidence reports become one implementation recommendation.

## Purpose

Reports are not decisions. Every material claim must survive adversarial challenge and executive
rebuttal across ten tracks before it is allowed into the reconstruction plan. A claim that fails in
one track cannot be rescued by succeeding in another.

## Participants

| Seat | Agent definition | Function |
|---|---|---|
| Market evidence | `hv-egypt-hospitality-researcher` | VERIFIED facts, ASSUMPTIONS, UNKNOWNS |
| Economics | `hv-unit-economics-optimizer` | EGP model, formulas, stress tests, kill criteria |
| Defensibility | `hv-moat-defensibility-analyst` | Moat scores, attack analysis, competitive parity |
| GTM / cold start | `hv-bd-gtm-strategist` | Beachhead, onboarding, liquidity floor, 90-day plan |
| Architecture + DB truth | `hv-architecture-data-reviewer` | Repo structure, schema reality, DB source of truth, migration gaps |
| Data security | `hv-data-security-officer` | Tenant isolation, RBAC, disclosure gate, PII, secrets, ETA keys |
| Design | `hv-design-critic` | Per-role interface evidence, anti-slop bar, browser verifiability |
| Challenge | `hv-devils-advocate` | Attacks every claim in all ten tracks; grades FATAL / MAJOR / MINOR |
| Rebuttal | `hv-executive-panel` | CEO / CFO / COO / CRO respond CONCEDE / DEFEND / CONDITIONAL |
| Synthesis | `hv-reconstruction-architect` | Converts only survivors into the reconstruction blueprint |

All seats are read-only. They return findings in responses; only this protocol, the intake register
and the final report are persisted.

## The ten tracks

| # | Track | Core question | Primary evidence | Decision voice |
|---|---|---|---|---|
| 1 | **Core business model** | Is "machines decide quantities, humans authorise money" coherent and actually four-sided, or a workflow with a marketplace narrative? | Defensibility, market | CEO + CRO |
| 2 | **Validation** | Is the V0–V3 ladder measuring reality, and is any claim supported by production behaviour rather than a design doc, green build or planning target? | All seats | CRO + Devil |
| 3 | **Friction** | Where does the model fight Egyptian operational reality, ETA enforcement, cash behaviour, distributor relationships and field habit? | Market, GTM | COO |
| 4 | **Profitability** | Is it profitable at a stated scale, with a formula, and which single variable breaks it first? | Economics | CFO |
| 5 | **Inputs** | Are the solver's inputs (occupancy, consumption, expiry, ledger, budget, payment capability) actually available, fresh and evidence-linked? | Market, architecture | CFO + COO |
| 6 | **Architecture** | Does the repo structure enforce the decision plane, API versioning, route groups and no client-side role state — or only document it? | Architecture | CRO |
| 7 | **Design** | Are per-role dashboards Dribbble-grade, browser-verifiable, honest in empty states, and is the G7 vs `hv-visual-design-system` conflict resolved? | Design | CEO |
| 8 | **Source of DB** | What is the actual source of truth — Prisma schema, migrations, live DB, conflicting catalogue counts, mutable rows vs immutable evidence? | Architecture | CRO + CFO |
| 9 | **Data security** | Tenant isolation, server-side RBAC, disclosure gate, PII/bank data, ETA keys, funder snapshot whitelisting — enforced or asserted? | Security | CRO (absolute veto) |
| 10 | **Startup / cold-run best scenario** | What is the best *realistic* cold start: beachhead, first verified suppliers, first repeat order, minimum liquidity, and what must be true on day one? | GTM, market | CEO + COO |

## Rounds

### Round 0 — Intake
Normalise every material claim into the claim register with a stable ID, class
(VERIFIED / ASSUMPTION / PLANNING INPUT / UNVERIFIED) and owning track. Unverified claims start
with no credit.

### Round 1 — Adversarial challenge
The Devil's Advocate attacks all claims across all ten tracks.
`ID | track | attack | severity FATAL/MAJOR/MINOR | evidence required | kill recommended?`.
An unchallenged claim is certified. The Advocate may not propose replacements.

### Round 2 — Executive rebuttal
Per track, each claim gets CONCEDE / DEFEND / CONDITIONAL.
- CFO recomputes every numeric claim with `python3` and states the formula.
- CRO vetoes any guardrail violation (G1–G11) — no commercial override.
- COO names the human who performs the work and the time.
- CEO may not defend a wedge with market size alone; must show repeat behaviour.
- Design claims pass only if they are browser-verifiable, not token-level.
Dissent between voices is recorded, not smoothed.

### Round 3 — Cross-examination
The Advocate attacks survivors again, concentrating on weak DEFEND claims and soft CONDITIONAL gates.
Second challenge register.

### Round 4 — Final verdict
Each claim gets exactly one status: **VALIDATED**, **CONDITIONAL** (named gate, owner, measurement,
deadline), or **REJECTED**. A claim with any CRO veto cannot be VALIDATED.

### Round 5 — Reconstruction
The Reconstruction Architect writes the final report in the ten-track order below, using only
VALIDATED and CONDITIONAL claims. REJECTED claims go to DO NOT BUILD and may not reappear.

## Rules that make the debate real

1. A planning target is not evidence. A design doc is not a deployed capability. A green build is
   not production behaviour.
2. A claim failing one track is not rescued by another.
3. Conflicting figures are surfaced, not averaged.
4. If evidence does not exist, CONCEDE. Conceding is success; defending without evidence is failure.
5. The CRO's guardrail veto is absolute.
6. No idea is refined until it survives Round 3.

## Final report structure (fixed order)

1. Core business model
2. Validation
3. Friction
4. Profitability
5. Inputs
6. Architecture
7. Design
8. Source of DB
9. Data security
10. Startup / cold-run best scenario
11. Debate outcome — VALIDATED / CONDITIONAL / REJECTED counts and the full rejected list
12. Phase plan with gates and exit criteria
13. DO NOT BUILD
14. Risks to the blueprint

Implementation starts only after the owner approves this report.

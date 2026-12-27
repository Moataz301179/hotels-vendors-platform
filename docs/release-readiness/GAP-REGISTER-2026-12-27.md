# Gap register — owner-reported, 2026-12-27

The owner reports defects from use. Each entry is verified against the code
before it is accepted, and carries a status. Nothing here is closed by
assertion.

| # | Reported | Verified state | Status |
|---|---|---|---|
| 1 | Audit history should exist for every account — company, hotel, supplier — reviewable, recallable, and exportable for assurance | Audit **exists**: `app/(app)/audit`, `GET /api/v2/audit`, delegated-team variant, per-tenant scoping, hash verification. **No export** before today | **Export shipped today** (`GET /api/v2/audit/export`, CSV incl. `previousHash`/`hash`); per-account audit views are admin and delegated only — hotel and supplier self-service audit still missing |
| 2 | Hotel system integration is mentioned but never seen in the web app | The route existed but was **absent from navigation**. The screen itself states the deeper truth: **"Opera / PMS / ERP — Stub ready. No real API yet."** Adapters are recorded records; the sync button is labelled "Sync (stub)". No live PMS/ERP connector exists | **Navigation added** (reachable now). **Open:** a real adapter (Opera/Cloudbeds/Mews/REST) with credentials, retry and last-sync evidence — this is the gap the screen has always disclosed |
| 3 | The autopilot was never seen, nor its alerting | No autopilot surface exists. Only library code references the word (`lib/fintech/pre-spend-engine.ts`, `lib/dspy/signatures.ts`). No alerting surface for an operator | **Open — not built** |
| 4 | The AI agent disappeared from the floating button and was replaced by Ana | `components/Assistant.tsx` exists but is **mounted nowhere**. `app/(marketing)/layout.tsx` mounts `AnaWhatsAppLauncher` instead | **Open — decision needed**: restore the in-app assistant, or accept Ana as the only entry point |
| 5 | Homepage solver shows unverifiable numbers | Certificate published at `/proof/solver-demo-run.json`; the page now renders its figures from it and states the bounded pool, the exact method and gap 0.000000 | **Closed today** |
| 6 | Homepage spine order was changed by design work | Restored to the approved order and pinned by `tests/p0/homepage-approved-story.spec.ts` | **Closed today** |

| 7 | Dated property requirements and period-budget gate | Working tree based on `70d34d6ab`. Room and guest demand, net supply and funding decisions: `lib/requirements/engine.ts`, `lib/requirements/plan.ts`. API and page: `app/api/v2/properties/[propertyId]/requirements/route.ts`, `app/(app)/properties/[propertyId]/requirements/page.tsx`. | **Locally verified; production pending.** Fixtures and refusal tests: `tests/p0/property-requirements.spec.ts`. Build, counts, migration and PM2 evidence: `docs/release-readiness/evidence/row-7/`. Next: release the migration and code together, supply dated property records and verify an authenticated plan. |
| 8 | The plan ignores FX, inflation and any savings target | Zero occurrences of `exchangeRate`/`fxRate`/`forex` in the schema or the requirement engine; zero occurrences of `inflation`. `budgetGate` compares only when the budget currency **exactly equals** the product currency (`plan.ts:58`), so an EGP budget against a USD-priced product yields "evidence incomplete" rather than a converted figure. There is no should-cost baseline: the solver reports "Savings vs should-cost: insufficient history" | **Open.** Three separate absences: no rate, no index, no baseline. In an economy where the pound moves and hotels earn in FX, "cheapest" is computed on static prices |

## Standing rule

When the owner reports a gap, it enters this table with an evidence line. It
leaves only with the evidence that closes it — a route, a test, or a deployed
revision.

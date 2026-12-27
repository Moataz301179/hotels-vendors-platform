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

| 7 | The platform cannot know what a hotel needs — no requirement engine | `ConsumptionForecast` (occupancyRate, consumptionPerOccupiedRoom, monthlyForecast) exists and **nothing consumes it**. No code turns occupancy and guests (PAX) into a dated quantity per property, and nothing gates that requirement against the period budget, so the solver has no input in production | **Open — the core gap.** Every other surface is a window onto a brain that is not there yet |

## Standing rule

When the owner reports a gap, it enters this table with an evidence line. It
leaves only with the evidence that closes it — a route, a test, or a deployed
revision.

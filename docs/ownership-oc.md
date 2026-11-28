# OC Ownership Map (opencode/core-loop)

Branch: `opencode/core-loop`  
Base: `e29d7b984f124da46a20d87543d8b7422cc7eccd` (cut from `codex/hv-port-verify`)  
Worktree: `/Users/Moatazi/hv-work/hv-port`  
Date: 2026-11-28 (local inspection)  
Scope: Step 0 inspection only. No product code changed.

## Safety/Boundary Confirmation

- Confirmed by inspection: `pwd` is `/Users/Moatazi/hv-work/hv-port`, branch is `opencode/core-loop`, HEAD is `e29d7b98...`.
- No deploy/push/force-push/shared-live DB actions taken.
- Untracked pre-existing evidence dirs present and untouched: `docs/deploy-evidence/roleproof-*`.
- Forbidden areas observed but not edited: `lib/funder/**`, `lib/funders/**`, `app/api/v1/**`, `app/api/webhooks/**` (if present), `app/funder/**`, `components/funder/**`, `tests/cx/**`.

## Requested OWNED Paths -> Real Repo Mapping

| Requested OWNED path | Exists? | Real path(s) in repo | Notes |
|---|---:|---|---|
| `lib/accounting/matching*` | Yes | `lib/accounting/matching.ts` | Canonical engine required by contract/Step 1; `lib/matching/three-way.ts` exists but is forbidden for Step 1 use. |
| `lib/accounting/invoice-*` | Yes | `lib/accounting/invoice-match-service.ts`, `lib/accounting/invoice-match-db.ts`, `lib/accounting/invoice-match-flag.ts` | Added by prior scaffold commits; treated as unproven for Step 1. |
| `lib/events/**` | No | **Missing** | Must be created under this owned path for contract events. |
| `lib/alerts/**` | No | **Missing** | Planned Step 3. |
| `lib/carriers/**` | No | **Missing** | Related logic currently in `lib/shipping/*`, `lib/logistics/*`, `app/api/v2/carrier/*`; mapping decision needed before moving code. |
| `lib/planning/**` | No | **Missing** | Planned Step 6. |
| `lib/forecast/**` | No | **Missing** | Planned Step 6. |
| `components/dashboard/**` | Yes | `components/dashboard/*`, `components/dashboard/hotel/*` | Also `components/dashboards/*` exists (different folder). |
| `app/(dashboards)/**` | No | **Missing**; real dashboard routes under `app/(app)/dashboard/page.tsx`, role pages under `app/(app)/*` | Needs explicit mapping decision before Step 5. |
| `app/admin/control-tower/**` | No | **Missing** | No existing control tower route found. |
| `app/api/invoice-match/**` | No | Real path `app/api/v2/invoices/match/*`, `app/api/v2/invoices/match/compute/route.ts` | Existing API is v2 namespaced. |
| `app/api/carriers/**` | No | Real paths `app/api/v2/carrier/*`, `app/api/v2/carrier-assignments/route.ts` | Existing carrier APIs under v2. |
| `app/api/events/**` | No | **Missing** | No owned events API found. |
| `app/api/planning/**` | No | **Missing** | No planning API found. |
| `docs/deploy-evidence/oc-**` | Partially | `docs/deploy-evidence/` exists; no `oc-*` files yet | Will create OC evidence paths as needed. |
| `tests/oc/**` | No | **Missing** | Will create for OC step tests. |

## Adjacent/Related Existing Paths (read-only inspection)

- Invoice matching/accounting: `lib/accounting/matching.ts`, `lib/accounting/invoice-match-service.ts`, `lib/accounting/invoice-match-db.ts`, `lib/accounting/invoice-match-flag.ts`, `lib/matching/three-way.ts` (do not use for Step 1), `app/api/v2/invoices/route.ts`, `app/api/v2/invoices/match/route.ts`, `app/api/v2/invoices/match/compute/route.ts`, `app/api/v2/invoices/scan-draft/route.ts`, `components/v2/invoices-client.tsx`, `app/(app)/invoices/page.tsx`.
- Carrier/shipping: `lib/shipping/*`, `lib/logistics/*`, `app/api/v2/carrier/trips/*`, `app/api/v2/carrier-assignments/route.ts`, `app/(app)/carrier/*`.
- Events/audit/ledger: `lib/audit/tamper-proof.ts`, `lib/procurement/network-transaction-ledger.ts`, `lib/integration/connectors/Webhooks.ts` emits some order events (different domain).
- Dashboards/UI: `app/(app)/dashboard/page.tsx`, `components/dashboard/*`, `components/dashboards/*`, `components/v2/*`.
- Shared files likely touched later (require care): `prisma/schema.prisma`, `prisma/migrations/*`, `package.json`, lockfile, middleware/proxy, nav/sidebar config, route-permission map, `.env.example`.

## Existing Tests Relevant to Owned Scope

### Invoice/match/accounting
- `tests/p0/invoice-match-golden.spec.ts` - golden cases (exact, short delivery, price drift, tax drift, partial receipt, split invoice, repeat submission) against service; currently passing.
- `tests/p0/invoice-match-shadow-flag.spec.ts` - shadow flag default off / explicit true.
- `tests/p0/invoice-match-wiring.spec.ts` - service wiring smoke.
- `tests/p0/invoice-route-boundaries.spec.ts` - invoice route boundaries (inspect before edits).
- `tests/p0/requirement-matching.spec.ts` - different matching domain; not invoice three-way.
- `tests/p0/journal-posting.spec.ts` - accounting adjacent.

### Carrier/shipping/receipt
- `tests/p0/carrier-adapters.spec.ts`
- `tests/p0/carrier-milestone.spec.ts`
- `tests/p0/grn-acceptance.spec.ts`
- `tests/p0/grn-route-auth.spec.ts`
- `tests/p0/grn-shipment-assignment-status.spec.ts`
- `tests/p0/shipping-feature-flag.spec.ts`
- `tests/p0/shipping-provider-adapter.spec.ts`

### Dashboard/role UI
- `tests/p0/dashboard-role-context.spec.ts`
- `tests/p0/role-audit-widget-capability.spec.ts`
- browser specs: `tests/browser/routes.spec.ts`, `tests/browser/authenticated.spec.ts`, `tests/browser/header-hit-test.spec.ts`, `tests/browser/aggregator-redesign.spec.ts`

### Alerts/events/planning/forecast/control-tower
- No dedicated OC-owned `lib/events`, `lib/alerts`, `lib/planning`, `lib/forecast`, or control-tower tests found.
- `tests/p0/alerts-contract.spec.ts` exists - inspect before Step 3 to avoid collision/duplication.

## Mozi Decisions (GO Step 1, 2026-11-28)

1. **API paths:** Use existing `app/api/v2/*` paths (`invoices/match`, `carrier*`, `carrier-assignments`). No top-level aliases. Create new routes under `app/api/v2/events` and `app/api/v2/planning` only if needed. Mapping documented here.
2. **Dashboards:** Target `app/(app)/dashboard` and role pages under `app/(app)/*`. Put new components in `components/dashboard/oc/` only. Do not edit other files in `components/dashboard` or `components/dashboards` except the one reserved mount point for `components/funder/**`.
3. **Control tower:** `app/(app)/admin/control-tower/`.
4. **Carriers:** New logic in `lib/carriers/**`. In Step 2 may make minimal edits to `lib/shipping/*`, `lib/logistics/*`, `app/api/v2/carrier*` and `app/api/v2/carrier-assignments` only, tests first. List every touched file in `docs/deploy-evidence/oc-step2.md`. Anything else, stop and ask.
5. **Contract events:** Additive append-only `contract_events` table plus adapter in `lib/events`. Do not change existing audit or network ledger behaviour.
6. **Schema:** Additive Prisma migration only, `oc_` prefix, `OC-BEGIN/OC-END` markers, timestamp `20261201xxxxxx`. Do not alter existing models or columns. If required, stop and ask.

Additional constraints: `tests/p0/alerts-contract.spec.ts` exists - inspect before Step 3 and extend, do not duplicate. Step 1 emits all nine contract events with integer-piastre payloads. No deploy/push/force-push/shared or live DB. Stop after Step 1 and report Proven/Not proven with real test output.

## Step 0 Result

- Inspection complete. No product code changed. Ownership map written.
- Next allowed action after Mozi "go": Step 1 (invoice match finish + contract events + v_contract_* views), failing test first, full gates, screenshots where UI affected, proven/not-proven table.
